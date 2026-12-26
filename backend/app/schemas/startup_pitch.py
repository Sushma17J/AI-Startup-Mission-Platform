from datetime import date
from decimal import Decimal
from typing import Literal

from pydantic import BaseModel, Field, field_validator, model_validator


class MentorRecord(BaseModel):
    name: str = Field(..., min_length=2, max_length=255)
    designation: str = Field(..., min_length=2, max_length=255)
    association: str = Field(..., min_length=2, max_length=255)
    mentor_type: Literal["Product", "Service", "Both"]
    engagement_type: Literal["Direct", "Indirect"]
    mentorship_mode: Literal["Virtual", "In-person"]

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


class RevenueGrowthRecord(BaseModel):
    growth_model: Literal["Without External Funding", "With External Funding"]
    revenue_before: Decimal = Field(..., ge=0, le=999999999999999)
    revenue_after: Decimal = Field(..., ge=0, le=999999999999999)
    comparison_period: str = Field(..., min_length=3, max_length=255)
    growth_percentage: Decimal = Field(..., ge=-100, le=1000000)
    funding_received: Decimal | None = Field(default=None, gt=0, le=999999999999999)
    explanation: str = Field(..., min_length=5, max_length=4000)

    @model_validator(mode="after")
    def validate_funding_model(self):
        if self.growth_model == "With External Funding" and self.funding_received is None:
            raise ValueError("Funding received is required for funding-led growth.")
        if self.growth_model == "Without External Funding" and self.funding_received is not None:
            raise ValueError("Funding received must be empty for organic growth.")
        return self

    @field_validator("comparison_period", "explanation")
    @classmethod
    def trim_growth_text(cls, value: str) -> str:
        cleaned = value.strip()
        if not cleaned:
            raise ValueError("This field is required")
        return cleaned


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
    investor_type: str = Field(default="", max_length=100)
    invested_amount: Decimal = Field(..., gt=0, le=999999999999999)
    investment_month: int | None = Field(default=None, ge=1, le=12)
    investment_year: int = Field(..., ge=1950, le=2100)

    @field_validator("name")
    @classmethod
    def trim_name(cls, value: str) -> str:
        cleaned = value.strip()
        if not cleaned:
            raise ValueError("Investor name is required")
        return cleaned


class FundUtilisationRecord(BaseModel):
    category: str = Field(..., min_length=2, max_length=255)
    percentage: Decimal = Field(..., gt=0, le=100)
    details: str = Field(..., min_length=3, max_length=2000)

    @field_validator("category", "details")
    @classmethod
    def trim_text(cls, value: str) -> str:
        cleaned = value.strip()
        if not cleaned:
            raise ValueError("This field is required")
        return cleaned


class BusinessModelCanvas(BaseModel):
    key_partners: list[str] = Field(..., min_length=1, max_length=30)
    key_activities: list[str] = Field(..., min_length=1, max_length=30)
    key_resources: list[str] = Field(..., min_length=1, max_length=30)
    value_propositions: list[str] = Field(..., min_length=1, max_length=30)
    customer_relationships: list[str] = Field(..., min_length=1, max_length=30)
    channels: list[str] = Field(..., min_length=1, max_length=30)
    customer_segments: list[str] = Field(..., min_length=1, max_length=30)
    cost_structure: list[str] = Field(..., min_length=1, max_length=30)
    revenue_streams: list[str] = Field(..., min_length=1, max_length=30)

    @field_validator(
        "key_partners", "key_activities", "key_resources", "value_propositions",
        "customer_relationships", "channels", "customer_segments",
        "cost_structure", "revenue_streams"
    )
    @classmethod
    def clean_canvas_entries(cls, values: list[str]) -> list[str]:
        cleaned = [value.strip() for value in values if value and value.strip()]
        if not cleaned:
            raise ValueError("Add at least one entry to every Business Model Canvas block")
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
    current_investor_equity_ratio: Decimal | None = Field(default=None, ge=0, le=100)
    current_investor_fund_ask: str = Field(default="", max_length=4000)
    current_investor_valuation: Decimal | None = Field(default=None, ge=0, le=999999999999999)
    current_investor_equity_ready_to_dilute: Decimal | None = Field(default=None, ge=0, le=100)
    revenue_growth_not_applicable: bool = False
    revenue_growth: list[RevenueGrowthRecord] = Field(default_factory=list, max_length=30)

    # Investor presentation materials: these links are shared with signed-in users.
    company_pitch_video_url: str = Field(default="", max_length=1000)
    elevator_pitch_video_url: str = Field(default="", max_length=1000)
    quick_pitch_video_url: str = Field(default="", max_length=1000)
    team_profile_video_url: str = Field(default="", max_length=1000)
    product_name: str = Field(default="", max_length=255)
    product_description: str = Field(default="", max_length=4000)
    product_demo_url: str = Field(default="", max_length=1000)
    product_demo_video_url: str = Field(default="", max_length=1000)
    fundraising_video_url: str = Field(default="", max_length=1000)

    # Funding ask and utilisation.
    funding_not_applicable: bool = False
    funding_stage: str = Field(default="", max_length=100)
    funding_amount: Decimal | None = Field(default=None, ge=1, le=999999999999999)
    company_valuation: Decimal | None = Field(default=None, ge=1, le=999999999999999)
    equity_offered_percent: Decimal | None = Field(default=None, ge=0, le=100)
    funding_timeline: str = Field(default="", max_length=255)
    investment_types: list[Literal["Equity", "Debt", "Convertible", "Grant", "Other"]] = Field(default_factory=list)
    investor_types: list[Literal[
        "Angel Investor", "Venture Capital", "Corporate / Strategic",
        "Impact Investor", "Family Office", "Government Scheme",
        "Incubator / Accelerator", "Bank / NBFC"
    ]] = Field(default_factory=list)
    fund_utilisation: list[FundUtilisationRecord] = Field(default_factory=list, max_length=30)

    # Standard nine-block Business Model Canvas.
    business_model_canvas: BusinessModelCanvas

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

    @field_validator(
        "company_pitch_video_url", "elevator_pitch_video_url", "quick_pitch_video_url",
        "team_profile_video_url", "product_demo_url", "product_demo_video_url",
        "fundraising_video_url"
    )
    @classmethod
    def validate_optional_urls(cls, value: str) -> str:
        cleaned = value.strip()
        if cleaned and not cleaned.startswith(("https://", "http://")):
            raise ValueError("Enter a complete URL beginning with https:// or http://")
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

        if self.revenue_growth_not_applicable and self.revenue_growth:
            raise ValueError("Clear revenue growth entries when marking revenue growth not available")
        if not self.revenue_growth_not_applicable and not self.revenue_growth:
            raise ValueError("Add a revenue growth record or mark revenue growth details not available yet")

        if self.investors_not_applicable and self.investors:
            raise ValueError("Clear investors when marking investors not applicable")
        if not self.investors_not_applicable and not self.investors:
            raise ValueError("Add an investor or select Not applicable yet")
        if not self.investors_not_applicable:
            today = date.today()
            for investor in self.investors:
                if not investor.investor_type.strip() or investor.investment_month is None:
                    raise ValueError("Each current investor must include an investor type and investment month.")
                if investor.investment_year > today.year or (
                    investor.investment_year == today.year and investor.investment_month > today.month
                ):
                    raise ValueError("Future investment dates are not allowed.")

        if self.funding_not_applicable:
            if any([self.funding_stage, self.funding_amount, self.company_valuation, self.equity_offered_percent, self.funding_timeline, self.investment_types, self.investor_types, self.fund_utilisation]):
                raise ValueError("Clear funding details when marking fundraising not applicable")
        else:
            if not all([
                self.funding_stage, self.funding_amount, self.company_valuation,
                self.equity_offered_percent is not None, self.funding_timeline,
                self.investment_types, self.investor_types, self.fund_utilisation
            ]):
                raise ValueError("Complete the funding ask or select Not raising funds currently")
            total_percentage = sum((item.percentage for item in self.fund_utilisation), Decimal("0"))
            if total_percentage != Decimal("100"):
                raise ValueError("Fund utilisation percentages must add up to exactly 100%")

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
    current_investor_equity_ratio: Decimal | None = None
    current_investor_fund_ask: str = ""
    current_investor_valuation: Decimal | None = None
    current_investor_equity_ready_to_dilute: Decimal | None = None
    revenue_growth_not_applicable: bool = False
    revenue_growth: list[RevenueGrowthRecord] = Field(default_factory=list)
    company_pitch_video_url: str = ""
    elevator_pitch_video_url: str = ""
    quick_pitch_video_url: str = ""
    team_profile_video_url: str = ""
    product_name: str = ""
    product_description: str = ""
    product_demo_url: str = ""
    product_demo_video_url: str = ""
    fundraising_video_url: str = ""
    funding_not_applicable: bool = False
    funding_stage: str = ""
    funding_amount: Decimal | None = None
    company_valuation: Decimal | None = None
    equity_offered_percent: Decimal | None = None
    funding_timeline: str = ""
    investment_types: list[str] = Field(default_factory=list)
    investor_types: list[str] = Field(default_factory=list)
    fund_utilisation: list[FundUtilisationRecord] = Field(default_factory=list)
    business_model_canvas: dict = Field(default_factory=lambda: {
        "key_partners": [], "key_activities": [], "key_resources": [],
        "value_propositions": [], "customer_relationships": [], "channels": [],
        "customer_segments": [], "cost_structure": [], "revenue_streams": []
    })
    documents_not_applicable: list[str] = Field(default_factory=list)
    documents: list[dict] = Field(default_factory=list)
    pitch_completed: bool = False
