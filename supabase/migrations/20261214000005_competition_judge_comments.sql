-- Judge comments: none / optional / required (previously only `require_feedback` boolean existed).
ALTER TABLE competitions
  ADD COLUMN IF NOT EXISTS judge_comments text NOT NULL DEFAULT 'optional'
    CHECK (judge_comments IN ('none', 'optional', 'required'));

-- Backfill: existing competitions keep their behaviour (required stays required, others stay optional,
-- which is how the judge portal treated them).
UPDATE competitions SET judge_comments = CASE WHEN require_feedback THEN 'required' ELSE 'optional' END;
