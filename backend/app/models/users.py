import uuid
from datetime import datetime

from sqlalchemy import String, Boolean, DateTime, Uuid, func
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.db.base import Base


class User(Base):
    __tablename__ = "users"

    id: Mapped[uuid.UUID] = mapped_column(
        Uuid(as_uuid=True),
        primary_key=True,
        default=uuid.uuid4
    )

    email: Mapped[str] = mapped_column(
        String(255),
        unique=True,
        index=True,
        nullable=False
    )

    hashed_password: Mapped[str] = mapped_column(
        String(255),
        nullable=False
    )

    role: Mapped[str] = mapped_column(
        String(50),
        default="startup",
        nullable=False
    )

    is_active: Mapped[bool] = mapped_column(
        Boolean,
        default=True,
        nullable=False
    )

    is_verified: Mapped[bool] = mapped_column(
        Boolean,
        default=False,
        nullable=False
    )

    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        server_default=func.now(),
        nullable=False
    )

    organisation_name: Mapped[str | None] = mapped_column(String(255), nullable=True)
    organisation_website: Mapped[str | None] = mapped_column(String(500), nullable=True)
    organisation_location: Mapped[str | None] = mapped_column(String(255), nullable=True)

    startup_profile = relationship(
        "StartupProfile",
        back_populates="user",
        uselist=False,
        cascade="all, delete-orphan"
    )

    applications = relationship(
        "StartupApplication",
        back_populates="user",
        cascade="all, delete-orphan"
    )
