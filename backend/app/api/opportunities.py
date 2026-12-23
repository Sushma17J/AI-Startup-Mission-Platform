import uuid
from datetime import datetime, timezone

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import func, or_
from sqlalchemy.orm import Session

from app.api.auth import get_current_user
from app.db.session import get_db
from app.models.startup_application import StartupApplication
from app.models.startup_opportunity import StartupOpportunity
from app.models.startup_profile import StartupProfile
from app.models.users import User
from app.schemas.applications import ApplicationResponse
from app.schemas.opportunities import (
    OpportunityCreate,
    OpportunityResponse,
    OpportunityStatusUpdate,
    OpportunityUpdate,
)


router = APIRouter()
PARTNER_ROLES = {"incubator", "investor", "government", "admin"}
ACTIVE_APPLICATION_STATUSES = {
    "Submitted", "Under Review", "Shortlisted", "Interview Scheduled", "Waitlisted", "Accepted"
}


def now_utc() -> datetime:
    return datetime.now(timezone.utc)


def require_partner(user: User) -> None:
    if (user.role or "").lower() not in PARTNER_ROLES:
        raise HTTPException(status_code=403, detail="Only organisation accounts can manage opportunities.")


def require_founder(user: User) -> None:
    if (user.role or "").lower() != "startup":
        raise HTTPException(status_code=403, detail="This action is available to startup founder accounts.")


def get_owned_opportunity(db: Session, user: User, opportunity_id: uuid.UUID) -> StartupOpportunity:
    query = db.query(StartupOpportunity).filter(StartupOpportunity.id == opportunity_id)
    if (user.role or "").lower() != "admin":
        query = query.filter(StartupOpportunity.owner_user_id == user.id)
    record = query.first()
    if record is None:
        raise HTTPException(status_code=404, detail="Opportunity not found.")
    return record


def serialize_opportunity(
    db: Session,
    opportunity: StartupOpportunity,
    founder: User | None = None,
) -> dict:
    application_count = db.query(func.count(StartupApplication.id)).filter(
        StartupApplication.opportunity_id == opportunity.id,
        StartupApplication.status.in_(ACTIVE_APPLICATION_STATUSES),
    ).scalar() or 0
    result = {
        "id": opportunity.id,
        "owner_user_id": opportunity.owner_user_id,
        "organisation_name": opportunity.organisation_name,
        "organisation_website": opportunity.organisation_website,
        "category": opportunity.category,
        "title": opportunity.title,
        "description": opportunity.description,
        "domain": opportunity.domain,
        "location": opportunity.location,
        "funding_support": opportunity.funding_support,
        "funding_amount": opportunity.funding_amount,
        "eligibility": opportunity.eligibility,
        "duration": opportunity.duration,
        "application_deadline": opportunity.application_deadline,
        "website_url": opportunity.website_url,
        "status": opportunity.status,
        "published_at": opportunity.published_at,
        "created_at": opportunity.created_at,
        "updated_at": opportunity.updated_at,
        "application_count": application_count,
        "my_application_number": None,
        "my_application_status": None,
    }
    if founder:
        application = db.query(StartupApplication).filter(
            StartupApplication.user_id == founder.id,
            StartupApplication.opportunity_id == opportunity.id,
        ).order_by(StartupApplication.created_at.desc()).first()
        if application:
            result["my_application_number"] = application.application_number
            result["my_application_status"] = application.status
    return result


@router.get("/", response_model=list[OpportunityResponse])
def discover_opportunities(
    category: str | None = Query(default=None, max_length=60),
    location: str | None = Query(default=None, max_length=255),
    domain: str | None = Query(default=None, max_length=255),
    search: str | None = Query(default=None, max_length=255),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    require_founder(current_user)
    query = db.query(StartupOpportunity).filter(StartupOpportunity.status == "Published")
    if category:
        query = query.filter(StartupOpportunity.category == category)
    if location:
        query = query.filter(StartupOpportunity.location.ilike(f"%{location.strip()}%"))
    if domain:
        query = query.filter(StartupOpportunity.domain.ilike(f"%{domain.strip()}%"))
    if search and search.strip():
        needle = f"%{search.strip()}%"
        query = query.filter(or_(
            StartupOpportunity.title.ilike(needle),
            StartupOpportunity.organisation_name.ilike(needle),
            StartupOpportunity.description.ilike(needle),
            StartupOpportunity.domain.ilike(needle),
            StartupOpportunity.location.ilike(needle),
        ))
    records = query.order_by(
        StartupOpportunity.published_at.desc(),
        StartupOpportunity.created_at.desc(),
    ).all()
    return [serialize_opportunity(db, record, current_user) for record in records]


@router.get("/mine", response_model=list[OpportunityResponse])
def list_my_opportunities(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    require_partner(current_user)
    query = db.query(StartupOpportunity)
    if (current_user.role or "").lower() != "admin":
        query = query.filter(StartupOpportunity.owner_user_id == current_user.id)
    records = query.order_by(StartupOpportunity.updated_at.desc()).all()
    return [serialize_opportunity(db, record) for record in records]


@router.post("/", response_model=OpportunityResponse, status_code=status.HTTP_201_CREATED)
def create_opportunity(
    payload: OpportunityCreate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    require_partner(current_user)
    organisation_name = (current_user.organisation_name or "").strip()
    if not organisation_name:
        raise HTTPException(
            status_code=422,
            detail="Complete the organisation account profile before publishing opportunities.",
        )
    if payload.status == "Published" and len(payload.description.strip()) < 20:
        raise HTTPException(status_code=422, detail="Add a detailed description before publishing.")
    record = StartupOpportunity(
        owner_user_id=current_user.id,
        organisation_name=organisation_name,
        organisation_website=current_user.organisation_website,
        category=payload.category,
        title=payload.title,
        description=payload.description,
        domain=payload.domain,
        location=payload.location or current_user.organisation_location,
        funding_support=payload.funding_support,
        funding_amount=payload.funding_amount,
        eligibility=payload.eligibility,
        duration=payload.duration,
        application_deadline=payload.application_deadline,
        website_url=str(payload.website_url) if payload.website_url else None,
        status=payload.status,
        published_at=now_utc() if payload.status == "Published" else None,
    )
    db.add(record)
    db.commit()
    db.refresh(record)
    return serialize_opportunity(db, record)


@router.put("/{opportunity_id}", response_model=OpportunityResponse)
def update_opportunity(
    opportunity_id: uuid.UUID,
    payload: OpportunityUpdate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    require_partner(current_user)
    record = get_owned_opportunity(db, current_user, opportunity_id)
    if record.status == "Closed":
        raise HTTPException(status_code=409, detail="Closed opportunities cannot be edited.")
    updates = payload.model_dump(exclude_unset=True)
    if "website_url" in updates and updates["website_url"] is not None:
        updates["website_url"] = str(updates["website_url"])
    for key, value in updates.items():
        setattr(record, key, value)
    db.add(record)
    db.commit()
    db.refresh(record)
    return serialize_opportunity(db, record)


@router.patch("/{opportunity_id}/status", response_model=OpportunityResponse)
def update_opportunity_status(
    opportunity_id: uuid.UUID,
    payload: OpportunityStatusUpdate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    require_partner(current_user)
    record = get_owned_opportunity(db, current_user, opportunity_id)
    if payload.status == "Published" and len((record.description or "").strip()) < 20:
        raise HTTPException(status_code=422, detail="Add a detailed description before publishing.")
    record.status = payload.status
    record.published_at = now_utc() if payload.status == "Published" else record.published_at
    db.add(record)
    db.commit()
    db.refresh(record)
    return serialize_opportunity(db, record)


@router.delete("/{opportunity_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_opportunity(
    opportunity_id: uuid.UUID,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    require_partner(current_user)
    record = get_owned_opportunity(db, current_user, opportunity_id)
    active_count = db.query(func.count(StartupApplication.id)).filter(
        StartupApplication.opportunity_id == record.id,
        StartupApplication.status.in_(ACTIVE_APPLICATION_STATUSES),
    ).scalar() or 0
    if active_count:
        raise HTTPException(
            status_code=409,
            detail="This opportunity has active applications. Close it instead of deleting it.",
        )
    db.delete(record)
    db.commit()
    return None


@router.post("/{opportunity_id}/save", response_model=ApplicationResponse, status_code=status.HTTP_200_OK)
def save_opportunity_to_my_applications(
    opportunity_id: uuid.UUID,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    require_founder(current_user)
    opportunity = db.query(StartupOpportunity).filter(
        StartupOpportunity.id == opportunity_id,
        StartupOpportunity.status == "Published",
    ).first()
    if opportunity is None:
        raise HTTPException(status_code=404, detail="This published opportunity is no longer available.")
    existing = db.query(StartupApplication).filter(
        StartupApplication.user_id == current_user.id,
        StartupApplication.opportunity_id == opportunity.id,
    ).first()
    if existing:
        return existing

    profile = db.query(StartupProfile).filter(StartupProfile.user_id == current_user.id).first()
    if profile is None:
        raise HTTPException(status_code=404, detail="Complete your Company Profile before saving an opportunity.")
    application = StartupApplication(
        user_id=current_user.id,
        startup_profile_id=profile.id,
        opportunity_id=opportunity.id,
        application_number=f"APP-{now_utc():%Y%m%d}-{uuid.uuid4().hex[:6].upper()}",
        incubator_name=opportunity.organisation_name,
        programme_name=opportunity.title,
        programme_type=opportunity.category,
        location=opportunity.location,
        programme_url=opportunity.website_url,
        application_deadline=opportunity.application_deadline,
        status="Saved",
        status_history=[{
            "status": "Saved",
            "changed_at": now_utc().isoformat(),
            "actor": "Founder",
            "note": "Saved from Incubator Discovery.",
        }],
        source="discovery",
    )
    db.add(application)
    db.commit()
    db.refresh(application)
    return application
