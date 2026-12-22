from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.api.auth import get_current_user
from app.db.session import get_db
from app.models.startup_profile import StartupProfile
from app.models.users import User
from app.schemas.company_profile import (
    CompanyProfileResponse,
    CompanyProfileUpdate
)


router = APIRouter()


@router.get("/", response_model=CompanyProfileResponse)
def get_company_profile(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    profile = db.scalar(
        select(StartupProfile).where(
            StartupProfile.user_id == current_user.id
        )
    )

    if profile is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Company profile not found"
        )

    return CompanyProfileResponse(
        startup_name=profile.startup_name,
        founder_name=profile.founder_name,
        year_of_registration=profile.year_of_registration
    )


@router.put("/", response_model=CompanyProfileResponse)
def update_company_profile(
    payload: CompanyProfileUpdate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    profile = db.scalar(
        select(StartupProfile).where(
            StartupProfile.user_id == current_user.id
        )
    )

    if profile is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Company profile not found"
        )

    profile.startup_name = payload.startup_name
    profile.year_of_registration = payload.year_of_registration

    db.add(profile)
    db.commit()
    db.refresh(profile)

    return CompanyProfileResponse(
        startup_name=profile.startup_name,
        founder_name=profile.founder_name,
        year_of_registration=profile.year_of_registration
    )
