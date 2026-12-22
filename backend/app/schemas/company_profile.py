from datetime import datetime

from pydantic import BaseModel, Field, field_validator


class CompanyProfileUpdate(BaseModel):
    startup_name: str = Field(..., min_length=2, max_length=255)
    year_of_registration: int | None = Field(
        default=None,
        ge=1800,
        le=2100
    )

    @field_validator("startup_name")
    @classmethod
    def clean_startup_name(cls, value: str) -> str:
        cleaned = value.strip()
        if len(cleaned) < 2:
            raise ValueError("Startup name must contain at least 2 non-space characters")
        return cleaned

    @field_validator("year_of_registration")
    @classmethod
    def validate_registration_year(cls, value: int | None) -> int | None:
        if value is not None and value > datetime.now().year:
            raise ValueError("Registration year cannot be in the future")
        return value


class CompanyProfileResponse(BaseModel):
    startup_name: str
    founder_name: str
    year_of_registration: int | None = None
