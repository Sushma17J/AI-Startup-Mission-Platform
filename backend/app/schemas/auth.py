from datetime import datetime
from uuid import UUID

from pydantic import BaseModel, ConfigDict, EmailStr, Field, HttpUrl, field_validator


class StartupRegisterRequest(BaseModel):
    founder_name: str = Field(..., min_length=2, max_length=255)
    startup_name: str = Field(..., min_length=2, max_length=255)
    email: EmailStr = Field(...)
    password: str = Field(..., min_length=8, max_length=128)

    @field_validator("founder_name", "startup_name")
    @classmethod
    def clean_names(cls, value: str) -> str:
        cleaned = value.strip()
        if len(cleaned) < 2:
            raise ValueError("Must contain at least 2 non-space characters")
        return cleaned

    @field_validator("email", mode="before")
    @classmethod
    def clean_email(cls, value):
        if isinstance(value, str):
            return value.strip().lower()
        return value


class PartnerRegisterRequest(BaseModel):
    organisation_name: str = Field(..., min_length=2, max_length=255)
    organisation_website: HttpUrl | None = None
    organisation_location: str | None = Field(default=None, max_length=255)
    email: EmailStr = Field(...)
    password: str = Field(..., min_length=8, max_length=128)

    @field_validator("organisation_name")
    @classmethod
    def clean_organisation_name(cls, value: str) -> str:
        cleaned = value.strip()
        if len(cleaned) < 2:
            raise ValueError("Organisation name must contain at least 2 non-space characters")
        return cleaned

    @field_validator("organisation_location")
    @classmethod
    def clean_organisation_location(cls, value: str | None) -> str | None:
        if value is None:
            return None
        return value.strip() or None

    @field_validator("email", mode="before")
    @classmethod
    def clean_email(cls, value):
        if isinstance(value, str):
            return value.strip().lower()
        return value


class LoginRequest(BaseModel):
    email: EmailStr = Field(...)
    password: str = Field(..., min_length=1, max_length=128)

    @field_validator("email", mode="before")
    @classmethod
    def clean_email(cls, value):
        if isinstance(value, str):
            return value.strip().lower()
        return value


class UserResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: UUID
    email: EmailStr
    role: str
    founder_name: str | None = None
    startup_name: str | None = None
    organisation_name: str | None = None
    organisation_website: str | None = None
    organisation_location: str | None = None
    created_at: datetime


class TokenResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    user: UserResponse
