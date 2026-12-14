-- Competition groups: link competitions into one standing (currently: one group per club year / season).
-- Competitions without a group keep using the date-window logic, so no backfill is needed.
CREATE TABLE IF NOT EXISTS competition_groups (
  id                uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  club_id           uuid NOT NULL REFERENCES clubs(id) ON DELETE CASCADE,
  kind              text NOT NULL DEFAULT 'season',
  name              text NOT NULL,
  season_start_year integer,
  created_at        timestamptz NOT NULL DEFAULT now()
);

CREATE UNIQUE INDEX IF NOT EXISTS competition_groups_season_uniq
  ON competition_groups (club_id, season_start_year) WHERE kind = 'season';

ALTER TABLE competition_groups ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Club members can read competition groups" ON competition_groups
  FOR SELECT USING (is_club_member(club_id) OR is_club_admin(club_id));
CREATE POLICY "Club admins manage competition groups" ON competition_groups
  FOR ALL USING (is_club_admin(club_id)) WITH CHECK (is_club_admin(club_id));

ALTER TABLE competitions
  ADD COLUMN IF NOT EXISTS group_id uuid REFERENCES competition_groups(id) ON DELETE SET NULL;
CREATE INDEX IF NOT EXISTS competitions_group_id_idx ON competitions (group_id);
