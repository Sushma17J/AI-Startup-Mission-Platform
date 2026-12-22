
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

    @model_validator(mode="after")
    def validate_database_password(self):
        if not self.db_password.get_secret_value():
            raise ValueError(
                "DB_PASSWORD is missing from the .env file"
            )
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
