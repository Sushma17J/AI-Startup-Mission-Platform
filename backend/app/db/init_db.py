import app.models  # Ensure all models are registered with Base.metadata

from app.db.base import Base
from app.db.session import engine


def initialize_database() -> None:
    Base.metadata.create_all(bind=engine)
    print("Database tables created successfully!")


if __name__ == "__main__":
    initialize_database()
