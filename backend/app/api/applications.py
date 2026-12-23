import re
import uuid
from datetime import datetime, timezone
from pathlib import Path

from fastapi import APIRouter, Depends, HTTPException, status
from fastapi.responses import FileResponse
from sqlalchemy.orm import Session

from app.api.auth import get_current_user
from app.db.session import get_db
from app.models.startup_application import StartupApplication
from app.models.startup_profile import StartupProfile
from app.models.users import User
from app.schemas.applications import (
    ApplicationCommunicationCreate,
    ApplicationCreate,
    ApplicationFollowUpUpdate,
    ApplicationResponse,
    ApplicationStatusUpdate,
    ApplicationSubmitRequest,
    ApplicationUpdate,
)


router = APIRouter()
PRIVATE_UPLOAD_ROOT = Path(__file__).resolve().parents[2] / "private_uploads" / "startup_pitch"
REVIEWER_ROLES = {"government", "investor", "incubator", "admin"}


def now_utc() -> datetime:
    return datetime.now(timezone.utc)


def get_profile(db: Session, user: User) -> StartupProfile:
    profile = db.query(StartupProfile).filter(StartupProfile.user_id == user.id).first()
    if profile is None:
        raise HTTPException(status_code=404, detail="Complete your Company Profile before applying.")
    return profile


def get_application(db: Session, user: User, application_id: uuid.UUID) -> StartupApplication:
    application = db.query(StartupApplication).filter(
        StartupApplication.id == application_id,
        StartupApplication.user_id == user.id,
    ).first()
    if application is None:
        raise HTTPException(status_code=404, detail="Application not found.")
    return application


def get_company_logo_document(profile: StartupProfile) -> dict | None:
    documents = (profile.startup_pitch or {}).get("documents", [])
    return next((doc for doc in documents if doc.get("document_type") == "company_logo"), None)


def get_profile_materials(profile: StartupProfile) -> list[dict]:
    documents = (profile.startup_pitch or {}).get("documents", [])
    safe_documents = []
    for document in documents:
        if document.get("document_id") and document.get("document_type"):
            safe_documents.append({
                "document_id": document["document_id"],
                "document_type": document["document_type"],
                "display_name": document.get("display_name", document["document_type"]),
                "original_filename": document.get("original_filename", ""),
                "uploaded_at": document.get("uploaded_at"),
                "access_scope": document.get("access_scope", "restricted"),
            })
    return safe_documents


def build_profile_snapshot(profile: StartupProfile, selected_document_ids: list[str]) -> dict:
    available_documents = get_profile_materials(profile)
    by_id = {item["document_id"]: item for item in available_documents}
    invalid_ids = [item for item in selected_document_ids if item not in by_id]
    if invalid_ids:
        raise HTTPException(
            status_code=422,
            detail="One or more selected profile documents are no longer available. Refresh and select them again.",
        )

    pitch = profile.startup_pitch or {}
    allowed_pitch_fields = {
        "startup_brief", "tam_market_size", "tam_brief", "sam_market_size", "sam_brief",
        "som_market_size", "som_brief", "market_segment", "ideal_customer_profile",
        "customer_details", "scaling_strategy", "current_stage", "gtm_strategy",
        "solution_description", "novelty", "innovation_details", "usp", "key_benefits",
        "mentors", "mentors_not_applicable", "competitors", "no_direct_competitors",
        "achievements", "no_achievements_yet", "revenues", "revenue_not_applicable",
        "investors", "investors_not_applicable", "company_pitch_video_url",
        "elevator_pitch_video_url", "quick_pitch_video_url", "team_profile_video_url",
        "product_name", "product_description", "product_demo_url", "product_demo_video_url",
        "fundraising_video_url", "funding_not_applicable", "funding_stage",
        "funding_amount", "company_valuation", "equity_offered_percent", "funding_timeline",
        "investment_types", "investor_types", "fund_utilisation", "business_model_canvas",
    }
    safe_pitch = {key: value for key, value in pitch.items() if key in allowed_pitch_fields}

    company_fields = [
        "startup_name", "founder_name", "year_of_registration", "about_company",
        "industry_sector", "business_model", "vision", "mission", "company_goals",
        "sdg_goals", "company_website", "linkedin_url", "social_media_link",
        "contact_person_name", "contact_email", "contact_phone", "main_problem",
        "secondary_problems", "solution_addressed_problems", "solution_brief",
        "impact_of_solution", "solution_type", "technology_stack", "apis_integrations",
        "product_domain", "interface_details", "founder_details", "co_founders",
        "intern_total_count", "male_count", "female_count", "other_count",
        "team_members", "experience_cards",
    ]
    company = {field: getattr(profile, field, None) for field in company_fields}
    selected_documents = [by_id[item] for item in selected_document_ids]
    logo = next(
        (item for item in selected_documents if item["document_type"] == "company_logo"),
        None,
    )
    return {
        "company_details": company,
        "startup_pitch": safe_pitch,
        "documents": selected_documents,
        "company_logo_document_id": logo["document_id"] if logo else None,
        "snapshot_created_at": now_utc().isoformat(),
    }


def append_status_event(application: StartupApplication, new_status: str, actor: str, note: str | None = None) -> None:
    history = list(application.status_history or [])
    history.append({
        "status": new_status,
        "changed_at": now_utc().isoformat(),
        "actor": actor,
        "note": note or "",
    })
    application.status_history = history
    application.status = new_status


@router.get("/profile-materials")
def list_profile_materials(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    profile = get_profile(db, current_user)
    logo = get_company_logo_document(profile)
    return {
        "startup_name": profile.startup_name,
        "founder_name": profile.founder_name,
        "company_logo_document_id": logo.get("document_id") if logo else None,
        "documents": get_profile_materials(profile),
    }


@router.get("/", response_model=list[ApplicationResponse])
def list_my_applications(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    profile = get_profile(db, current_user)
    logo = get_company_logo_document(profile)
    records = db.query(StartupApplication).filter(
        StartupApplication.user_id == current_user.id
    ).order_by(StartupApplication.updated_at.desc()).all()
    if logo:
        changed = False
        for record in records:
            if not record.company_logo_document_id:
                record.company_logo_document_id = logo.get("document_id")
                changed = True
        if changed:
            db.commit()
    return records


@router.post("/", response_model=ApplicationResponse, status_code=status.HTTP_201_CREATED)
def create_application(
    payload: ApplicationCreate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    profile = get_profile(db, current_user)
    logo = get_company_logo_document(profile)
    application = StartupApplication(
        user_id=current_user.id,
        startup_profile_id=profile.id,
        application_number=f"APP-{now_utc():%Y%m%d}-{uuid.uuid4().hex[:6].upper()}",
        incubator_name=payload.incubator_name,
        programme_name=payload.programme_name,
        programme_type=payload.programme_type,
        location=payload.location,
        programme_url=str(payload.programme_url) if payload.programme_url else None,
        application_deadline=payload.application_deadline,
        status=payload.status,
        status_history=[{
            "status": payload.status,
            "changed_at": now_utc().isoformat(),
            "actor": "Founder",
            "note": "Programme saved" if payload.status == "Saved" else "Application draft created",
        }],
        source=payload.source,
        founder_notes=payload.founder_notes,
        next_action=payload.next_action,
        reminder_at=payload.reminder_at,
        documents_selected=payload.documents_selected,
        company_logo_document_id=logo.get("document_id") if logo else None,
    )
    db.add(application)
    db.commit()
    db.refresh(application)
    return application


@router.get("/{application_id}", response_model=ApplicationResponse)
def read_application(
    application_id: uuid.UUID,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    return get_application(db, current_user, application_id)


@router.put("/{application_id}", response_model=ApplicationResponse)
def update_application(
    application_id: uuid.UUID,
    payload: ApplicationUpdate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    application = get_application(db, current_user, application_id)
    if application.status not in {"Saved", "Draft"}:
        raise HTTPException(status_code=409, detail="Only saved programmes and draft applications can be edited.")
    updates = payload.model_dump(exclude_unset=True, mode="json")
    for key, value in updates.items():
        setattr(application, key, value)
    db.add(application)
    db.commit()
    db.refresh(application)
    return application


@router.post("/{application_id}/start-application", response_model=ApplicationResponse)
def start_saved_programme(
    application_id: uuid.UUID,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    application = get_application(db, current_user, application_id)
    if application.status != "Saved":
        raise HTTPException(status_code=409, detail="Only a saved programme can be moved into a draft application.")
    append_status_event(application, "Draft", "Founder", "Founder started preparing an application.")
    db.add(application)
    db.commit()
    db.refresh(application)
    return application


@router.post("/{application_id}/submit", response_model=ApplicationResponse)
def submit_application(
    application_id: uuid.UUID,
    payload: ApplicationSubmitRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    application = get_application(db, current_user, application_id)
    if application.status not in {"Saved", "Draft"}:
        raise HTTPException(status_code=409, detail="This application has already been submitted or closed.")
    if not payload.consent_to_share:
        raise HTTPException(status_code=422, detail="Confirm that you want to share your startup profile with this programme.")

    profile = get_profile(db, current_user)
    selected_document_ids = list(payload.documents_selected)
    logo_document = get_company_logo_document(profile)
    # Company logo is automatically carried from the founder profile.
    if logo_document and logo_document.get("document_id") not in selected_document_ids:
        selected_document_ids.append(logo_document["document_id"])
    application.documents_selected = selected_document_ids
    application.profile_snapshot = build_profile_snapshot(profile, selected_document_ids)
    application.company_logo_document_id = application.profile_snapshot.get("company_logo_document_id")
    application.consent_to_share = True
    application.applied_at = now_utc()
    append_status_event(application, "Submitted", "Founder", "Startup profile shared with the selected programme.")
    db.add(application)
    db.commit()
    db.refresh(application)
    return application


@router.post("/{application_id}/withdraw", response_model=ApplicationResponse)
def withdraw_application(
    application_id: uuid.UUID,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    application = get_application(db, current_user, application_id)
    if application.status in {"Accepted", "Rejected", "Withdrawn"}:
        raise HTTPException(status_code=409, detail="This application can no longer be withdrawn.")
    if application.status in {"Saved", "Draft"}:
        raise HTTPException(status_code=409, detail="Delete a saved programme or draft instead of withdrawing it.")
    application.withdrawn_at = now_utc()
    append_status_event(application, "Withdrawn", "Founder", "Application withdrawn by founder.")
    db.add(application)
    db.commit()
    db.refresh(application)
    return application


@router.delete("/{application_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_saved_or_draft_application(
    application_id: uuid.UUID,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    application = get_application(db, current_user, application_id)
    if application.status not in {"Saved", "Draft"}:
        raise HTTPException(status_code=409, detail="Submitted applications cannot be deleted. Use Withdraw instead.")
    db.delete(application)
    db.commit()
    return None


@router.patch("/{application_id}/follow-up", response_model=ApplicationResponse)
def update_application_follow_up(
    application_id: uuid.UUID,
    payload: ApplicationFollowUpUpdate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    application = get_application(db, current_user, application_id)
    if application.status in {"Rejected", "Withdrawn"}:
        raise HTTPException(status_code=409, detail="Follow-up details cannot be changed for this application.")
    updates = payload.model_dump(exclude_unset=True)
    for key, value in updates.items():
        setattr(application, key, value)
    db.add(application)
    db.commit()
    db.refresh(application)
    return application


@router.post("/{application_id}/communications", response_model=ApplicationResponse)
def add_application_communication(
    application_id: uuid.UUID,
    payload: ApplicationCommunicationCreate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    if current_user.role == "startup":
        application = get_application(db, current_user, application_id)
        actor = "Founder"
    elif (current_user.role or "").lower() in REVIEWER_ROLES:
        application = db.query(StartupApplication).filter(
            StartupApplication.id == application_id
        ).first()
        if application is None:
            raise HTTPException(status_code=404, detail="Application not found.")
        actor = current_user.role.title()
    else:
        raise HTTPException(status_code=403, detail="You do not have permission to add application communications.")
    entries = list(application.communications or [])
    entries.append({
        "message": payload.message,
        "type": payload.communication_type,
        "created_at": now_utc().isoformat(),
        "actor": actor,
    })
    application.communications = entries
    db.add(application)
    db.commit()
    db.refresh(application)
    return application


@router.patch("/{application_id}/status", response_model=ApplicationResponse)
def update_application_status(
    application_id: uuid.UUID,
    payload: ApplicationStatusUpdate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    if (current_user.role or "").lower() not in REVIEWER_ROLES:
        raise HTTPException(status_code=403, detail="Only authorised programme, investor or government accounts can update application status.")
    application = db.query(StartupApplication).filter(
        StartupApplication.id == application_id
    ).first()
    if application is None:
        raise HTTPException(status_code=404, detail="Application not found.")
    append_status_event(application, payload.status, current_user.role.title(), payload.note)
    if payload.interview_at is not None:
        application.interview_at = payload.interview_at
    if payload.interview_mode is not None:
        application.interview_mode = payload.interview_mode
    if payload.interview_notes is not None:
        application.interview_notes = payload.interview_notes
    if payload.feedback is not None:
        application.feedback = payload.feedback
    if payload.note:
        entries = list(application.communications or [])
        entries.append({
            "message": payload.note,
            "type": "Status update",
            "created_at": now_utc().isoformat(),
            "actor": current_user.role.title(),
        })
        application.communications = entries
    db.add(application)
    db.commit()
    db.refresh(application)
    return application


@router.get("/{application_id}/company-logo")
def download_application_company_logo(
    application_id: uuid.UUID,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    application = get_application(db, current_user, application_id)
    if not application.company_logo_document_id:
        raise HTTPException(status_code=404, detail="No company logo is available in the startup profile.")
    profile = db.query(StartupProfile).filter(
        StartupProfile.id == application.startup_profile_id,
        StartupProfile.user_id == current_user.id,
    ).first()
    if profile is None:
        raise HTTPException(status_code=404, detail="Company profile not found.")
    document = next((
        item for item in (profile.startup_pitch or {}).get("documents", [])
        if item.get("document_id") == application.company_logo_document_id
        and item.get("document_type") == "company_logo"
    ), None)
    if document is None:
        raise HTTPException(status_code=404, detail="The saved company logo is no longer available.")
    stored_name = Path(document.get("stored_name", "")).name
    file_path = PRIVATE_UPLOAD_ROOT / str(profile.user_id) / stored_name
    if not file_path.is_file():
        raise HTTPException(status_code=404, detail="The stored company logo could not be found.")
    return FileResponse(
        file_path,
        media_type="image/png",
        filename=document.get("original_filename", "company-logo.png"),
        headers={"Cache-Control": "private, no-store", "X-Content-Type-Options": "nosniff"},
    )
