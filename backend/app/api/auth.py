from uuid import UUID

import jwt
from fastapi import APIRouter, Depends, HTTPException, status
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from sqlalchemy import select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.core.config import settings
from app.core.security import create_access_token, hash_password, verify_password
from app.db.session import get_db
from app.models.startup_profile import StartupProfile
from app.models.users import User
from app.schemas.auth import (
    LoginRequest,
    PartnerRegisterRequest,
    StartupRegisterRequest,
    TokenResponse,
    UserResponse
)


router = APIRouter()
_bearer_scheme = HTTPBearer(auto_error=False)


def serialize_user(user: User) -> UserResponse:
    profile = user.startup_profile
    return UserResponse(
        id=user.id,
        email=user.email,
        role=user.role,
        founder_name=profile.founder_name if profile else None,
        startup_name=profile.startup_name if profile else None,
        organisation_name=user.organisation_name,
        organisation_website=user.organisation_website,
        organisation_location=user.organisation_location,
        created_at=user.created_at
    )


def get_current_user(
    credentials: HTTPAuthorizationCredentials | None = Depends(_bearer_scheme),
    db: Session = Depends(get_db)
) -> User:
    unauthorized = HTTPException(
        status_code=status.HTTP_401_UNAUTHORIZED,
        detail="Authentication is required or the access token is invalid",
        headers={"WWW-Authenticate": "Bearer"}
    )

    if credentials is None:
        raise unauthorized

    try:
        payload = jwt.decode(
            credentials.credentials,
            settings.jwt_secret_key.get_secret_value(),
            algorithms=[settings.jwt_algorithm]
        )
        subject = payload.get("sub")
        if not isinstance(subject, str):
            raise unauthorized
        user_id = UUID(subject)
    except (jwt.InvalidTokenError, ValueError):
        raise unauthorized

    user = db.get(User, user_id)
    if user is None or not user.is_active:
        raise unauthorized

    return user


@router.post(
    "/register",
    response_model=UserResponse,
    status_code=status.HTTP_201_CREATED
)
def register_startup(
    payload: StartupRegisterRequest,
    db: Session = Depends(get_db)
):
    email = str(payload.email).strip().lower()

    existing_user = db.scalar(
        select(User).where(User.email == email)
    )
    if existing_user:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="An account with this email already exists"
        )

    user = User(
        email=email,
        hashed_password=hash_password(payload.password),
        role="startup"
    )
    profile = StartupProfile(
        startup_name=payload.startup_name,
        founder_name=payload.founder_name,
        user=user
    )

    try:
        db.add(user)
        db.add(profile)
        db.commit()
        db.refresh(user)
        db.refresh(profile)
    except IntegrityError:
        db.rollback()
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="An account with this email already exists"
        )

    return serialize_user(user)


@router.post(
    "/register-organisation",
    response_model=UserResponse,
    status_code=status.HTTP_201_CREATED
)
def register_organisation(
    payload: PartnerRegisterRequest,
    db: Session = Depends(get_db)
):
    email = str(payload.email).strip().lower()
    existing_user = db.scalar(select(User).where(User.email == email))
    if existing_user:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="An account with this email already exists"
        )

    user = User(
        email=email,
        hashed_password=hash_password(payload.password),
        role="incubator",
        organisation_name=payload.organisation_name,
        organisation_website=str(payload.organisation_website) if payload.organisation_website else None,
        organisation_location=payload.organisation_location,
    )
    try:
        db.add(user)
        db.commit()
        db.refresh(user)
    except IntegrityError:
        db.rollback()
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="An account with this email already exists"
        )
    return serialize_user(user)


@router.post("/login", response_model=TokenResponse)
def login(
    payload: LoginRequest,
    db: Session = Depends(get_db)
):
    email = str(payload.email).strip().lower()
    user = db.scalar(
        select(User).where(User.email == email)
    )

    if user is None or not verify_password(
        payload.password,
        user.hashed_password
    ):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Incorrect email or password",
            headers={"WWW-Authenticate": "Bearer"}
        )

    if not user.is_active:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="This account is currently inactive"
        )

    return TokenResponse(
        access_token=create_access_token(str(user.id)),
        user=serialize_user(user)
    )


@router.get("/me", response_model=UserResponse)
def read_current_user(
    current_user: User = Depends(get_current_user)
):
    return serialize_user(current_user)
