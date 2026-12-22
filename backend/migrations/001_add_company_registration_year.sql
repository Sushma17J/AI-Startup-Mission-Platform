-- Add the registration year to existing startup profile records.
-- Safe to run more than once in PostgreSQL.
ALTER TABLE public.startup_profiles
ADD COLUMN IF NOT EXISTS year_of_registration INTEGER;
