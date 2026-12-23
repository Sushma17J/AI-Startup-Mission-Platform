from pathlib import Path

from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from sqlalchemy import text
from sqlalchemy.exc import SQLAlchemyError

from app.api.auth import router as auth_router
from app.api.company_profile import router as company_profile_router
from app.api.founding_team import router as founding_team_router
from app.api.startup_pitch import router as startup_pitch_router
from app.api.job_openings import router as job_openings_router
from app.api.applications import router as applications_router
from app.api.calendar_events import router as calendar_events_router
from app.api.opportunities import router as opportunities_router
from app.db.session import engine


app = FastAPI(
    title="AI Startup Mission Platform",
    description="Startup and Incubator Facilitation Platform",
    version="1.0.0"
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5173",
        "http://127.0.0.1:5173"
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"]
)

app.include_router(auth_router, prefix="/api/auth", tags=["Authentication"])
app.include_router(
    company_profile_router,
    prefix="/api/company-profile",
    tags=["Company Profile"]
)
app.include_router(
    founding_team_router,
    prefix="/api/founding-team",
    tags=["Founding Team"]
)
app.include_router(
    startup_pitch_router,
    prefix="/api/startup-pitch",
    tags=["Startup Pitch"]
)
app.include_router(
    job_openings_router,
    prefix="/api/job-openings",
    tags=["Job Openings"]
)

app.include_router(
    applications_router,
    prefix="/api/applications",
    tags=["Startup Applications"]
)
app.include_router(
    calendar_events_router,
    prefix="/api/calendar-events",
    tags=["Startup Calendar"]
)
app.include_router(
    opportunities_router,
    prefix="/api/opportunities",
    tags=["Startup Opportunities"]
)

UPLOAD_ROOT = Path(__file__).resolve().parents[1] / "uploads"
UPLOAD_ROOT.mkdir(parents=True, exist_ok=True)
app.mount("/uploads", StaticFiles(directory=UPLOAD_ROOT), name="uploads")


@app.get("/")
def home():
    return {
        "message": "Welcome to AI Startup Mission Platform API"
    }


@app.get("/api/health")
def health():
    return {
        "status": "success",
        "message": "FastAPI backend is running"
    }


@app.get("/api/health/database")
def database_health():
    try:
        with engine.connect() as connection:
            connection.execute(text("SELECT 1"))

        return {
            "status": "success",
            "database": "PostgreSQL",
            "message": "Database connected successfully"
        }

    except SQLAlchemyError as error:
        raise HTTPException(
            status_code=503,
            detail="Database connection failed. Check configuration."
        ) from error
