import re
from datetime import date
from decimal import Decimal
from typing import Literal

from pydantic import BaseModel, EmailStr, Field, HttpUrl, field_validator, model_validator


GenderChoice = Literal["Male", "Female", "Other / Prefer not to say"]


class TeamMemberDetails(BaseModel):
    name: str = Field(..., min_length=2, max_length=255)
    one_liner: str = Field(default="", max_length=180)
    gender: GenderChoice
    state: str = Field(..., min_length=2, max_length=120)
    district: str = Field(..., min_length=2, max_length=120)
    category: str = Field(default="", max_length=120)
    shareholding_percentage: float | None = Field(default=None, ge=0, le=100)
    years_of_experience: int = Field(default=0, ge=0, le=80)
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

    @field_validator("one_liner")
    @classmethod
    def trim_one_liner(cls, value: str) -> str:
        return value.strip()

    @field_validator(
        "name", "state", "district", "education", "certifications", "experience",
        "company_work", "key_roles"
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
        secure_path = re.fullmatch(
            r"/api/founding-team/photo/[a-f0-9]{32}\.(jpg|png|webp)", cleaned
        )
        legacy_path = re.fullmatch(
            r"/uploads/founding_team/[0-9a-f-]{36}/[a-f0-9]{32}\.(jpg|png|webp)", cleaned
        )
        if not (secure_path or legacy_path):
            raise ValueError("Upload a founder or co-founder photo before saving")
        return cleaned


class TeamMemberResponse(TeamMemberDetails):
    # Older saved profiles may not yet have these newly introduced fields.
    gender: GenderChoice | None = None
    state: str = ""
    district: str = ""
    category: str = ""
    shareholding_percentage: float | None = None


class AdditionalTeamMember(BaseModel):
    """Backward-compatible response model for saved team-member profiles."""
    name: str = Field(..., min_length=2, max_length=255)
    one_liner: str = Field(default="", max_length=180)
    gender: GenderChoice | None = None
    state: str = ""
    district: str = ""
    category: str = ""
    shareholding_percentage: float | None = None
    years_of_experience: int = Field(default=0, ge=0, le=80)
    email: EmailStr | None = None
    phone: str = Field(default="", max_length=30)
    linkedin_url: HttpUrl | None = None
    website_url: HttpUrl | None = None
    education: str = Field(default="", max_length=2000)
    certifications: str = Field(default="", max_length=3000)
    experience: str = Field(default="", max_length=4000)
    company_work: str = Field(default="", max_length=4000)
    key_roles: str = Field(default="", max_length=3000)
    photo_url: str = Field(default="", max_length=500)


class AdditionalTeamMemberUpdate(TeamMemberDetails):
    """Validated full profile required when saving an additional team member."""


class TeamExperienceCard(BaseModel):
    experience_type: Literal["Intern", "Recent Graduate", "Experienced"]
    role_title: str = Field(..., min_length=2, max_length=255)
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

    # Additional fields for searchable career opportunities.
    experience_level: Literal["Junior", "Intermediate", "Expert"] | None = None
    employment_type: Literal["Full-time", "Part-time", "Internship", "Contract"] | None = None
    required_skills: str = Field(default="", max_length=3000)
    salary_min: Decimal | None = Field(default=None, ge=0, le=999999999999)
    salary_max: Decimal | None = Field(default=None, ge=0, le=999999999999)
    salary_period: Literal["Monthly", "Annually"] | None = None
    work_mode: Literal["On-site", "Hybrid", "Remote"] | None = None
    location: str = Field(default="", max_length=255)
    application_deadline: date | None = None
    status: Literal["Open", "Filled", "Closed"] = "Open"
    status_history: list[dict] = Field(default_factory=list, max_length=100)

    @field_validator(
        "role_title", "qualification", "experience_required",
        "role_details", "responsibilities"
    )
    @classmethod
    def trim_required_text(cls, value: str) -> str:
        cleaned = value.strip()
        if not cleaned:
            raise ValueError("This field is required")
        return cleaned

    @model_validator(mode="after")
    def validate_salary_range(self):
        if self.salary_min is not None and self.salary_max is not None and self.salary_max < self.salary_min:
            raise ValueError("Maximum salary must be greater than or equal to minimum salary")
        return self


class FoundingTeamUpdate(BaseModel):
    founder_details: TeamMemberDetails
    co_founders: list[TeamMemberDetails] = Field(..., min_length=1, max_length=20)
    team_members: list[AdditionalTeamMemberUpdate] = Field(default_factory=list, max_length=500)
    intern_total_count: int = Field(..., ge=0, le=100000)
    experience_cards: list[TeamExperienceCard] = Field(default_factory=list, max_length=30)


class FoundingTeamResponse(BaseModel):
    founder_details: TeamMemberResponse | None = None
    co_founders: list[TeamMemberResponse] = Field(default_factory=list)
    team_members: list[AdditionalTeamMember] = Field(default_factory=list)
    intern_total_count: int | None = None
    male_count: int = 0
    female_count: int = 0
    other_count: int = 0
    total_team_members: int = 0
    experience_cards: list[TeamExperienceCard] = Field(default_factory=list)
    openings: list[TeamOpening] = Field(default_factory=list)
    profile_completed: bool = False
