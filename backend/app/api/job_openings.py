from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.api.auth import get_current_user
from app.db.session import get_db
from app.models.startup_profile import StartupProfile
from app.models.users import User
from app.schemas.job_openings import JobOpeningsResponse, JobOpeningsUpdate


router = APIRouter()


def get_startup_profile(db: Session, user: User) -> StartupProfile:
    if (user.role or "").lower() != "startup":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Job openings belong to a startup founder account."
        )
    profile = db.query(StartupProfile).filter(StartupProfile.user_id == user.id).first()
    if profile is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Company profile not found"
        )
    return profile


def make_job_openings_response(profile: StartupProfile) -> JobOpeningsResponse:
    openings = profile.team_openings or []
    return JobOpeningsResponse(
        openings=openings,
        profile_completed=bool(openings)
    )


@router.get("/", response_model=JobOpeningsResponse)
def get_job_openings(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    profile = get_startup_profile(db, current_user)
    return make_job_openings_response(profile)


@router.put("/", response_model=JobOpeningsResponse)
def update_job_openings(
    payload: JobOpeningsUpdate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    profile = get_startup_profile(db, current_user)
    profile.team_openings = [
        opening.model_dump(mode="json")
        for opening in payload.openings
    ]

    db.add(profile)
    db.commit()
    db.refresh(profile)

    return make_job_openings_response(profile)
