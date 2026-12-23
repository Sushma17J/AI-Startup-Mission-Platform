import app.models  # Ensure all models are registered with Base.metadata

from sqlalchemy import text

from app.db.base import Base
from app.db.session import engine


COMPANY_PROFILE_MIGRATIONS = [
    "ALTER TABLE users ADD COLUMN IF NOT EXISTS organisation_name VARCHAR(255)",
    "ALTER TABLE users ADD COLUMN IF NOT EXISTS organisation_website VARCHAR(500)",
    "ALTER TABLE users ADD COLUMN IF NOT EXISTS organisation_location VARCHAR(255)",
    "ALTER TABLE startup_applications ADD COLUMN IF NOT EXISTS opportunity_id UUID REFERENCES startup_opportunities(id) ON DELETE SET NULL",
    "CREATE INDEX IF NOT EXISTS ix_startup_applications_opportunity_id ON startup_applications (opportunity_id)",
    "ALTER TABLE startup_profiles ADD COLUMN IF NOT EXISTS year_of_registration INTEGER",
    "ALTER TABLE startup_profiles ADD COLUMN IF NOT EXISTS about_company TEXT",
    "ALTER TABLE startup_profiles ADD COLUMN IF NOT EXISTS industry_sector VARCHAR(150)",
    "ALTER TABLE startup_profiles ADD COLUMN IF NOT EXISTS business_model VARCHAR(120)",
    "ALTER TABLE startup_profiles ADD COLUMN IF NOT EXISTS vision TEXT",
    "ALTER TABLE startup_profiles ADD COLUMN IF NOT EXISTS mission TEXT",
    "ALTER TABLE startup_profiles ADD COLUMN IF NOT EXISTS company_goals TEXT",
    "ALTER TABLE startup_profiles ADD COLUMN IF NOT EXISTS sdg_goals JSON NOT NULL DEFAULT '[]'::json",
    "ALTER TABLE startup_profiles ADD COLUMN IF NOT EXISTS company_website VARCHAR(500)",
    "ALTER TABLE startup_profiles ADD COLUMN IF NOT EXISTS linkedin_url VARCHAR(500)",
    "ALTER TABLE startup_profiles ADD COLUMN IF NOT EXISTS social_media_link VARCHAR(500)",
    "ALTER TABLE startup_profiles ADD COLUMN IF NOT EXISTS contact_person_name VARCHAR(255)",
    "ALTER TABLE startup_profiles ADD COLUMN IF NOT EXISTS contact_email VARCHAR(255)",
    "ALTER TABLE startup_profiles ADD COLUMN IF NOT EXISTS contact_phone VARCHAR(30)",
    "ALTER TABLE startup_profiles ADD COLUMN IF NOT EXISTS main_problem TEXT",
    "ALTER TABLE startup_profiles ADD COLUMN IF NOT EXISTS secondary_problems JSON NOT NULL DEFAULT '[]'::json",
    "ALTER TABLE startup_profiles ADD COLUMN IF NOT EXISTS solution_addressed_problems JSON NOT NULL DEFAULT '[]'::json",
    "ALTER TABLE startup_profiles ADD COLUMN IF NOT EXISTS solution_brief TEXT",
    "ALTER TABLE startup_profiles ADD COLUMN IF NOT EXISTS impact_of_solution TEXT",
    "ALTER TABLE startup_profiles ADD COLUMN IF NOT EXISTS technology_stack TEXT",
    "ALTER TABLE startup_profiles ADD COLUMN IF NOT EXISTS apis_integrations TEXT",
    "ALTER TABLE startup_profiles ADD COLUMN IF NOT EXISTS product_domain VARCHAR(255)",
    "ALTER TABLE startup_profiles ADD COLUMN IF NOT EXISTS interface_details TEXT",
    "ALTER TABLE startup_profiles ADD COLUMN IF NOT EXISTS customer_feedback TEXT",
    "ALTER TABLE startup_profiles ADD COLUMN IF NOT EXISTS demo_video_link VARCHAR(500)",
    "ALTER TABLE startup_profiles ADD COLUMN IF NOT EXISTS supporting_links TEXT",
    "ALTER TABLE startup_profiles ADD COLUMN IF NOT EXISTS founder_details JSON",
    "ALTER TABLE startup_profiles ADD COLUMN IF NOT EXISTS co_founders JSON NOT NULL DEFAULT '[]'::json",
    "ALTER TABLE startup_profiles ADD COLUMN IF NOT EXISTS intern_total_count INTEGER",
    "ALTER TABLE startup_profiles ADD COLUMN IF NOT EXISTS male_count INTEGER",
    "ALTER TABLE startup_profiles ADD COLUMN IF NOT EXISTS female_count INTEGER",
    "ALTER TABLE startup_profiles ADD COLUMN IF NOT EXISTS other_count INTEGER",
    "ALTER TABLE startup_profiles ADD COLUMN IF NOT EXISTS team_members JSON NOT NULL DEFAULT '[]'::json",
    "ALTER TABLE startup_profiles ADD COLUMN IF NOT EXISTS experience_cards JSON NOT NULL DEFAULT '[]'::json",
    "ALTER TABLE startup_profiles ADD COLUMN IF NOT EXISTS team_openings JSON NOT NULL DEFAULT '[]'::json",
    "ALTER TABLE startup_profiles ADD COLUMN IF NOT EXISTS solution_type VARCHAR(30)",
    "ALTER TABLE startup_profiles ADD COLUMN IF NOT EXISTS startup_pitch JSON"
]


def initialize_database() -> None:
    Base.metadata.create_all(bind=engine)

    # create_all does not add columns to an existing table, so apply
    # additive migrations for databases created by earlier project versions.
    with engine.begin() as connection:
        for statement in COMPANY_PROFILE_MIGRATIONS:
            connection.execute(text(statement))

    print("Database tables and company profile columns are ready!")


if __name__ == "__main__":
    initialize_database()
