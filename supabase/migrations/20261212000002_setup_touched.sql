-- Tracks which setup steps the admin has saved at least once (drives setup banner chips)
ALTER TABLE public.club_settings
  ADD COLUMN IF NOT EXISTS setup_touched text[] NOT NULL DEFAULT '{}';
