-- club_social_accounts was never applied in production. Create it with club-scoped RLS.
CREATE TABLE IF NOT EXISTS public.club_social_accounts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  club_id uuid NOT NULL REFERENCES public.clubs(id) ON DELETE CASCADE,
  platform text NOT NULL,
  url text NOT NULL,
  label text,
  sort_order integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS club_social_accounts_club_idx ON public.club_social_accounts(club_id);
ALTER TABLE public.club_social_accounts ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS public_read_social_accounts ON public.club_social_accounts;
DROP POLICY IF EXISTS admin_manage_social_accounts ON public.club_social_accounts;
CREATE POLICY public_read_social_accounts ON public.club_social_accounts FOR SELECT USING (true);
CREATE POLICY admin_manage_social_accounts ON public.club_social_accounts FOR ALL
  USING (public.is_club_admin(club_id)) WITH CHECK (public.is_club_admin(club_id));
ALTER TABLE public.club_settings ADD COLUMN IF NOT EXISTS panel_shown_social_ids uuid[] NOT NULL DEFAULT '{}';
INSERT INTO public.club_social_accounts (club_id, platform, url, sort_order)
SELECT club_id, 'instagram', instagram_url, 0 FROM public.club_settings WHERE instagram_url IS NOT NULL AND instagram_url <> '';
INSERT INTO public.club_social_accounts (club_id, platform, url, sort_order)
SELECT club_id, 'facebook', facebook_url, 1 FROM public.club_settings WHERE facebook_url IS NOT NULL AND facebook_url <> '';
