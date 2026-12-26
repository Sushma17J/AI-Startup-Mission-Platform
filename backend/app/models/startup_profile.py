import uuid
from datetime import datetime

from sqlalchemy import (
    DateTime,
    ForeignKey,
    Integer,
    JSON,
    String,
    Text,
    Uuid,
    func
)
from sqlalchemy.dialects.postgresql import JSONB
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.db.base import Base


class StartupProfile(Base):
    __tablename__ = "startup_profiles"

    id: Mapped[uuid.UUID] = mapped_column(
        Uuid(as_uuid=True),
        primary_key=True,
        default=uuid.uuid4
    )

    user_id: Mapped[uuid.UUID] = mapped_column(
        Uuid(as_uuid=True),
        ForeignKey("users.id", ondelete="CASCADE"),
        unique=True,
        nullable=False
    )

    # Public directory visibility is opt-in; private profiles stay hidden by default.
    is_public: Mapped[bool] = mapped_column(default=False, nullable=False)

    # Basic startup identity
    startup_name: Mapped[str] = mapped_column(String(255), nullable=False)
    founder_name: Mapped[str] = mapped_column(String(255), nullable=False)
    company_logo: Mapped[str | None] = mapped_column(Text, nullable=True)
    country: Mapped[str | None] = mapped_column(String(120), nullable=True)
    state: Mapped[str | None] = mapped_column(String(120), nullable=True)
    district: Mapped[str | None] = mapped_column(String(120), nullable=True)
    year_of_registration: Mapped[int | None] = mapped_column(
        Integer,
        nullable=True,
        default=None
    )
    about_company: Mapped[str | None] = mapped_column(Text, nullable=True)
    industry_sector: Mapped[str | None] = mapped_column(String(150), nullable=True)
    business_model: Mapped[str | None] = mapped_column(String(120), nullable=True)
    vision: Mapped[str | None] = mapped_column(Text, nullable=True)
    mission: Mapped[str | None] = mapped_column(Text, nullable=True)
    company_goals: Mapped[str | None] = mapped_column(Text, nullable=True)
    sdg_goals: Mapped[list[int]] = mapped_column(JSON, nullable=False, default=list)
    company_website: Mapped[str | None] = mapped_column(String(500), nullable=True)
    linkedin_url: Mapped[str | None] = mapped_column(String(500), nullable=True)
    social_media_link: Mapped[str | None] = mapped_column(String(500), nullable=True)
    social_links: Mapped[dict] = mapped_column(JSONB, nullable=False, default=dict)

    # Company contact details
    contact_person_name: Mapped[str | None] = mapped_column(String(255), nullable=True)
    contact_email: Mapped[str | None] = mapped_column(String(255), nullable=True)
    contact_phone: Mapped[str | None] = mapped_column(String(30), nullable=True)

    # Problems addressed by the startup
    main_problem: Mapped[str | None] = mapped_column(Text, nullable=True)
    ideal_customer_profile: Mapped[str | None] = mapped_column(Text, nullable=True)
    secondary_problems: Mapped[list[str]] = mapped_column(
        JSON,
        nullable=False,
        default=list
    )

    # Solution details
    solution_addressed_problems: Mapped[list[str]] = mapped_column(
        JSON,
        nullable=False,
        default=list
    )
    solution_brief: Mapped[str | None] = mapped_column(Text, nullable=True)
    impact_of_solution: Mapped[str | None] = mapped_column(Text, nullable=True)
    solution_type: Mapped[str | None] = mapped_column(String(30), nullable=True)
    services: Mapped[list[dict]] = mapped_column(JSONB, nullable=False, default=list)
    products: Mapped[list[dict]] = mapped_column(JSONB, nullable=False, default=list)

    # Legacy technology and product details retained for existing profile compatibility
    technology_stack: Mapped[str | None] = mapped_column(Text, nullable=True)
    apis_integrations: Mapped[str | None] = mapped_column(Text, nullable=True)
    product_domain: Mapped[str | None] = mapped_column(String(255), nullable=True)
    interface_details: Mapped[str | None] = mapped_column(Text, nullable=True)

    # Founding team profiles and team information
    founder_details: Mapped[dict | None] = mapped_column(JSON, nullable=True)
    co_founders: Mapped[list[dict]] = mapped_column(JSON, nullable=False, default=list)
    intern_total_count: Mapped[int | None] = mapped_column(Integer, nullable=True)
    male_count: Mapped[int | None] = mapped_column(Integer, nullable=True)
    female_count: Mapped[int | None] = mapped_column(Integer, nullable=True)
    other_count: Mapped[int | None] = mapped_column(Integer, nullable=True)
    team_members: Mapped[list[dict]] = mapped_column(JSON, nullable=False, default=list)
    experience_cards: Mapped[list[dict]] = mapped_column(JSON, nullable=False, default=list)
    team_openings: Mapped[list[dict]] = mapped_column(JSON, nullable=False, default=list)

    # Complete startup pitch details, including protected document metadata
    startup_pitch: Mapped[dict | None] = mapped_column(JSON, nullable=True)

    # Optional references and customer validation
    customer_feedback: Mapped[str | None] = mapped_column(Text, nullable=True)
    demo_video_link: Mapped[str | None] = mapped_column(String(500), nullable=True)
    supporting_links: Mapped[str | None] = mapped_column(Text, nullable=True)

    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        server_default=func.now(),
        nullable=False
    )

    user = relationship(
        "User",
        back_populates="startup_profile"
    )
