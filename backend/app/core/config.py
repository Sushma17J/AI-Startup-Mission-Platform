from pydantic import SecretStr, model_validator
from pydantic_settings import BaseSettings, SettingsConfigDict
from sqlalchemy.engine import URL


class Settings(BaseSettings):
    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        case_sensitive=False,
        extra="ignore"
    )

    db_user: str = "postgres"
    db_password: SecretStr = SecretStr("")
    db_host: str = "localhost"
    db_port: int = 5432
    db_name: str = "startup_mission_db"

    jwt_secret_key: SecretStr = SecretStr("")
    jwt_algorithm: str = "HS256"
    jwt_access_token_expire_minutes: int = 30

    @model_validator(mode="after")
    def validate_required_secrets(self):
        if not self.db_password.get_secret_value():
            raise ValueError("DB_PASSWORD is missing from the .env file")

        if not self.jwt_secret_key.get_secret_value():
            raise ValueError("JWT_SECRET_KEY is missing from the .env file")

        if self.jwt_access_token_expire_minutes < 1:
            raise ValueError("JWT_ACCESS_TOKEN_EXPIRE_MINUTES must be at least 1")

        return self

    @property
    def database_url(self):
        return URL.create(
            drivername="postgresql+psycopg",
            username=self.db_user,
            password=self.db_password.get_secret_value(),
            host=self.db_host,
            port=self.db_port,
            database=self.db_name
        )


settings = Settings()
