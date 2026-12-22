import uuid
from pathlib import Path

from fastapi import APIRouter, Depends, File, HTTPException, UploadFile, status
from sqlalchemy.orm import Session

from app.api.auth import get_current_user
from app.db.session import get_db
from app.models.startup_profile import StartupProfile
from app.models.users import User
from app.schemas.founding_team import FoundingTeamResponse, FoundingTeamUpdate


router = APIRouter()
UPLOAD_ROOT = Path(__file__).resolve().parents[2] / "uploads" / "founding_team"
MAX_PHOTO_SIZE = 5 * 1024 * 1024

ALLOWED_PHOTO_TYPES = {
    "image/jpeg": ("jpg", lambda data: data.startswith(b"\xff\xd8\xff")),
    "image/png": ("png", lambda data: data.startswith(b"\x89PNG\r\n\x1a\n")),
    "image/webp": ("webp", lambda data: data[:4] == b"RIFF" and data[8:12] == b"WEBP"),
}


def get_startup_profile(db: Session, user: User) -> StartupProfile:
    profile = db.query(StartupProfile).filter(StartupProfile.user_id == user.id).first()
    if profile is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Company profile not found"
        )
    return profile


def is_founding_team_complete(profile: StartupProfile) -> bool:
    return bool(
        profile.founder_details
        and profile.co_founders
        and profile.intern_total_count is not None
        and profile.male_count is not None
        and profile.female_count is not None
        and profile.experience_cards
        and profile.team_openings
    )


@router.get("/", response_model=FoundingTeamResponse)
def get_founding_team(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    profile = get_startup_profile(db, current_user)
    return FoundingTeamResponse(
        founder_details=profile.founder_details,
        co_founders=profile.co_founders or [],
        intern_total_count=profile.intern_total_count,
        male_count=profile.male_count,
        female_count=profile.female_count,
        experience_cards=profile.experience_cards or [],
        openings=profile.team_openings or [],
        profile_completed=is_founding_team_complete(profile)
    )


@router.put("/", response_model=FoundingTeamResponse)
def update_founding_team(
    payload: FoundingTeamUpdate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    profile = get_startup_profile(db, current_user)
    profile.founder_details = payload.founder_details.model_dump(mode="json")
    profile.co_founders = [member.model_dump(mode="json") for member in payload.co_founders]
    profile.intern_total_count = payload.intern_total_count
    profile.male_count = payload.male_count
    profile.female_count = payload.female_count
    profile.experience_cards = [card.model_dump(mode="json") for card in payload.experience_cards]
    profile.team_openings = [opening.model_dump(mode="json") for opening in payload.openings]

    db.add(profile)
    db.commit()
    db.refresh(profile)

    return FoundingTeamResponse(
        founder_details=profile.founder_details,
        co_founders=profile.co_founders or [],
        intern_total_count=profile.intern_total_count,
        male_count=profile.male_count,
        female_count=profile.female_count,
        experience_cards=profile.experience_cards or [],
        openings=profile.team_openings or [],
        profile_completed=is_founding_team_complete(profile)
    )


@router.post("/photo")
async def upload_founding_team_photo(
    file: UploadFile = File(...),
    current_user: User = Depends(get_current_user)
):
    if file.content_type not in ALLOWED_PHOTO_TYPES:
        raise HTTPException(
            status_code=status.HTTP_415_UNSUPPORTED_MEDIA_TYPE,
            detail="Upload a JPG, PNG or WEBP image."
        )

    contents = await file.read(MAX_PHOTO_SIZE + 1)
    if not contents:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="The uploaded image is empty."
        )
    if len(contents) > MAX_PHOTO_SIZE:
        raise HTTPException(
            status_code=status.HTTP_413_REQUEST_ENTITY_TOO_LARGE,
            detail="Each photo must be 5 MB or smaller."
        )

    extension, signature_check = ALLOWED_PHOTO_TYPES[file.content_type]
    if not signature_check(contents):
        raise HTTPException(
            status_code=status.HTTP_415_UNSUPPORTED_MEDIA_TYPE,
            detail="The selected file is not a valid JPG, PNG or WEBP image."
        )

    user_directory = UPLOAD_ROOT / str(current_user.id)
    user_directory.mkdir(parents=True, exist_ok=True)
    filename = f"{uuid.uuid4().hex}.{extension}"
    destination = user_directory / filename
    destination.write_bytes(contents)

    return {
        "photo_url": f"/uploads/founding_team/{current_user.id}/{filename}"
    }
