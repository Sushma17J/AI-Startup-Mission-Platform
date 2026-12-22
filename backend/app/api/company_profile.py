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


def make_company_profile_response(profile: StartupProfile, user: User) -> CompanyProfileResponse:
    secondary_problems = profile.secondary_problems or []
    solution_addressed_problems = profile.solution_addressed_problems or []

    required_values = [
        profile.startup_name,
        profile.year_of_registration,
        profile.about_company,
        profile.industry_sector,
        profile.business_model,
        profile.vision,
        profile.mission,
        profile.company_goals,
        profile.company_website,
        profile.linkedin_url,
        profile.contact_person_name,
        profile.contact_email,
        profile.contact_phone,
        profile.main_problem,
        profile.solution_brief,
        profile.solution_type
    ]
    profile_completed = (
        all(value is not None and str(value).strip() for value in required_values)
        and len(secondary_problems) >= 1
        and len(solution_addressed_problems) >= 1
    )

    return CompanyProfileResponse(
        startup_name=profile.startup_name,
        founder_name=profile.founder_name,
        year_of_registration=profile.year_of_registration,
        about_company=profile.about_company,
        industry_sector=profile.industry_sector,
        business_model=profile.business_model,
        vision=profile.vision,
        mission=profile.mission,
        company_goals=profile.company_goals,
        sdg_goals=profile.sdg_goals or [],
        company_website=profile.company_website,
        linkedin_url=profile.linkedin_url,
        social_media_link=profile.social_media_link,
        contact_person_name=profile.contact_person_name or profile.founder_name,
        contact_email=profile.contact_email or user.email,
        contact_phone=profile.contact_phone,
        main_problem=profile.main_problem,
        secondary_problems=secondary_problems,
        solution_addressed_problems=solution_addressed_problems,
        solution_brief=profile.solution_brief,
        solution_type=profile.solution_type,
        profile_completed=bool(profile_completed)
    )


@router.get("/", response_model=CompanyProfileResponse)
def get_company_profile(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    profile = db.scalar(
        select(StartupProfile).where(StartupProfile.user_id == current_user.id)
    )

    if profile is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Company profile not found"
        )

    return make_company_profile_response(profile, current_user)


@router.put("/", response_model=CompanyProfileResponse)
def update_company_profile(
    payload: CompanyProfileUpdate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    profile = db.scalar(
        select(StartupProfile).where(StartupProfile.user_id == current_user.id)
    )

    if profile is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Company profile not found"
        )

    profile.startup_name = payload.startup_name
    profile.year_of_registration = payload.year_of_registration
    profile.about_company = payload.about_company
    profile.industry_sector = payload.industry_sector
    profile.business_model = payload.business_model
    profile.vision = payload.vision
    profile.mission = payload.mission
    profile.company_goals = payload.company_goals
    profile.sdg_goals = payload.sdg_goals
    profile.company_website = str(payload.company_website)
    profile.linkedin_url = str(payload.linkedin_url)
    profile.social_media_link = (
        str(payload.social_media_link) if payload.social_media_link else None
    )

    profile.contact_person_name = payload.contact_person_name
    profile.contact_email = str(payload.contact_email)
    profile.contact_phone = payload.contact_phone

    profile.main_problem = payload.main_problem
    profile.secondary_problems = payload.secondary_problems
    profile.solution_addressed_problems = payload.solution_addressed_problems
    profile.solution_brief = payload.solution_brief
    profile.solution_type = payload.solution_type

    db.add(profile)
    db.commit()
    db.refresh(profile)

    return make_company_profile_response(profile, current_user)
