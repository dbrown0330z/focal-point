-- New clubs should enroll members by email confirmation, not admin approval.
-- The column default in the live database was still 'admin_approval'.
ALTER TABLE public.club_settings
  ALTER COLUMN approval_mode SET DEFAULT 'email_verification';
