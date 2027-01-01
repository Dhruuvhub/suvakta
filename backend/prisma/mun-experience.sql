-- Apply after profile-reviews.sql. Preserve wins and legacy mention totals.
BEGIN;
ALTER TABLE "User"
  ADD COLUMN IF NOT EXISTS "officialDelegations" INTEGER NOT NULL DEFAULT 0 CHECK ("officialDelegations" BETWEEN 0 AND 100000),
  ADD COLUMN IF NOT EXISTS "unofficialDelegations" INTEGER NOT NULL DEFAULT 0 CHECK ("unofficialDelegations" BETWEEN 0 AND 100000),
  ADD COLUMN IF NOT EXISTS "executiveBoard" INTEGER NOT NULL DEFAULT 0 CHECK ("executiveBoard" BETWEEN 0 AND 100000),
  ADD COLUMN IF NOT EXISTS "verbalMention" INTEGER NOT NULL DEFAULT 0 CHECK ("verbalMention" BETWEEN 0 AND 100000);

ALTER TABLE "MunConference" ADD COLUMN IF NOT EXISTS "positionAcquired" TEXT;
COMMIT;
