from datetime import datetime, timedelta, timezone

import jwt
from pwdlib import PasswordHash

from app.core.config import settings


_password_hasher = PasswordHash.recommended()


def hash_password(password: str) -> str:
    """Return an Argon2 password hash suitable for database storage."""
    return _password_hasher.hash(password)


def verify_password(plain_password: str, hashed_password: str) -> bool:
    """Check a submitted password against its stored hash."""
    return _password_hasher.verify(plain_password, hashed_password)


def create_access_token(subject: str) -> str:
    """Create a signed JWT for the authenticated user."""
    now = datetime.now(timezone.utc)
    expires_at = now + timedelta(
        minutes=settings.jwt_access_token_expire_minutes
    )

    payload = {
        "sub": subject,
        "iat": now,
        "exp": expires_at
    }

    return jwt.encode(
        payload,
        settings.jwt_secret_key.get_secret_value(),
        algorithm=settings.jwt_algorithm
    )
