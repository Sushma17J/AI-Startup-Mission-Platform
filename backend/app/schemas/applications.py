from datetime import date, datetime
from typing import Literal
from uuid import UUID

from pydantic import BaseModel, ConfigDict, Field, HttpUrl, field_validator


ApplicationStatus = Literal[
    "Saved", "Draft", "Submitted", "Under Review", "Shortlisted",
    "Interview Scheduled", "Accepted", "Rejected", "Waitlisted", "Withdrawn"
]


class ApplicationCreate(BaseModel):
    incubator_name: str = Field(..., min_length=2, max_length=255)
    programme_name: str = Field(..., min_length=2, max_length=255)
    programme_type: str = Field(default="Incubation", min_length=2, max_length=100)
    location: str | None = Field(default=None, max_length=255)
    programme_url: HttpUrl | None = None
    application_deadline: date | None = None
    founder_notes: str | None = Field(default=None, max_length=10000)
    next_action: str | None = Field(default=None, max_length=500)
    reminder_at: datetime | None = None
    documents_selected: list[str] = Field(default_factory=list, max_length=40)
    status: Literal["Saved", "Draft"] = "Saved"
    source: Literal["manual", "discovery"] = "manual"

    @field_validator("incubator_name", "programme_name", "programme_type")
    @classmethod
    def trim_required_text(cls, value: str) -> str:
        value = value.strip()
        if not value:
            raise ValueError("This field is required")
        return value

    @field_validator("location", "founder_notes", "next_action")
    @classmethod
    def trim_optional_text(cls, value: str | None) -> str | None:
        if value is None:
            return None
        value = value.strip()
        return value or None

    @field_validator("programme_url")
    @classmethod
    def require_https_url(cls, value):
        if value and value.scheme not in {"http", "https"}:
            raise ValueError("Enter a valid programme website URL")
        return value


class ApplicationUpdate(BaseModel):
    incubator_name: str | None = Field(default=None, min_length=2, max_length=255)
    programme_name: str | None = Field(default=None, min_length=2, max_length=255)
    programme_type: str | None = Field(default=None, min_length=2, max_length=100)
    location: str | None = Field(default=None, max_length=255)
    programme_url: HttpUrl | None = None
    application_deadline: date | None = None
    founder_notes: str | None = Field(default=None, max_length=10000)
    next_action: str | None = Field(default=None, max_length=500)
    reminder_at: datetime | None = None
    interview_at: datetime | None = None
    interview_mode: str | None = Field(default=None, max_length=100)
    interview_notes: str | None = Field(default=None, max_length=5000)
    documents_selected: list[str] | None = Field(default=None, max_length=40)

    @field_validator("incubator_name", "programme_name", "programme_type")
    @classmethod
    def trim_required_if_provided(cls, value: str | None) -> str | None:
        if value is None:
            return None
        cleaned = value.strip()
        if not cleaned:
            raise ValueError("This field cannot be blank")
        return cleaned


class ApplicationSubmitRequest(BaseModel):
    consent_to_share: bool = Field(...)
    documents_selected: list[str] = Field(default_factory=list, max_length=40)


class ApplicationStatusUpdate(BaseModel):
    status: Literal[
        "Under Review", "Shortlisted", "Interview Scheduled",
        "Accepted", "Rejected", "Waitlisted"
    ]
    note: str | None = Field(default=None, max_length=3000)
    interview_at: datetime | None = None
    interview_mode: str | None = Field(default=None, max_length=100)
    interview_notes: str | None = Field(default=None, max_length=5000)
    feedback: str | None = Field(default=None, max_length=5000)


class ApplicationFollowUpUpdate(BaseModel):
    founder_notes: str | None = Field(default=None, max_length=10000)
    next_action: str | None = Field(default=None, max_length=500)
    reminder_at: datetime | None = None


class ApplicationCommunicationCreate(BaseModel):
    message: str = Field(..., min_length=2, max_length=4000)
    communication_type: Literal["Note", "Email", "Call", "Meeting", "Interview"] = "Note"

    @field_validator("message")
    @classmethod
    def trim_message(cls, value: str) -> str:
        cleaned = value.strip()
        if not cleaned:
            raise ValueError("Enter a message or note")
        return cleaned


class ApplicationResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: UUID
    application_number: str
    opportunity_id: UUID | None = None
    incubator_name: str
    programme_name: str
    programme_type: str
    location: str | None = None
    programme_url: str | None = None
    application_deadline: date | None = None
    status: str
    status_history: list[dict] = Field(default_factory=list)
    source: str
    founder_notes: str | None = None
    next_action: str | None = None
    reminder_at: datetime | None = None
    interview_at: datetime | None = None
    interview_mode: str | None = None
    interview_notes: str | None = None
    feedback: str | None = None
    communications: list[dict] = Field(default_factory=list)
    documents_selected: list[str] = Field(default_factory=list)
    profile_snapshot: dict | None = None
    company_logo_document_id: str | None = None
    consent_to_share: bool = False
    applied_at: datetime | None = None
    withdrawn_at: datetime | None = None
    created_at: datetime
    updated_at: datetime
