-- Apply once after profile-reviews.sql.
BEGIN;
SET LOCAL lock_timeout = '5s';
SET LOCAL search_path = public;

ALTER TABLE "User" ADD COLUMN "sessionVersion" INTEGER NOT NULL DEFAULT 0;

CREATE TABLE "PasswordReset" (
  "id" TEXT NOT NULL PRIMARY KEY,
  "userId" TEXT NOT NULL REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE,
  "codeHash" TEXT NOT NULL UNIQUE,
  "reference" TEXT NOT NULL,
  "pendingHash" TEXT,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "expiresAt" TIMESTAMP(3) NOT NULL,
  "status" TEXT NOT NULL DEFAULT 'requested',
  "reason" TEXT,
  "reviewedAt" TIMESTAMP(3),
  "reviewerId" TEXT REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE,
  CONSTRAINT "PasswordReset_decision" CHECK (
    ("status" = 'requested' AND "pendingHash" IS NOT NULL AND "reviewedAt" IS NULL AND "reason" IS NULL)
    OR ("status" = 'approved' AND "pendingHash" IS NULL AND "reviewedAt" IS NOT NULL AND "reason" IS NULL)
    OR ("status" = 'rejected' AND "pendingHash" IS NULL AND "reviewedAt" IS NOT NULL AND "reason" IS NOT NULL AND length(trim("reason")) > 0)
  )
);
CREATE INDEX "PasswordReset_userId_status_idx" ON "PasswordReset"("userId","status");
CREATE INDEX "PasswordReset_expiresAt_idx" ON "PasswordReset"("expiresAt");
ALTER TABLE "PasswordReset" ENABLE ROW LEVEL SECURITY;
COMMIT;
