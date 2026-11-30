-- Allow judges to attach an annotated image alongside their feedback
ALTER TABLE scores ADD COLUMN IF NOT EXISTS judge_upload_url text;
