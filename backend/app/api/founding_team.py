import re
import uuid
from io import BytesIO
from pathlib import Path

from PIL import Image, UnidentifiedImageError

from fastapi import APIRouter, Depends, File, HTTPException, UploadFile, status
from fastapi.responses import FileResponse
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
    if (user.role or "").lower() != "startup":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="This founding team belongs to a startup founder account."
        )
    profile = db.query(StartupProfile).filter(StartupProfile.user_id == user.id).first()
    if profile is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Company profile not found"
        )
    return profile


def count_team_genders(founder_details, co_founders, team_members):
    members = [founder_details or {}, *(co_founders or []), *(team_members or [])]
    genders = [member.get("gender") for member in members]
    return {
        "male_count": genders.count("Male"),
        "female_count": genders.count("Female"),
        "other_count": genders.count("Other / Prefer not to say"),
        "total_team_members": len(members),
    }


def is_founding_team_complete(profile: StartupProfile) -> bool:
    founder = profile.founder_details or {}
    co_founders = profile.co_founders or []
    return bool(
        founder
        and founder.get("gender")
        and founder.get("state")
        and founder.get("district")
        and co_founders
        and all(member.get("gender") and member.get("state") and member.get("district") for member in co_founders)
        and profile.intern_total_count is not None
    )


def make_founding_team_response(profile: StartupProfile) -> FoundingTeamResponse:
    counts = count_team_genders(
        profile.founder_details,
        profile.co_founders or [],
        profile.team_members or []
    )
    return FoundingTeamResponse(
        founder_details=profile.founder_details,
        co_founders=profile.co_founders or [],
        team_members=profile.team_members or [],
        intern_total_count=profile.intern_total_count,
        **counts,
        experience_cards=profile.experience_cards or [],
        openings=profile.team_openings or [],
        profile_completed=is_founding_team_complete(profile)
    )


@router.get("/", response_model=FoundingTeamResponse)
def get_founding_team(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    profile = get_startup_profile(db, current_user)
    return make_founding_team_response(profile)


@router.put("/", response_model=FoundingTeamResponse)
def update_founding_team(
    payload: FoundingTeamUpdate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    profile = get_startup_profile(db, current_user)
    owner_directory = (UPLOAD_ROOT / str(current_user.id)).resolve()
    photo_members = [payload.founder_details, *payload.co_founders, *payload.team_members]
    for member in photo_members:
        photo_url = member.photo_url
        filename = Path(photo_url).name
        is_new_url = photo_url == f"/api/founding-team/photo/{filename}"
        is_legacy_url = photo_url == f"/uploads/founding_team/{current_user.id}/{filename}"
        if not (is_new_url or is_legacy_url) or not re.fullmatch(r"[a-f0-9]{32}\.(jpg|png|webp)", filename):
            raise HTTPException(status_code=422, detail="Upload a profile photo belonging to your own founder account.")
        photo_path = (owner_directory / filename).resolve()
        if photo_path.parent != owner_directory or not photo_path.is_file():
            raise HTTPException(status_code=422, detail="A selected team photo is unavailable. Upload it again.")
    profile.founder_details = payload.founder_details.model_dump(mode="json")
    profile.co_founders = [member.model_dump(mode="json") for member in payload.co_founders]
    profile.team_members = [member.model_dump(mode="json") for member in payload.team_members]
    profile.intern_total_count = payload.intern_total_count
    # Retain the legacy JSON column for compatibility; Experience Cards are now
    # represented as individual team-member profiles instead.
    profile.experience_cards = []

    counts = count_team_genders(
        profile.founder_details,
        profile.co_founders,
        profile.team_members
    )
    # Keep the existing aggregate columns in sync for reporting compatibility.
    profile.male_count = counts["male_count"]
    profile.female_count = counts["female_count"]
    profile.other_count = counts["other_count"]

    db.add(profile)
    db.commit()
    db.refresh(profile)

    return make_founding_team_response(profile)


@router.post("/photo")
async def upload_founding_team_photo(
    file: UploadFile = File(...),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    get_startup_profile(db, current_user)
    if (file.content_type or "").lower() not in ALLOWED_PHOTO_TYPES:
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

    content_type = (file.content_type or "").lower()
    extension, signature_check = ALLOWED_PHOTO_TYPES[content_type]
    if not signature_check(contents):
        raise HTTPException(
            status_code=status.HTTP_415_UNSUPPORTED_MEDIA_TYPE,
            detail="The selected file is not a valid JPG, PNG or WEBP image."
        )

    expected_format = {"image/jpeg": "JPEG", "image/png": "PNG", "image/webp": "WEBP"}[content_type]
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
            detail="The uploaded photo could not be decoded as a safe image."
        ) from image_error

    user_directory = UPLOAD_ROOT / str(current_user.id)
    user_directory.mkdir(parents=True, exist_ok=True)
    filename = f"{uuid.uuid4().hex}.{extension}"
    destination = user_directory / filename
    destination.write_bytes(contents)

    return {
        "photo_url": f"/api/founding-team/photo/{filename}"
    }


@router.delete("/photo/{filename}")
def delete_founding_team_photo(
    filename: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    get_startup_profile(db, current_user)
    if not re.fullmatch(r"[a-f0-9]{32}\.(jpg|png|webp)", filename):
        raise HTTPException(status_code=404, detail="Team photo not found.")

    owner_directory = (UPLOAD_ROOT / str(current_user.id)).resolve()
    file_path = (owner_directory / filename).resolve()
    if file_path.parent != owner_directory or not file_path.is_file():
        raise HTTPException(status_code=404, detail="Team photo not found.")

    file_path.unlink()
    return {"message": "Profile photo deleted successfully."}


@router.get("/photo/{filename}")
def download_founding_team_photo(
    filename: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    get_startup_profile(db, current_user)
    if not re.fullmatch(r"[a-f0-9]{32}\.(jpg|png|webp)", filename):
        raise HTTPException(status_code=404, detail="Team photo not found.")

    owner_directory = (UPLOAD_ROOT / str(current_user.id)).resolve()
    file_path = (owner_directory / filename).resolve()
    if file_path.parent != owner_directory or not file_path.is_file():
        raise HTTPException(status_code=404, detail="Team photo not found.")

    media_type = {
        ".jpg": "image/jpeg",
        ".png": "image/png",
        ".webp": "image/webp",
    }[file_path.suffix]
    return FileResponse(
        file_path,
        media_type=media_type,
        headers={"Cache-Control": "private, no-store", "X-Content-Type-Options": "nosniff"},
    )
