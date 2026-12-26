from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session

from app.api.auth import get_current_user
from app.db.session import get_db
from app.models.startup_opportunity import StartupOpportunity
from app.models.startup_profile import StartupProfile
from app.models.users import User

router = APIRouter()


def public_startup(profile: StartupProfile) -> dict:
    return {
        "id": str(profile.id),
        "startup_name": profile.startup_name,
        "founder_name": profile.founder_name,
        "company_logo": profile.company_logo,
        "country": profile.country,
        "state": profile.state,
        "district": profile.district,
        "about_company": profile.about_company,
        "industry_sector": profile.industry_sector,
        "business_model": profile.business_model,
        "sdg_goals": profile.sdg_goals or [],
        "created_at": profile.created_at.isoformat() if profile.created_at else None,
    }


def public_pitch(profile: StartupProfile) -> dict | None:
    pitch = profile.startup_pitch or {}
    if not pitch.get("pitch_completed"):
        return None
    return {
        "id": str(profile.id),
        "startup_name": profile.startup_name,
        "company_logo": profile.company_logo,
        "title": pitch.get("startup_brief") or profile.startup_name,
        "description": pitch.get("startup_brief") or profile.about_company or "",
        "industry_sector": profile.industry_sector,
        "business_model": profile.business_model,
        "created_at": profile.created_at.isoformat() if profile.created_at else None,
    }


def filter_and_sort(items: list[dict], search: str | None, industry: str | None = None,
                    location: str | None = None, business_model: str | None = None,
                    job_type: str | None = None, category: str | None = None,
                    sort_by: str = "recent") -> list[dict]:
    def matches(value, expected):
        return not expected or expected.casefold() in str(value or "").casefold()

    filtered = []
    for item in items:
        if search and search.strip():
            searchable = " ".join(str(value or "") for value in item.values()).casefold()
            if search.strip().casefold() not in searchable:
                continue
        item_location = item.get("location") or ", ".join(str(item.get(key) or "") for key in ("district", "state", "country"))
        if not matches(item.get("industry_sector"), industry):
            continue
        if not matches(item_location, location):
            continue
        if not matches(item.get("business_model"), business_model):
            continue
        if not matches(item.get("employment_type") or item.get("opening_type") or item.get("job_type"), job_type):
            continue
        if not matches(item.get("category"), category):
            continue
        filtered.append(item)

    if sort_by == "alphabetical":
        filtered.sort(key=lambda item: str(item.get("startup_name") or item.get("title") or item.get("role_title") or "").casefold())
    elif sort_by == "category":
        filtered.sort(key=lambda item: (str(item.get("category") or item.get("industry_sector") or "").casefold(),
                                        str(item.get("title") or item.get("startup_name") or "").casefold()))
    else:
        filtered.sort(key=lambda item: str(item.get("created_at") or item.get("published_at") or ""), reverse=True)
    return filtered


@router.get("/home")
def public_home(db: Session = Depends(get_db)):
    profiles = db.query(StartupProfile).filter(StartupProfile.is_public.is_(True)).all()
    startups = [public_startup(profile) for profile in profiles]
    pitches = [item for profile in profiles if (item := public_pitch(profile))]
    jobs = []
    for profile in profiles:
        for opening in profile.team_openings or []:
            status_value = str(opening.get("opening_status") or opening.get("status") or "Open").lower()
            if status_value == "open":
                jobs.append({
                    **opening,
                    "id": f"{profile.id}:{opening.get('id', len(jobs))}",
                    "company_name": profile.startup_name,
                    "company_logo": profile.company_logo,
                })
    opportunities = db.query(StartupOpportunity).filter(StartupOpportunity.status == "Published").order_by(
        StartupOpportunity.published_at.desc()
    ).limit(6).all()
    opportunity_items = [{
        "id": str(item.id), "title": item.title, "organisation_name": item.organisation_name,
        "category": item.category, "description": item.description, "location": item.location,
        "application_deadline": item.application_deadline.isoformat() if item.application_deadline else None,
        "website_url": item.website_url,
    } for item in opportunities]
    return {
        "startups": startups[:6],
        "pitches": pitches[:6],
        "jobs": jobs[:6],
        "opportunities": opportunity_items,
        "stats": {
            "startups": len(startups), "pitches": len(pitches),
            "jobs": len(jobs), "opportunities": len(opportunity_items),
        },
    }


@router.get("/startups")
def public_startups(
    search: str | None = Query(default=None, max_length=255),
    industry: str | None = Query(default=None, max_length=150),
    location: str | None = Query(default=None, max_length=255),
    business_model: str | None = Query(default=None, max_length=120),
    sort_by: str = Query(default="recent", pattern="^(recent|alphabetical|category)$"),
    db: Session = Depends(get_db),
):
    query = db.query(StartupProfile).filter(StartupProfile.is_public.is_(True))
    profiles = query.order_by(StartupProfile.created_at.desc()).all()
    items = [public_startup(profile) for profile in profiles]
    return filter_and_sort(items, search, industry=industry, location=location, business_model=business_model, sort_by=sort_by)


@router.get("/startups/{profile_id}")
def public_startup_detail(profile_id: UUID, db: Session = Depends(get_db)):
    profile = db.query(StartupProfile).filter(
        StartupProfile.id == profile_id, StartupProfile.is_public.is_(True)
    ).first()
    if profile is None:
        raise HTTPException(status_code=404, detail="Public startup profile not found.")
    founder = profile.founder_details or {}
    team = [
        {"name": member.get("name"), "designation": member.get("designation")}
        for member in [*(profile.co_founders or []), *(profile.team_members or [])]
        if member.get("name")
    ]
    return {
        **public_startup(profile),
        "company_website": profile.company_website,
        "linkedin_url": profile.linkedin_url,
        "main_problem": profile.main_problem,
        "ideal_customer_profile": profile.ideal_customer_profile,
        "solution_brief": profile.solution_brief,
        "solution_type": profile.solution_type,
        "services": profile.services or [],
        "products": profile.products or [],
        "founder_name": founder.get("name") or profile.founder_name,
        "public_team": team,
    }


@router.get("/pitches")
def public_pitches(
    search: str | None = Query(default=None, max_length=255),
    industry: str | None = Query(default=None, max_length=150),
    sort_by: str = Query(default="recent", pattern="^(recent|alphabetical|category)$"),
    db: Session = Depends(get_db),
):
    items = [item for profile in db.query(StartupProfile).filter(StartupProfile.is_public.is_(True)).all()
             if (item := public_pitch(profile))]
    return filter_and_sort(items, search, industry=industry, sort_by=sort_by)


@router.get("/jobs")
def public_jobs(
    search: str | None = Query(default=None, max_length=255),
    location: str | None = Query(default=None, max_length=255),
    job_type: str | None = Query(default=None, max_length=100),
    sort_by: str = Query(default="recent", pattern="^(recent|alphabetical|category)$"),
    db: Session = Depends(get_db),
):
    items = []
    for profile in db.query(StartupProfile).filter(StartupProfile.is_public.is_(True)).all():
        for index, opening in enumerate(profile.team_openings or []):
            status_value = str(opening.get("opening_status") or opening.get("status") or "Open").lower()
            if status_value != "open":
                continue
            items.append({
                **opening, "id": f"{profile.id}:{opening.get('id', index)}",
                "company_name": profile.startup_name, "company_logo": profile.company_logo,
                "industry_sector": profile.industry_sector,
                "created_at": profile.created_at.isoformat() if profile.created_at else None,
            })
    return filter_and_sort(items, search, location=location, job_type=job_type, sort_by=sort_by)


@router.get("/opportunities")
def public_opportunities(
    search: str | None = Query(default=None, max_length=255),
    category: str | None = Query(default=None, max_length=60),
    location: str | None = Query(default=None, max_length=255),
    sort_by: str = Query(default="recent", pattern="^(recent|alphabetical|category)$"),
    db: Session = Depends(get_db),
):
    query = db.query(StartupOpportunity).filter(StartupOpportunity.status == "Published")
    records = query.order_by(StartupOpportunity.published_at.desc()).all()
    items = [{
        "id": str(item.id), "title": item.title, "organisation_name": item.organisation_name,
        "category": item.category, "description": item.description, "domain": item.domain,
        "location": item.location, "eligibility": item.eligibility, "funding_support": item.funding_support,
        "funding_amount": item.funding_amount, "duration": item.duration,
        "application_deadline": item.application_deadline.isoformat() if item.application_deadline else None,
        "website_url": item.website_url,
        "published_at": item.published_at.isoformat() if item.published_at else None,
    } for item in records]
    return filter_and_sort(items, search, location=location, category=category, sort_by=sort_by)


@router.patch("/visibility")
def update_public_visibility(
    payload: dict,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    if (current_user.role or "").lower() != "startup":
        raise HTTPException(status_code=403, detail="Only startup founders can change startup visibility.")
    if set(payload) != {"is_public"} or not isinstance(payload.get("is_public"), bool):
        raise HTTPException(status_code=422, detail="Provide is_public as true or false.")
    profile = db.query(StartupProfile).filter(StartupProfile.user_id == current_user.id).first()
    if profile is None:
        raise HTTPException(status_code=404, detail="Company profile not found.")
    profile.is_public = payload["is_public"]
    db.add(profile)
    db.commit()
    return {"is_public": profile.is_public, "message": "Public visibility updated."}
