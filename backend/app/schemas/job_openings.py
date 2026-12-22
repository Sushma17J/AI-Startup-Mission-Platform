from pydantic import BaseModel, Field

from app.schemas.founding_team import TeamOpening


class JobOpeningsUpdate(BaseModel):
    openings: list[TeamOpening] = Field(..., min_length=1, max_length=100)


class JobOpeningsResponse(BaseModel):
    openings: list[TeamOpening] = Field(default_factory=list)
    profile_completed: bool = False
