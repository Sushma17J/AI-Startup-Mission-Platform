from datetime import datetime
from decimal import Decimal
from typing import Literal

from pydantic import BaseModel, Field, field_validator, model_validator


class MentorRecord(BaseModel):
    name: str = Field(..., min_length=2, max_length=255)
    designation: str = Field(..., min_length=2, max_length=255)
    association: str = Field(..., min_length=2, max_length=255)

    @field_validator("name", "designation", "association")
    @classmethod
    def trim_text(cls, value: str) -> str:
        cleaned = value.strip()
        if not cleaned:
            raise ValueError("This field is required")
        return cleaned


class CompetitorRecord(BaseModel):
    name: str = Field(..., min_length=2, max_length=255)
    difference: str = Field(..., min_length=5, max_length=3000)

    @field_validator("name", "difference")
    @classmethod
    def trim_text(cls, value: str) -> str:
        cleaned = value.strip()
        if not cleaned:
            raise ValueError("This field is required")
        return cleaned


class AchievementRecord(BaseModel):
    category: Literal["Incubation", "Award", "Recognition", "Other"]
    name: str = Field(..., min_length=2, max_length=255)
    details: str = Field(..., min_length=5, max_length=3000)
    year: int = Field(..., ge=1950, le=2100)


class RevenueRecord(BaseModel):
    financial_year: str = Field(..., min_length=4, max_length=20)
    amount: Decimal = Field(..., ge=0, le=999999999999999)
    description: str = Field(..., min_length=2, max_length=1000)

    @field_validator("financial_year", "description")
    @classmethod
    def trim_text(cls, value: str) -> str:
        cleaned = value.strip()
        if not cleaned:
            raise ValueError("This field is required")
        return cleaned


class InvestorRecord(BaseModel):
    name: str = Field(..., min_length=2, max_length=255)
    invested_amount: Decimal = Field(..., gt=0, le=999999999999999)
    investment_year: int = Field(..., ge=1950, le=2100)

    @field_validator("name")
    @classmethod
    def trim_name(cls, value: str) -> str:
        cleaned = value.strip()
        if not cleaned:
            raise ValueError("Investor name is required")
        return cleaned


class StartupPitchUpdate(BaseModel):
    startup_brief: str = Field(..., min_length=20, max_length=5000)

    tam_market_size: str = Field(..., min_length=1, max_length=100)
    tam_brief: str = Field(..., min_length=5, max_length=2000)
    sam_market_size: str = Field(..., min_length=1, max_length=100)
    sam_brief: str = Field(..., min_length=5, max_length=2000)
    som_market_size: str = Field(..., min_length=1, max_length=100)
    som_brief: str = Field(..., min_length=5, max_length=2000)

    market_segment: str = Field(..., min_length=2, max_length=2000)
    ideal_customer_profile: str = Field(..., min_length=5, max_length=3000)
    customer_details: str = Field(..., min_length=5, max_length=3000)
    scaling_strategy: str = Field(..., min_length=5, max_length=4000)

    mentors_not_applicable: bool = False
    mentors: list[MentorRecord] = Field(default_factory=list, max_length=30)

    current_stage: Literal["Idea", "Proof of Concept (PoC)", "MVP", "Revenue Generating", "Product Launched"]
    gtm_strategy: str = Field(..., min_length=5, max_length=5000)

    solution_description: str = Field(..., min_length=10, max_length=5000)
    novelty: str = Field(..., min_length=5, max_length=4000)
    innovation_details: str = Field(..., min_length=5, max_length=4000)
    usp: str = Field(..., min_length=5, max_length=3000)
    key_benefits: str = Field(..., min_length=5, max_length=4000)

    no_direct_competitors: bool = False
    competitors: list[CompetitorRecord] = Field(default_factory=list, max_length=30)

    no_achievements_yet: bool = False
    achievements: list[AchievementRecord] = Field(default_factory=list, max_length=50)

    revenue_not_applicable: bool = False
    revenues: list[RevenueRecord] = Field(default_factory=list, max_length=50)

    investors_not_applicable: bool = False
    investors: list[InvestorRecord] = Field(default_factory=list, max_length=50)

    documents_not_applicable: list[str] = Field(default_factory=list, max_length=20)

    @field_validator(
        "startup_brief", "tam_market_size", "tam_brief",
        "sam_market_size", "sam_brief", "som_market_size", "som_brief",
        "market_segment", "ideal_customer_profile", "customer_details",
        "scaling_strategy", "gtm_strategy", "solution_description",
        "novelty", "innovation_details", "usp", "key_benefits"
    )
    @classmethod
    def trim_required_text(cls, value: str) -> str:
        cleaned = value.strip()
        if not cleaned:
            raise ValueError("This field is required")
        return cleaned

    @field_validator("documents_not_applicable")
    @classmethod
    def validate_document_types(cls, values: list[str]) -> list[str]:
        allowed = {
            "incubation_certificate", "dpiit_certificate",
            "startup_karnataka_certificate", "pan", "gst", "udyam",
            "company_logo", "aoa_moa", "cancelled_cheque",
            "founder_identity"
        }
        if any(value not in allowed for value in values):
            raise ValueError("Invalid document type")
        return list(dict.fromkeys(values))

    @model_validator(mode="after")
    def validate_repeatable_sections(self):
        if self.mentors_not_applicable and self.mentors:
            raise ValueError("Clear mentor entries when marking this section not applicable")
        if not self.mentors_not_applicable and not self.mentors:
            raise ValueError("Add at least one mentor or select Not applicable yet")

        if self.no_direct_competitors and self.competitors:
            raise ValueError("Clear competitor entries when selecting no direct competitors")
        if not self.no_direct_competitors and not self.competitors:
            raise ValueError("Add a competitor or select No direct competitors")

        if self.no_achievements_yet and self.achievements:
            raise ValueError("Clear achievements when selecting No achievements yet")
        if not self.no_achievements_yet and not self.achievements:
            raise ValueError("Add an achievement or select No achievements yet")

        if self.revenue_not_applicable and self.revenues:
            raise ValueError("Clear revenue entries when marking revenue not applicable")
        if not self.revenue_not_applicable and not self.revenues:
            raise ValueError("Add year-wise revenue or select Not applicable yet")

        if self.investors_not_applicable and self.investors:
            raise ValueError("Clear investors when marking investors not applicable")
        if not self.investors_not_applicable and not self.investors:
            raise ValueError("Add an investor or select Not applicable yet")

        if len(self.documents_not_applicable) != len(set(self.documents_not_applicable)):
            raise ValueError("Document selections must be unique")
        return self


class StartupPitchResponse(BaseModel):
    startup_brief: str = ""
    tam_market_size: str = ""
    tam_brief: str = ""
    sam_market_size: str = ""
    sam_brief: str = ""
    som_market_size: str = ""
    som_brief: str = ""
    market_segment: str = ""
    ideal_customer_profile: str = ""
    customer_details: str = ""
    scaling_strategy: str = ""
    mentors_not_applicable: bool = False
    mentors: list[MentorRecord] = Field(default_factory=list)
    current_stage: str = ""
    gtm_strategy: str = ""
    solution_description: str = ""
    novelty: str = ""
    innovation_details: str = ""
    usp: str = ""
    key_benefits: str = ""
    no_direct_competitors: bool = False
    competitors: list[CompetitorRecord] = Field(default_factory=list)
    no_achievements_yet: bool = False
    achievements: list[AchievementRecord] = Field(default_factory=list)
    revenue_not_applicable: bool = False
    revenues: list[RevenueRecord] = Field(default_factory=list)
    investors_not_applicable: bool = False
    investors: list[InvestorRecord] = Field(default_factory=list)
    documents_not_applicable: list[str] = Field(default_factory=list)
    documents: list[dict] = Field(default_factory=list)
    pitch_completed: bool = False
