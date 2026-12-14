-- Skill levels: reference a member's level by id so renaming or deleting a level can't orphan members.
-- club_memberships becomes the source of truth for a member's level in a club. The text columns
-- (club_memberships.membership_class, profiles.membership_class) stay as display copies and are kept
-- in sync by the triggers below, so existing readers keep working.

ALTER TABLE club_memberships
  ADD COLUMN IF NOT EXISTS membership_class_id uuid REFERENCES member_classes(id) ON DELETE SET NULL;

-- ── Keep id and name consistent on club_memberships (id wins if both change) ──────────────────
CREATE OR REPLACE FUNCTION sync_membership_class()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
  IF TG_OP = 'INSERT' AND NEW.membership_class_id IS NOT NULL THEN
    NEW.membership_class := (SELECT name FROM member_classes WHERE id = NEW.membership_class_id);
  ELSIF TG_OP = 'UPDATE' AND NEW.membership_class_id IS DISTINCT FROM OLD.membership_class_id THEN
    NEW.membership_class := (SELECT name FROM member_classes WHERE id = NEW.membership_class_id);
  ELSIF TG_OP = 'INSERT' OR NEW.membership_class IS DISTINCT FROM OLD.membership_class THEN
    NEW.membership_class_id := (
      SELECT id FROM member_classes
       WHERE club_id = NEW.club_id AND name = NEW.membership_class
       LIMIT 1
    );
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS club_memberships_sync_class ON club_memberships;
CREATE TRIGGER club_memberships_sync_class
  BEFORE INSERT OR UPDATE ON club_memberships
  FOR EACH ROW EXECUTE FUNCTION sync_membership_class();

-- ── Renaming a level carries members, profile copies and entry snapshots with it ──────────────
CREATE OR REPLACE FUNCTION member_class_renamed()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF NEW.name IS NOT DISTINCT FROM OLD.name THEN RETURN NEW; END IF;

  UPDATE club_memberships SET membership_class = NEW.name WHERE membership_class_id = NEW.id;

  UPDATE profiles SET membership_class = NEW.name
   WHERE membership_class = OLD.name
     AND id IN (SELECT user_id FROM club_memberships WHERE club_id = NEW.club_id);

  UPDATE submissions SET member_level = NEW.name
   WHERE member_level = OLD.name
     AND competition_id IN (SELECT id FROM competitions WHERE club_id = NEW.club_id);

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS member_classes_renamed ON member_classes;
CREATE TRIGGER member_classes_renamed
  AFTER UPDATE OF name ON member_classes
  FOR EACH ROW EXECUTE FUNCTION member_class_renamed();

-- ── Deleting a level clears it from members (past entry snapshots keep the old name) ─────────
CREATE OR REPLACE FUNCTION member_class_deleted()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  UPDATE profiles SET membership_class = NULL
   WHERE membership_class = OLD.name
     AND id IN (SELECT user_id FROM club_memberships WHERE club_id = OLD.club_id);

  UPDATE club_memberships SET membership_class_id = NULL WHERE membership_class_id = OLD.id;
  RETURN OLD;
END;
$$;

DROP TRIGGER IF EXISTS member_classes_deleted ON member_classes;
CREATE TRIGGER member_classes_deleted
  BEFORE DELETE ON member_classes
  FOR EACH ROW EXECUTE FUNCTION member_class_deleted();

-- ── Backfill ──────────────────────────────────────────────────────────────────────────────────
-- The admin screen has so far saved levels on profiles only, so copy them across where the club
-- has a level of that name and the membership has none yet. Existing membership values are kept.
UPDATE club_memberships cm
   SET membership_class = p.membership_class
  FROM profiles p
 WHERE p.id = cm.user_id
   AND cm.membership_class IS NULL
   AND p.membership_class IS NOT NULL
   AND EXISTS (SELECT 1 FROM member_classes mc WHERE mc.club_id = cm.club_id AND mc.name = p.membership_class);

-- Link rows that already carry a name (including the existing copies) to their level id.
UPDATE club_memberships cm
   SET membership_class_id = mc.id
  FROM member_classes mc
 WHERE mc.club_id = cm.club_id
   AND mc.name = cm.membership_class
   AND cm.membership_class_id IS NULL;
