-- Add the optional Ideal Customer Profile field to startup profiles.
-- Run this once against the PostgreSQL database used by the backend.

ALTER TABLE startup_profiles
ADD COLUMN IF NOT EXISTS ideal_customer_profile TEXT;
