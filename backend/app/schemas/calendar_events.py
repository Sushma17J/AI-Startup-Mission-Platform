from datetime import date, datetime, time
from typing import Literal
from uuid import UUID

from pydantic import BaseModel, ConfigDict, Field, field_validator


CalendarEventType = Literal["Deadline", "Interview", "Meeting", "Task", "Reminder", "Other"]


class CalendarEventCreate(BaseModel):
    title: str = Field(..., min_length=2, max_length=255)
    event_type: CalendarEventType = "Reminder"
    event_date: date
    event_time: time | None = None
    description: str | None = Field(default=None, max_length=5000)
    application_id: UUID | None = None

    @field_validator("title")
    @classmethod
    def trim_title(cls, value: str) -> str:
        cleaned = value.strip()
        if not cleaned:
            raise ValueError("Enter an event title")
        return cleaned

    @field_validator("description")
    @classmethod
    def trim_description(cls, value: str | None) -> str | None:
        if value is None:
            return None
        return value.strip() or None


class CalendarEventUpdate(BaseModel):
    title: str | None = Field(default=None, min_length=2, max_length=255)
    event_type: CalendarEventType | None = None
    event_date: date | None = None
    event_time: time | None = None
    description: str | None = Field(default=None, max_length=5000)
    application_id: UUID | None = None

    @field_validator("title")
    @classmethod
    def trim_title(cls, value: str | None) -> str | None:
        if value is None:
            return None
        cleaned = value.strip()
        if not cleaned:
            raise ValueError("Enter an event title")
        return cleaned

    @field_validator("description")
    @classmethod
    def trim_description(cls, value: str | None) -> str | None:
        if value is None:
            return None
        return value.strip() or None


class CalendarEventResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: UUID
    application_id: UUID | None = None
    title: str
    event_type: str
    event_date: date
    event_time: time | None = None
    description: str | None = None
    created_at: datetime
    updated_at: datetime
