from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy import text
from sqlalchemy.exc import SQLAlchemyError

from app.api.auth import router as auth_router
from app.api.company_profile import router as company_profile_router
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
