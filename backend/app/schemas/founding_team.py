from typing import Literal

from pydantic import BaseModel, EmailStr, Field, HttpUrl, field_validator


class TeamMemberDetails(BaseModel):
    name: str = Field(..., min_length=2, max_length=255)
    email: EmailStr
    phone: str = Field(..., min_length=7, max_length=30)
    linkedin_url: HttpUrl
    website_url: HttpUrl
    education: str = Field(..., min_length=2, max_length=2000)
    certifications: str = Field(..., min_length=2, max_length=3000)
    experience: str = Field(..., min_length=2, max_length=4000)
    company_work: str = Field(..., min_length=2, max_length=4000)
    key_roles: str = Field(..., min_length=2, max_length=3000)
    photo_url: str = Field(..., min_length=1, max_length=500)

    @field_validator(
        "name",
        "education",
        "certifications",
        "experience",
        "company_work",
        "key_roles"
    )
    @classmethod
    def trim_required_text(cls, value: str) -> str:
        cleaned = value.strip()
        if not cleaned:
            raise ValueError("This field is required")
        return cleaned

    @field_validator("email", mode="before")
    @classmethod
    def normalize_email(cls, value):
        return value.strip().lower() if isinstance(value, str) else value

    @field_validator("phone")
    @classmethod
    def validate_phone(cls, value: str) -> str:
        cleaned = value.strip()
        digits = sum(character.isdigit() for character in cleaned)
        allowed = all(character.isdigit() or character in "+ ()-" for character in cleaned)
        if not allowed or digits < 7:
            raise ValueError("Enter a valid phone number")
        return cleaned

    @field_validator("photo_url")
    @classmethod
    def validate_uploaded_photo(cls, value: str) -> str:
        cleaned = value.strip()
        if not cleaned.startswith("/uploads/founding_team/") or ".." in cleaned.split("/"):
            raise ValueError("Upload a founder or co-founder photo before saving")
        return cleaned


class TeamExperienceCard(BaseModel):
    experience_type: Literal["Intern", "Recent Graduate", "Experienced"]
    role_title: str = Field(..., min_length=2, max_length=255)
    number_of_people: int = Field(..., ge=1, le=10000)
    details: str = Field(..., min_length=5, max_length=4000)
    key_roles: str = Field(..., min_length=2, max_length=3000)

    @field_validator("role_title", "details", "key_roles")
    @classmethod
    def trim_required_text(cls, value: str) -> str:
        cleaned = value.strip()
        if not cleaned:
            raise ValueError("This field is required")
        return cleaned


class TeamOpening(BaseModel):
    opening_type: Literal["Intern", "Experienced"]
    role_title: str = Field(..., min_length=2, max_length=255)
    number_of_openings: int = Field(..., ge=1, le=10000)
    qualification: str = Field(..., min_length=2, max_length=2000)
    experience_required: str = Field(..., min_length=2, max_length=1000)
    role_details: str = Field(..., min_length=5, max_length=4000)
    responsibilities: str = Field(..., min_length=5, max_length=4000)

    @field_validator(
        "role_title",
        "qualification",
        "experience_required",
        "role_details",
        "responsibilities"
    )
    @classmethod
    def trim_required_text(cls, value: str) -> str:
        cleaned = value.strip()
        if not cleaned:
            raise ValueError("This field is required")
        return cleaned


class FoundingTeamUpdate(BaseModel):
    founder_details: TeamMemberDetails
    co_founders: list[TeamMemberDetails] = Field(..., min_length=1, max_length=20)
    intern_total_count: int = Field(..., ge=0, le=100000)
    male_count: int = Field(..., ge=0, le=100000)
    female_count: int = Field(..., ge=0, le=100000)
    experience_cards: list[TeamExperienceCard] = Field(..., min_length=1, max_length=30)
    openings: list[TeamOpening] = Field(..., min_length=1, max_length=30)


class FoundingTeamResponse(BaseModel):
    founder_details: TeamMemberDetails | None = None
    co_founders: list[TeamMemberDetails] = Field(default_factory=list)
    intern_total_count: int | None = None
    male_count: int | None = None
    female_count: int | None = None
    experience_cards: list[TeamExperienceCard] = Field(default_factory=list)
    openings: list[TeamOpening] = Field(default_factory=list)
    profile_completed: bool = False
