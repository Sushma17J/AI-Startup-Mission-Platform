import re
import uuid
from datetime import datetime, timezone
from io import BytesIO
from pathlib import Path
from decimal import Decimal

from PIL import Image, UnidentifiedImageError
from pypdf import PdfReader

from fastapi import APIRouter, Body, Depends, File, Form, HTTPException, UploadFile, status
from fastapi.responses import FileResponse
from sqlalchemy.orm import Session

from app.api.auth import get_current_user
from app.db.session import get_db
from app.models.startup_profile import StartupProfile
from app.models.users import User
from app.schemas.startup_pitch import StartupPitchResponse, StartupPitchUpdate


router = APIRouter()
PRIVATE_UPLOAD_ROOT = Path(__file__).resolve().parents[2] / "private_uploads" / "startup_pitch"
MAX_DOCUMENT_SIZE = 15 * 1024 * 1024

DOCUMENT_TYPES = {
    "incubation_certificate": "Incubation Certificate",
    "dpiit_certificate": "DPIIT Certificate",
    "startup_karnataka_certificate": "Startup Karnataka Certificate",
    "pan": "Company PAN",
    "gst": "GST Certificate",
    "udyam": "Udyam Registration",
    "company_logo": "Company Logo (PNG)",
    "aoa_moa": "AOA and MOA",
    "cancelled_cheque": "Cancelled Cheque",
    "founder_identity": "Founder PAN / Aadhaar",
}

# These investor presentation files are available to all authenticated users.
INVESTOR_MATERIAL_TYPES = {
    "pitch_deck": "Investor Pitch Deck",
    "company_one_pager": "Company One-Pager",
    "team_profile_photo": "Team Profile Photo",
}


def get_startup_profile(db: Session, user: User) -> StartupProfile:
    if (user.role or "").lower() != "startup":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Startup Pitch information belongs to a startup founder account."
        )
    profile = db.query(StartupProfile).filter(StartupProfile.user_id == user.id).first()
    if profile is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Company profile not found")
    return profile


def pitch_response(profile: StartupProfile) -> StartupPitchResponse:
    data = profile.startup_pitch or {}
    allowed = set(StartupPitchResponse.model_fields)
    response_data = {key: value for key, value in data.items() if key in allowed}
    response_data["documents"] = [
        {
            key: value
            for key, value in item.items()
            if key in {"document_id", "document_type", "display_name", "original_filename", "uploaded_at", "access_scope"}
        }
        for item in data.get("documents", [])
    ]
    response_data["documents_not_applicable"] = data.get("documents_not_applicable", [])
    response_data["pitch_completed"] = bool(data.get("pitch_completed", False))
    return StartupPitchResponse(**response_data)


def validate_required_documents(data: dict) -> None:
    uploaded = {item.get("document_type") for item in data.get("documents", [])}
    not_applicable = set(data.get("documents_not_applicable", []))
    missing = set(DOCUMENT_TYPES) - uploaded - not_applicable
    if missing:
        labels = [DOCUMENT_TYPES[key] for key in sorted(missing)]
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail="For each document, upload a file or mark it Not applicable: " + ", ".join(labels)
        )


def validate_required_investor_materials(data: dict) -> None:
    uploaded = {item.get("document_type") for item in data.get("documents", [])}
    if not {"pitch_deck", "company_one_pager"}.intersection(uploaded):
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail="Upload an Investor Pitch Deck or a Company One-Pager before completing Startup Pitch."
        )



PITCH_SECTION_FIELDS = {
    "overview": {"startup_brief", "tam_market_size", "tam_brief", "sam_market_size", "sam_brief", "som_market_size", "som_brief", "market_segment", "ideal_customer_profile", "customer_details", "scaling_strategy"},
    "mentors": {"mentors_not_applicable", "mentors", "current_stage", "gtm_strategy"},
    "innovation": {"solution_description", "novelty", "innovation_details", "usp", "key_benefits", "no_direct_competitors", "competitors"},
    "finance": {"no_achievements_yet", "achievements", "revenue_not_applicable", "revenues", "investors_not_applicable", "investors", "current_investor_equity_ratio", "current_investor_fund_ask", "current_investor_valuation", "current_investor_equity_ready_to_dilute", "revenue_growth_not_applicable", "revenue_growth"},
    "investor-materials": {"company_pitch_video_url", "elevator_pitch_video_url", "quick_pitch_video_url", "team_profile_video_url", "product_name", "product_description", "product_demo_url", "product_demo_video_url"},
    "fundraising": {"fundraising_video_url", "funding_not_applicable", "funding_stage", "funding_amount", "company_valuation", "equity_offered_percent", "funding_timeline", "investment_types", "investor_types", "fund_utilisation"},
    "business-canvas": {"business_model_canvas"},
    "documents": {"documents_not_applicable"},
}
PITCH_SECTION_IDS = set(PITCH_SECTION_FIELDS)


@router.patch("/section/{section_id}", response_model=StartupPitchResponse)
def update_startup_pitch_section(
    section_id: str,
    payload: dict = Body(...),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    if section_id not in PITCH_SECTION_IDS:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Startup Pitch section not found.")
    allowed_fields = PITCH_SECTION_FIELDS[section_id]
    if not payload or set(payload) - allowed_fields:
        raise HTTPException(status_code=status.HTTP_422_UNPROCESSABLE_ENTITY, detail="Invalid fields for this Startup Pitch section.")
    profile = get_startup_profile(db, current_user)
    updated = dict(profile.startup_pitch or {})
    updated.update(payload)
    saved_sections = set(updated.get("_saved_sections", []))
    saved_sections.add(section_id)
    updated["_saved_sections"] = sorted(saved_sections)
    updated["pitch_completed"] = saved_sections >= PITCH_SECTION_IDS
    profile.startup_pitch = updated
    db.add(profile)
    db.commit()
    db.refresh(profile)
    return pitch_response(profile)

@router.get("/", response_model=StartupPitchResponse)
def get_startup_pitch(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    profile = get_startup_profile(db, current_user)
    return pitch_response(profile)


@router.put("/", response_model=StartupPitchResponse)
def update_startup_pitch(
    payload: StartupPitchUpdate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    profile = get_startup_profile(db, current_user)
    existing = profile.startup_pitch or {}
    updated = payload.model_dump(mode="json")
    updated["documents"] = existing.get("documents", [])
    validate_required_documents(updated)
    validate_required_investor_materials(updated)
    updated["pitch_completed"] = True
    profile.startup_pitch = updated
    db.add(profile)
    db.commit()
    db.refresh(profile)
    return pitch_response(profile)


@router.post("/documents", status_code=status.HTTP_201_CREATED)
async def upload_pitch_document(
    document_type: str = Form(...),
    file: UploadFile = File(...),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    if document_type not in DOCUMENT_TYPES and document_type not in INVESTOR_MATERIAL_TYPES:
        raise HTTPException(status_code=400, detail="Unknown document type")
    content_type = (file.content_type or "").lower()
    allowed_types = {"application/pdf", "image/jpeg", "image/png"}
    if content_type not in allowed_types:
        raise HTTPException(status_code=415, detail="Upload a PDF, JPG or PNG file.")
    if document_type == "company_logo" and content_type != "image/png":
        raise HTTPException(status_code=415, detail="Company logo must be a PNG image.")
    if document_type == "pitch_deck" and content_type != "application/pdf":
        raise HTTPException(status_code=415, detail="Pitch Deck must be a PDF.")
    if document_type == "company_one_pager" and content_type != "application/pdf":
        raise HTTPException(status_code=415, detail="Company One-Pager must be a PDF.")
    if document_type == "team_profile_photo" and content_type not in {"image/jpeg", "image/png"}:
        raise HTTPException(status_code=415, detail="Team Profile Photo must be a JPG or PNG image.")

    contents = await file.read(MAX_DOCUMENT_SIZE + 1)
    if not contents:
        raise HTTPException(status_code=400, detail="The uploaded document is empty.")
    if len(contents) > MAX_DOCUMENT_SIZE:
        raise HTTPException(status_code=413, detail="Each document must be 15 MB or smaller.")

    signature_valid = (
        (content_type == "application/pdf" and contents.startswith(b"%PDF-"))
        or (content_type == "image/jpeg" and contents.startswith(b"\xff\xd8\xff"))
        or (content_type == "image/png" and contents.startswith(b"\x89PNG\r\n\x1a\n"))
    )
    if not signature_valid:
        raise HTTPException(status_code=415, detail="The file content does not match its file type.")

    if content_type == "application/pdf":
        try:
            reader = PdfReader(BytesIO(contents), strict=True)
            if reader.is_encrypted or not 1 <= len(reader.pages) <= 300:
                raise ValueError("Unsupported PDF")
        except Exception as pdf_error:
            raise HTTPException(
                status_code=status.HTTP_415_UNSUPPORTED_MEDIA_TYPE,
                detail="The uploaded file is not a readable PDF or exceeds the 300-page limit."
            ) from pdf_error
    else:
        expected_format = {"image/jpeg": "JPEG", "image/png": "PNG"}[content_type]
        try:
            with Image.open(BytesIO(contents)) as image:
                if image.format != expected_format or image.width * image.height > 25_000_000:
                    raise ValueError("Unsupported image format or dimensions")
                image.verify()
            with Image.open(BytesIO(contents)) as image:
                image.load()
        except (UnidentifiedImageError, OSError, ValueError, Image.DecompressionBombError) as image_error:
            raise HTTPException(
                status_code=status.HTTP_415_UNSUPPORTED_MEDIA_TYPE,
                detail="The uploaded image could not be decoded as a safe image."
            ) from image_error

    profile = get_startup_profile(db, current_user)
    current_data = profile.startup_pitch or {}
    documents = list(current_data.get("documents", []))
    is_multiple_material = document_type == "team_profile_photo"
    old_document = None if is_multiple_material else next(
        (item for item in documents if item.get("document_type") == document_type),
        None
    )

    extension = {"application/pdf": "pdf", "image/jpeg": "jpg", "image/png": "png"}[content_type]
    owner_directory = PRIVATE_UPLOAD_ROOT / str(current_user.id)
    owner_directory.mkdir(parents=True, exist_ok=True)
    document_id = uuid.uuid4().hex
    safe_name = re.sub(r"[^A-Za-z0-9._-]+", "_", Path(file.filename or "document").name)[:100]
    stored_name = document_id + "." + extension
    destination = owner_directory / stored_name
    destination.write_bytes(contents)

    metadata = {
        "document_id": document_id,
        "document_type": document_type,
        "display_name": (DOCUMENT_TYPES | INVESTOR_MATERIAL_TYPES)[document_type],
        "original_filename": safe_name,
        "content_type": content_type,
        "access_scope": "signed_in" if document_type in INVESTOR_MATERIAL_TYPES else "restricted",
        "stored_name": stored_name,
        "uploaded_at": datetime.now(timezone.utc).isoformat(),
    }
    if not is_multiple_material:
        documents = [item for item in documents if item.get("document_type") != document_type]
    documents.append(metadata)
    updated = dict(current_data)
    updated["documents"] = documents
    if document_type in updated.get("documents_not_applicable", []):
        updated["documents_not_applicable"] = [
            item for item in updated["documents_not_applicable"] if item != document_type
        ]
    profile.startup_pitch = updated
    db.add(profile)
    db.commit()

    if old_document:
        old_path = PRIVATE_UPLOAD_ROOT / str(current_user.id) / Path(old_document.get("stored_name", "")).name
        if old_path.is_file():
            old_path.unlink()

    return {
        "document_id": document_id,
        "document_type": document_type,
        "display_name": (DOCUMENT_TYPES | INVESTOR_MATERIAL_TYPES)[document_type],
        "original_filename": safe_name,
        "access_scope": metadata["access_scope"],
        "uploaded_at": metadata["uploaded_at"],
    }


@router.get("/showcase")
def list_investor_materials_showcase(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """List only presentation materials shared with signed-in platform users."""
    results = []
    for profile in db.query(StartupProfile).all():
        data = profile.startup_pitch or {}
        shared_documents = [
            {
                key: value
                for key, value in item.items()
                if key in {"document_id", "document_type", "display_name", "original_filename", "uploaded_at"}
            }
            for item in data.get("documents", [])
            if item.get("access_scope") == "signed_in"
        ]
        links = {
            key: data.get(key, "")
            for key in [
                "company_pitch_video_url",
                "elevator_pitch_video_url",
                "quick_pitch_video_url",
                "team_profile_video_url",
                "product_name",
                "product_description",
                "product_demo_url",
                "product_demo_video_url",
            ]
            if data.get(key)
        }
        if shared_documents or links:
            results.append({
                "startup_profile_id": str(profile.id),
                "startup_name": profile.startup_name or "Startup",
                "documents": shared_documents,
                "links": links,
            })
    return results


@router.get("/documents/registry")
def list_reviewer_documents(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    if (current_user.role or "").lower() not in {"government", "investor"}:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Only authorised Government or Investor accounts can view the document registry."
        )

    registry = []
    for profile in db.query(StartupProfile).all():
        documents = [
            {
                key: value
                for key, value in item.items()
                if key in {"document_id", "document_type", "display_name", "original_filename", "uploaded_at", "access_scope"}
            }
            for item in (profile.startup_pitch or {}).get("documents", [])
        ]
        if documents:
            registry.append({
                "startup_profile_id": str(profile.id),
                "startup_name": profile.startup_name,
                "documents": documents,
            })
    return registry


@router.get("/documents/{document_id}")
def download_pitch_document(
    document_id: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    if not re.fullmatch(r"[a-f0-9]{32}", document_id):
        raise HTTPException(status_code=404, detail="Document not found")

    # A startup owner may access their own file. Government and investor
    # accounts may access startup files after their role is assigned.
    is_reviewer = (current_user.role or "").lower() in {"government", "investor"}
    # Search all startups so signed-in users can retrieve published presentation
    # materials. Confidential registration files remain role-restricted.
    profiles = db.query(StartupProfile).all()

    for profile in profiles:
        data = profile.startup_pitch or {}
        for document in data.get("documents", []):
            if document.get("document_id") != document_id:
                continue
            is_owner = profile.user_id == current_user.id
            is_shared_material = document.get("access_scope") == "signed_in"
            if not (is_owner or is_reviewer or is_shared_material):
                raise HTTPException(status_code=403, detail="You do not have access to this document.")
            stored_name = Path(document.get("stored_name", "")).name
            owner_directory = PRIVATE_UPLOAD_ROOT / str(profile.user_id)
            file_path = owner_directory / stored_name
            if not file_path.is_file():
                raise HTTPException(status_code=404, detail="The stored document could not be found.")
            return FileResponse(
                file_path,
                media_type=document.get("content_type", "application/octet-stream"),
                filename=document.get("original_filename", "startup-document"),
                content_disposition_type="attachment",
                headers={"Cache-Control": "private, no-store", "X-Content-Type-Options": "nosniff"}
            )

    raise HTTPException(status_code=404, detail="Document not found")
