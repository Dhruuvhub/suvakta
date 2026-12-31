BEGIN;
SET LOCAL lock_timeout = '5s';
SET LOCAL search_path = public;

CREATE TABLE "Resource" (
  "id" TEXT PRIMARY KEY,
  "title" VARCHAR(120) NOT NULL,
  "category" VARCHAR(40) NOT NULL,
  "size" INTEGER NOT NULL,
  "pdf" BYTEA NOT NULL,
  "uploaderId" TEXT NOT NULL REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "status" TEXT NOT NULL DEFAULT 'pending',
  "reviewerId" TEXT REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE,
  "reviewedAt" TIMESTAMP(3),
  "reason" VARCHAR(500),
  CONSTRAINT "Resource_size" CHECK ("size" BETWEEN 1 AND 4000000 AND octet_length("pdf") = "size"),
  CONSTRAINT "Resource_decision" CHECK (
    ("status" = 'pending' AND "reviewedAt" IS NULL AND "reviewerId" IS NULL AND "reason" IS NULL)
    OR ("status" = 'approved' AND "reviewedAt" IS NOT NULL AND "reason" IS NULL)
    OR ("status" = 'rejected' AND "reviewedAt" IS NOT NULL AND "reason" IS NOT NULL AND length(trim("reason")) > 0)
  )
);

CREATE INDEX "Resource_status_createdAt_idx" ON "Resource" ("status", "createdAt");
CREATE INDEX "Resource_uploaderId_createdAt_idx" ON "Resource" ("uploaderId", "createdAt");
ALTER TABLE "Resource" ENABLE ROW LEVEL SECURITY;
COMMIT;
