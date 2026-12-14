-- Skill levels in competitions, groundwork.
-- Whether a competition uses levels is stored in its JSON config (useLevels), so no column is needed there.
-- Each submission freezes the member's level at the moment of entry, so later level changes
-- never rewrite results or standings. Null = no level set (or club has levels off).
ALTER TABLE submissions
  ADD COLUMN IF NOT EXISTS member_level text;

CREATE OR REPLACE FUNCTION set_submission_member_level()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF NEW.member_level IS NULL THEN
    SELECT cm.membership_class
      INTO NEW.member_level
      FROM club_memberships cm
      JOIN competitions c ON c.club_id = cm.club_id
     WHERE c.id = NEW.competition_id
       AND cm.user_id = NEW.member_id
     LIMIT 1;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS submissions_set_member_level ON submissions;
CREATE TRIGGER submissions_set_member_level
  BEFORE INSERT ON submissions
  FOR EACH ROW EXECUTE FUNCTION set_submission_member_level();
