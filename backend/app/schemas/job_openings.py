from datetime import date
from decimal import Decimal
from typing import Literal

from pydantic import BaseModel, Field, model_validator

from app.schemas.founding_team import TeamOpening


class JobOpeningUpdate(TeamOpening):
    experience_level: Literal["Junior", "Intermediate", "Expert"]
    employment_type: Literal["Full-time", "Part-time", "Internship", "Contract"]
    required_skills: str = Field(..., min_length=2, max_length=3000)
    salary_min: Decimal = Field(..., ge=0, le=999999999999)
    salary_max: Decimal = Field(..., ge=0, le=999999999999)
    salary_period: Literal["Monthly", "Annually"]
    work_mode: Literal["On-site", "Hybrid", "Remote"]
    location: str = Field(..., min_length=2, max_length=255)
    application_deadline: date

    @model_validator(mode="after")
    def validate_salary_range(self):
        if self.salary_max < self.salary_min:
            raise ValueError("Maximum salary must be greater than or equal to minimum salary")
        return self


class JobOpeningsUpdate(BaseModel):
    openings: list[JobOpeningUpdate] = Field(..., min_length=1, max_length=100)


class JobOpeningsResponse(BaseModel):
    openings: list[TeamOpening] = Field(default_factory=list)
    profile_completed: bool = False
