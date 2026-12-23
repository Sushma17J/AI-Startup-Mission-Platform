import uuid
from datetime import date, datetime

from sqlalchemy import Boolean, Date, DateTime, ForeignKey, JSON, String, Text, Uuid, func
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.db.base import Base


class StartupApplication(Base):
    __tablename__ = "startup_applications"

    id: Mapped[uuid.UUID] = mapped_column(Uuid(as_uuid=True), primary_key=True, default=uuid.uuid4)
    user_id: Mapped[uuid.UUID] = mapped_column(
        Uuid(as_uuid=True), ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True
    )
    startup_profile_id: Mapped[uuid.UUID] = mapped_column(
        Uuid(as_uuid=True), ForeignKey("startup_profiles.id", ondelete="CASCADE"), nullable=False, index=True
    )
    opportunity_id: Mapped[uuid.UUID | None] = mapped_column(
        Uuid(as_uuid=True), ForeignKey("startup_opportunities.id", ondelete="SET NULL"), nullable=True, index=True
    )

    application_number: Mapped[str] = mapped_column(String(40), unique=True, index=True, nullable=False)
    incubator_name: Mapped[str] = mapped_column(String(255), nullable=False)
    programme_name: Mapped[str] = mapped_column(String(255), nullable=False)
    programme_type: Mapped[str] = mapped_column(String(100), nullable=False, default="Incubation")
    location: Mapped[str | None] = mapped_column(String(255), nullable=True)
    programme_url: Mapped[str | None] = mapped_column(String(1000), nullable=True)
    application_deadline: Mapped[date | None] = mapped_column(Date, nullable=True)

    status: Mapped[str] = mapped_column(String(40), nullable=False, default="Saved", index=True)
    status_history: Mapped[list[dict]] = mapped_column(JSON, nullable=False, default=list)
    source: Mapped[str] = mapped_column(String(30), nullable=False, default="manual")

    founder_notes: Mapped[str | None] = mapped_column(Text, nullable=True)
    next_action: Mapped[str | None] = mapped_column(String(500), nullable=True)
    reminder_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
    interview_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
    interview_mode: Mapped[str | None] = mapped_column(String(100), nullable=True)
    interview_notes: Mapped[str | None] = mapped_column(Text, nullable=True)
    feedback: Mapped[str | None] = mapped_column(Text, nullable=True)
    communications: Mapped[list[dict]] = mapped_column(JSON, nullable=False, default=list)

    documents_selected: Mapped[list[str]] = mapped_column(JSON, nullable=False, default=list)
    profile_snapshot: Mapped[dict | None] = mapped_column(JSON, nullable=True)
    company_logo_document_id: Mapped[str | None] = mapped_column(String(64), nullable=True)
    consent_to_share: Mapped[bool] = mapped_column(Boolean, nullable=False, default=False)

    applied_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
    withdrawn_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now(), nullable=False
    )
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now(), onupdate=func.now(), nullable=False
    )

    user = relationship("User", back_populates="applications")
    startup_profile = relationship("StartupProfile")
