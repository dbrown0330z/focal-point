-- Club-wide defaults for what the results slideshow shows under each image.
-- Shape: { "title": bool, "maker": bool, "score": bool, "award": bool, "category": bool }
alter table club_settings add column if not exists slideshow_settings jsonb;
