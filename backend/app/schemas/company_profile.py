from datetime import datetime
from math import isfinite
from typing import Literal

from pydantic import BaseModel, EmailStr, Field, HttpUrl, field_validator, model_validator


class ServiceDetails(BaseModel):
    name: str = Field(..., min_length=2, max_length=255)
    description: str = Field(..., min_length=5, max_length=3000)
    pricing_type: Literal["Free", "Fixed Price", "Hourly Rate", "Subscription", "Custom Pricing"]
    price_amount: str | None = Field(default=None, max_length=40)
    currency: str = Field(default="INR", min_length=3, max_length=3)
    pricing_details: str | None = Field(default=None, max_length=1000)

    @field_validator("name", "description")
    @classmethod
    def trim_service_text(cls, value: str) -> str:
        cleaned = value.strip()
        if not cleaned:
            raise ValueError("This service field is required")
        return cleaned

    @field_validator("currency")
    @classmethod
    def normalize_currency(cls, value: str) -> str:
        return value.strip().upper()

    @model_validator(mode="after")
    def validate_pricing(self):
        if self.pricing_type in {"Fixed Price", "Hourly Rate", "Subscription"}:
            try:
                amount = float(self.price_amount)
                if not isfinite(amount) or amount <= 0:
                    raise ValueError("Enter a valid positive price amount")
            except (TypeError, ValueError) as error:
                raise ValueError("Enter a valid positive price amount") from error
        return self


class ProductDetails(BaseModel):
    name: str = Field(..., min_length=2, max_length=255)
    description: str = Field(..., min_length=5, max_length=3000)
    technology_stack: str = Field(..., min_length=2, max_length=5000)
    apis_integrations: str = Field(..., min_length=2, max_length=5000)
    product_domain: str = Field(..., min_length=2, max_length=255)
    interface_details: str = Field(..., min_length=5, max_length=5000)

    @field_validator("name", "description", "technology_stack", "apis_integrations", "product_domain", "interface_details")
    @classmethod
    def trim_product_text(cls, value: str) -> str:
        cleaned = value.strip()
        if not cleaned:
            raise ValueError("This product field is required")
        return cleaned

class CompanyProfileUpdate(BaseModel):
    startup_name: str = Field(..., min_length=2, max_length=255)
    year_of_registration: int = Field(..., ge=1800, le=2100)
    company_logo: str = Field(..., min_length=30, max_length=3000000)
    country: str = Field(..., min_length=2, max_length=120)
    state: str = Field(..., min_length=2, max_length=120)
    district: str = Field(..., min_length=2, max_length=120)
    about_company: str = Field(..., min_length=5, max_length=5000)
    industry_sector: str = Field(..., min_length=2, max_length=150)
    business_model: str = Field(..., min_length=2, max_length=120)
    vision: str = Field(..., min_length=5, max_length=3000)
    mission: str = Field(..., min_length=5, max_length=3000)
    company_goals: str = Field(..., min_length=5, max_length=5000)
    sdg_goals: list[int] = Field(default_factory=list, max_length=17)
    company_website: HttpUrl
    linkedin_url: HttpUrl
    instagram_link: HttpUrl | None = None
    twitter_link: HttpUrl | None = None
    facebook_link: HttpUrl | None = None
    youtube_link: HttpUrl | None = None
    social_media_link: HttpUrl | None = None

    contact_person_name: str = Field(..., min_length=2, max_length=255)
    contact_email: EmailStr
    contact_phone: str = Field(..., min_length=7, max_length=30)

    main_problem: str = Field(..., min_length=5, max_length=5000)
    ideal_customer_profile: str | None = Field(default=None, max_length=5000)
    secondary_problems: list[str] = Field(default_factory=list, max_length=10)

    solution_addressed_problems: list[str] = Field(..., min_length=1, max_length=11)
    solution_brief: str = Field(..., min_length=5, max_length=5000)
    impact_of_solution: str = Field(..., min_length=5, max_length=5000)
    solution_type: Literal["Service", "Product", "Both"]

    services: list[ServiceDetails] = Field(default_factory=list, max_length=20)
    products: list[ProductDetails] = Field(default_factory=list, max_length=20)
    technology_stack: str | None = Field(default=None, max_length=5000)
    apis_integrations: str | None = Field(default=None, max_length=5000)
    product_domain: str | None = Field(default=None, max_length=255)
    interface_details: str | None = Field(default=None, max_length=5000)

    customer_feedback: str | None = Field(default=None, max_length=5000)
    demo_video_link: HttpUrl | None = None
    supporting_links: str | None = Field(default=None, max_length=5000)

    @field_validator(
        "startup_name",
        "industry_sector",
        "business_model",
        "about_company",
        "vision",
        "mission",
        "company_goals",
        "contact_person_name",
        "main_problem",
        "solution_brief",
        "impact_of_solution"
    )
    @classmethod
    def trim_required_text(cls, value: str) -> str:
        cleaned = value.strip()
        if not cleaned:
            raise ValueError("This field is required")
        return cleaned

    @field_validator("year_of_registration")
    @classmethod
    def validate_registration_year(cls, value: int) -> int:
        if value > datetime.now().year:
            raise ValueError("Registration year cannot be in the future")
        return value

    @field_validator("sdg_goals")
    @classmethod
    def validate_sdg_goals(cls, values: list[int]) -> list[int]:
        if any(goal < 1 or goal > 17 for goal in values):
            raise ValueError("Choose only UN Sustainable Development Goals 1 to 17")
        if len(values) != len(set(values)):
            raise ValueError("Each UN Sustainable Development Goal can be selected only once")
        return sorted(values)

    @field_validator("contact_email", mode="before")
    @classmethod
    def normalize_contact_email(cls, value):
        return value.strip().lower() if isinstance(value, str) else value

    @field_validator("contact_phone")
    @classmethod
    def validate_contact_phone(cls, value: str) -> str:
        cleaned = value.strip()
        digits = sum(character.isdigit() for character in cleaned)
        allowed = all(character.isdigit() or character in "+ ()-" for character in cleaned)
        if not allowed or digits < 7:
            raise ValueError("Enter a valid phone number")
        return cleaned

    @field_validator("secondary_problems")
    @classmethod
    def clean_secondary_problems(cls, values: list[str]) -> list[str]:
        cleaned = [value.strip() for value in values]
        if any(len(value) < 5 for value in cleaned):
            raise ValueError("Each secondary problem must contain at least 5 characters")
        return cleaned

    @field_validator("solution_addressed_problems")
    @classmethod
    def clean_solution_problem_selections(cls, values: list[str]) -> list[str]:
        cleaned = [value.strip() for value in values]
        if any(not value for value in cleaned):
            raise ValueError("Selected problem descriptions cannot be empty")
        return cleaned

    @field_validator("instagram_link", "twitter_link", "facebook_link", "youtube_link", "social_media_link", "demo_video_link", mode="before")
    @classmethod
    def empty_optional_url_to_none(cls, value):
        if isinstance(value, str) and not value.strip():
            return None
        return value

    @field_validator("ideal_customer_profile", "customer_feedback", "supporting_links", mode="before")
    @classmethod
    def empty_optional_text_to_none(cls, value):
        if isinstance(value, str) and not value.strip():
            return None
        return value

    @model_validator(mode="after")
    def validate_solution_items(self):
        if self.solution_type in {"Service", "Both"} and not self.services:
            raise ValueError("Add at least one service")
        if self.solution_type in {"Product", "Both"} and not self.products:
            raise ValueError("Add at least one product")
        return self

    @model_validator(mode="after")
    def solution_must_reference_entered_problems(self):
        available = {
            self.main_problem.casefold(),
            *(problem.casefold() for problem in self.secondary_problems)
        }
        if any(problem.casefold() not in available for problem in self.solution_addressed_problems):
            raise ValueError("Choose only the main or secondary problems listed above")
        return self


class CompanyProfileResponse(BaseModel):
    is_public: bool = False
    startup_name: str
    founder_name: str
    year_of_registration: int | None = None
    company_logo: str | None = None
    country: str | None = None
    state: str | None = None
    district: str | None = None
    about_company: str | None = None
    industry_sector: str | None = None
    business_model: str | None = None
    vision: str | None = None
    mission: str | None = None
    company_goals: str | None = None
    sdg_goals: list[int] = Field(default_factory=list)
    company_website: str | None = None
    linkedin_url: str | None = None
    instagram_link: str | None = None
    twitter_link: str | None = None
    facebook_link: str | None = None
    youtube_link: str | None = None
    social_media_link: str | None = None
    contact_person_name: str | None = None
    contact_email: str | None = None
    contact_phone: str | None = None
    main_problem: str | None = None
    ideal_customer_profile: str | None = None
    secondary_problems: list[str] = Field(default_factory=list)
    solution_addressed_problems: list[str] = Field(default_factory=list)
    solution_brief: str | None = None
    impact_of_solution: str | None = None
    solution_type: str | None = None
    services: list[ServiceDetails] = Field(default_factory=list)
    products: list[ProductDetails] = Field(default_factory=list)
    technology_stack: str | None = None
    apis_integrations: str | None = None
    product_domain: str | None = None
    interface_details: str | None = None
    customer_feedback: str | None = None
    demo_video_link: str | None = None
    supporting_links: str | None = None
    profile_completed: bool = False


class CompanyProfileSectionUpdate(BaseModel):
    """Partial update payload used to save one Company Profile tab at a time."""
    startup_name: str | None = None
    year_of_registration: int | None = None
    company_logo: str | None = None
    country: str | None = None
    state: str | None = None
    district: str | None = None
    about_company: str | None = None
    industry_sector: str | None = None
    business_model: str | None = None
    vision: str | None = None
    mission: str | None = None
    company_goals: str | None = None
    sdg_goals: list[int] | None = None
    company_website: HttpUrl | None = None
    linkedin_url: HttpUrl | None = None
    instagram_link: HttpUrl | None = None
    twitter_link: HttpUrl | None = None
    facebook_link: HttpUrl | None = None
    youtube_link: HttpUrl | None = None
    contact_person_name: str | None = None
    contact_email: EmailStr | None = None
    contact_phone: str | None = None
    main_problem: str | None = None
    ideal_customer_profile: str | None = None
    secondary_problems: list[str] | None = None
    solution_addressed_problems: list[str] | None = None
    solution_brief: str | None = None
    impact_of_solution: str | None = None
    solution_type: Literal["Service", "Product", "Both"] | None = None
    services: list[ServiceDetails] | None = None
    products: list[ProductDetails] | None = None
    customer_feedback: str | None = None
    demo_video_link: HttpUrl | None = None
    supporting_links: str | None = None

    @field_validator("instagram_link", "twitter_link", "facebook_link", "youtube_link", "demo_video_link", mode="before")
    @classmethod
    def empty_optional_section_url_to_none(cls, value):
        if isinstance(value, str) and not value.strip():
            return None
        return value

    @field_validator("ideal_customer_profile", "customer_feedback", "supporting_links", mode="before")
    @classmethod
    def empty_optional_section_text_to_none(cls, value):
        if isinstance(value, str) and not value.strip():
            return None
        return value
