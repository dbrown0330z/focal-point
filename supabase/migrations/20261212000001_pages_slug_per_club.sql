-- pages.slug was globally unique, so a second club (or a re-created club) could
-- never save its own "about" / "join-renew" page. Make slug unique per club.
DROP INDEX IF EXISTS public.pages_slug_idx;
CREATE UNIQUE INDEX IF NOT EXISTS pages_club_slug_idx ON public.pages (club_id, slug);
