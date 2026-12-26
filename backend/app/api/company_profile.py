from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.api.auth import get_current_user
from app.db.session import get_db
from app.models.startup_profile import StartupProfile
from app.models.users import User
from app.schemas.company_profile import (
    CompanyProfileResponse,
    CompanyProfileUpdate,
    CompanyProfileSectionUpdate
)


router = APIRouter()


def require_startup_user(user: User) -> None:
    if (user.role or "").lower() != "startup":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="This company profile belongs to a startup founder account."
        )


def make_company_profile_response(profile: StartupProfile, user: User) -> CompanyProfileResponse:
    secondary_problems = profile.secondary_problems or []
    solution_addressed_problems = profile.solution_addressed_problems or []
    services = profile.services or []
    products = profile.products or []
    if not products and any((profile.technology_stack, profile.apis_integrations, profile.product_domain, profile.interface_details)):
        products = [{
            "name": profile.product_domain or "Existing product",
            "description": profile.interface_details or "Existing product details",
            "technology_stack": profile.technology_stack or "Legacy technology details",
            "apis_integrations": profile.apis_integrations or "Not applicable",
            "product_domain": profile.product_domain or "General",
            "interface_details": profile.interface_details or "Existing product experience"
        }]

    required_values = [
        profile.startup_name,
        profile.year_of_registration,
        profile.company_logo,
        profile.country,
        profile.state,
        profile.district,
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
        profile.impact_of_solution,
        profile.solution_type
    ]
    services_complete = profile.solution_type not in {"Service", "Both"} or bool(services)
    products_complete = profile.solution_type not in {"Product", "Both"} or bool(products)
    profile_completed = (
        all(value is not None and str(value).strip() for value in required_values)
        and services_complete
        and products_complete
        and len(solution_addressed_problems) >= 1
    )

    return CompanyProfileResponse(
        is_public=bool(profile.is_public),
        startup_name=profile.startup_name,
        founder_name=profile.founder_name,
        year_of_registration=profile.year_of_registration,
        company_logo=profile.company_logo,
        country=profile.country,
        state=profile.state,
        district=profile.district,
        about_company=profile.about_company,
        industry_sector=profile.industry_sector,
        business_model=profile.business_model,
        vision=profile.vision,
        mission=profile.mission,
        company_goals=profile.company_goals,
        sdg_goals=profile.sdg_goals or [],
        company_website=profile.company_website,
        linkedin_url=profile.linkedin_url,
        instagram_link=(profile.social_links or {}).get("instagram") or profile.social_media_link,
        twitter_link=(profile.social_links or {}).get("twitter"),
        facebook_link=(profile.social_links or {}).get("facebook"),
        youtube_link=(profile.social_links or {}).get("youtube"),
        social_media_link=profile.social_media_link,
        contact_person_name=profile.contact_person_name,
        contact_email=profile.contact_email,
        contact_phone=profile.contact_phone,
        main_problem=profile.main_problem,
        ideal_customer_profile=profile.ideal_customer_profile,
        secondary_problems=secondary_problems,
        solution_addressed_problems=solution_addressed_problems,
        solution_brief=profile.solution_brief,
        impact_of_solution=profile.impact_of_solution,
        solution_type=profile.solution_type,
        services=services,
        products=products,
        technology_stack=profile.technology_stack,
        apis_integrations=profile.apis_integrations,
        product_domain=profile.product_domain,
        interface_details=profile.interface_details,
        customer_feedback=profile.customer_feedback,
        demo_video_link=profile.demo_video_link,
        supporting_links=profile.supporting_links,
        profile_completed=bool(profile_completed)
    )


@router.get("/", response_model=CompanyProfileResponse)
def get_company_profile(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    require_startup_user(current_user)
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
    require_startup_user(current_user)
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
    profile.company_logo = payload.company_logo
    profile.country = payload.country
    profile.state = payload.state
    profile.district = payload.district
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

    profile.social_links = {
        "instagram": str(payload.instagram_link) if payload.instagram_link else None,
        "twitter": str(payload.twitter_link) if payload.twitter_link else None,
        "facebook": str(payload.facebook_link) if payload.facebook_link else None,
        "youtube": str(payload.youtube_link) if payload.youtube_link else None,
    }

    profile.contact_person_name = payload.contact_person_name
    profile.contact_email = str(payload.contact_email)
    profile.contact_phone = payload.contact_phone

    profile.main_problem = payload.main_problem
    profile.ideal_customer_profile = payload.ideal_customer_profile
    profile.secondary_problems = payload.secondary_problems
    profile.solution_addressed_problems = payload.solution_addressed_problems
    profile.solution_brief = payload.solution_brief
    profile.impact_of_solution = payload.impact_of_solution
    profile.solution_type = payload.solution_type
    profile.services = [item.model_dump() for item in payload.services]
    profile.products = [item.model_dump() for item in payload.products]

    first_product = payload.products[0] if payload.products else None
    profile.technology_stack = first_product.technology_stack if first_product else None
    profile.apis_integrations = first_product.apis_integrations if first_product else None
    profile.product_domain = first_product.product_domain if first_product else None
    profile.interface_details = first_product.interface_details if first_product else None

    profile.customer_feedback = payload.customer_feedback
    profile.demo_video_link = str(payload.demo_video_link) if payload.demo_video_link else None
    profile.supporting_links = payload.supporting_links

    db.add(profile)
    db.commit()
    db.refresh(profile)

    return make_company_profile_response(profile, current_user)


@router.patch("/", response_model=CompanyProfileResponse)
def update_company_profile_section(
    payload: CompanyProfileSectionUpdate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Save only the fields belonging to the active Company Profile section."""
    require_startup_user(current_user)
    profile = db.scalar(
        select(StartupProfile).where(StartupProfile.user_id == current_user.id)
    )
    if profile is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Company profile not found"
        )

    values = payload.model_dump(exclude_unset=True)
    simple_fields = {
        "startup_name", "year_of_registration", "company_logo", "country", "state", "district", "about_company", "industry_sector",
        "business_model", "vision", "mission", "company_goals", "sdg_goals",
        "contact_person_name", "contact_email", "contact_phone", "main_problem",
        "ideal_customer_profile", "secondary_problems", "solution_addressed_problems",
        "solution_brief", "impact_of_solution", "solution_type", "customer_feedback",
        "supporting_links"
    }
    for field in simple_fields:
        if field in values:
            setattr(profile, field, values[field])

    for field in ("company_website", "linkedin_url"):
        if field in values:
            setattr(profile, field, str(values[field]) if values[field] else None)

    if any(field in values for field in ("instagram_link", "twitter_link", "facebook_link", "youtube_link")):
        links = dict(profile.social_links or {})
        for field, key in (("instagram_link", "instagram"), ("twitter_link", "twitter"), ("facebook_link", "facebook"), ("youtube_link", "youtube")):
            if field in values:
                links[key] = str(values[field]) if values[field] else None
        profile.social_links = links

    if "services" in values:
        profile.services = [item.model_dump() for item in payload.services or []]
    if "products" in values:
        profile.products = [item.model_dump() for item in payload.products or []]
        first_product = (payload.products or [None])[0]
        profile.technology_stack = first_product.technology_stack if first_product else None
        profile.apis_integrations = first_product.apis_integrations if first_product else None
        profile.product_domain = first_product.product_domain if first_product else None
        profile.interface_details = first_product.interface_details if first_product else None

    if "demo_video_link" in values:
        profile.demo_video_link = str(payload.demo_video_link) if payload.demo_video_link else None

    db.add(profile)
    db.commit()
    db.refresh(profile)
    return make_company_profile_response(profile, current_user)



@router.delete("/", status_code=status.HTTP_200_OK)
def delete_company_profile(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Delete the authenticated founder's startup profile and dependent applications."""
    require_startup_user(current_user)
    profile = db.scalar(
        select(StartupProfile).where(StartupProfile.user_id == current_user.id)
    )
    if profile is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Startup profile not found."
        )

    db.delete(profile)
    db.commit()
    return {
        "message": "Startup profile and its linked application records were deleted. Your login account remains active."
    }
