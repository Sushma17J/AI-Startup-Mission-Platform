from datetime import date, datetime
from typing import Literal
from uuid import UUID

from pydantic import BaseModel, ConfigDict, Field, HttpUrl, field_validator


OpportunityCategory = Literal[
    "Incubator Programme",
    "Mentorship",
    "Advisory",
    "Investor",
    "Grant",
    "Hackathon",
    "Corporate Collaboration",
    "Other",
]


class OpportunityCreate(BaseModel):
    category: OpportunityCategory
    title: str = Field(..., min_length=3, max_length=255)
    description: str = Field(..., min_length=20, max_length=10000)
    domain: str | None = Field(default=None, max_length=255)
    location: str | None = Field(default=None, max_length=255)
    funding_support: str | None = Field(default=None, max_length=255)
    funding_amount: str | None = Field(default=None, max_length=255)
    eligibility: str | None = Field(default=None, max_length=5000)
    duration: str | None = Field(default=None, max_length=150)
    application_deadline: date | None = None
    website_url: HttpUrl | None = None
    status: Literal["Draft", "Published"] = "Draft"

    @field_validator("title", "description")
    @classmethod
    def clean_required_text(cls, value: str) -> str:
        cleaned = value.strip()
        if len(cleaned) < (3 if value == value.strip() else 3):
            raise ValueError("Enter meaningful text")
        return cleaned

    @field_validator("domain", "location", "funding_support", "funding_amount", "eligibility", "duration")
    @classmethod
    def clean_optional_text(cls, value: str | None) -> str | None:
        if value is None:
            return None
        return value.strip() or None


class OpportunityUpdate(BaseModel):
    category: OpportunityCategory | None = None
    title: str | None = Field(default=None, min_length=3, max_length=255)
    description: str | None = Field(default=None, min_length=20, max_length=10000)
    domain: str | None = Field(default=None, max_length=255)
    location: str | None = Field(default=None, max_length=255)
    funding_support: str | None = Field(default=None, max_length=255)
    funding_amount: str | None = Field(default=None, max_length=255)
    eligibility: str | None = Field(default=None, max_length=5000)
    duration: str | None = Field(default=None, max_length=150)
    application_deadline: date | None = None
    website_url: HttpUrl | None = None

    @field_validator("title", "description")
    @classmethod
    def clean_optional_required_text(cls, value: str | None) -> str | None:
        if value is None:
            return None
        cleaned = value.strip()
        if not cleaned:
            raise ValueError("This field cannot be blank")
        return cleaned


class OpportunityStatusUpdate(BaseModel):
    status: Literal["Draft", "Published", "Closed"]


class OpportunityResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: UUID
    owner_user_id: UUID
    organisation_name: str
    organisation_website: str | None = None
    category: str
    title: str
    description: str
    domain: str | None = None
    location: str | None = None
    funding_support: str | None = None
    funding_amount: str | None = None
    eligibility: str | None = None
    duration: str | None = None
    application_deadline: date | None = None
    website_url: str | None = None
    status: str
    published_at: datetime | None = None
    created_at: datetime
    updated_at: datetime
    application_count: int = 0
    my_application_number: str | None = None
    my_application_status: str | None = None
