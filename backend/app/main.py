from fastapi import FastAPI, HTTPException
from sqlalchemy import text
from sqlalchemy.exc import SQLAlchemyError

from app.db.session import engine

app = FastAPI(
    title="AI Startup Mission Platform",
    description="Startup and Incubator Facilitation Platform",
    version="1.0.0"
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