-- Apply once after club-portal.sql. No existing rows are deleted.
BEGIN;
SET LOCAL lock_timeout = '5s';
SET LOCAL search_path = public;
-- AlterTable
ALTER TABLE "User" ADD COLUMN     "academicDepartment" TEXT,
ADD COLUMN     "batch" TEXT,
ADD COLUMN     "bestDelegate" INTEGER NOT NULL DEFAULT 0,
ADD COLUMN     "designation" TEXT DEFAULT 'Member',
ADD COLUMN     "highCommendation" INTEGER NOT NULL DEFAULT 0,
ADD COLUMN     "honourableMention" INTEGER NOT NULL DEFAULT 0,
ADD COLUMN     "munsAttended" INTEGER NOT NULL DEFAULT 0,
ADD COLUMN     "munsWon" INTEGER NOT NULL DEFAULT 0,
ADD COLUMN     "specialMention" INTEGER NOT NULL DEFAULT 0;

-- CreateTable
CREATE TABLE "MunConference" (
    "userId" TEXT NOT NULL,
    "position" INTEGER NOT NULL,
    "conference" TEXT NOT NULL,
    "committee" TEXT,
    "portfolio" TEXT,

    CONSTRAINT "MunConference_pkey" PRIMARY KEY ("userId","position")
);

-- CreateTable
CREATE TABLE "ProfileRequest" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "changes" JSONB NOT NULL,
    "original" JSONB NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'requested',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "reviewedAt" TIMESTAMP(3),
    "reviewerId" TEXT,
    "reason" TEXT,

    CONSTRAINT "ProfileRequest_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "ProfileRequest_userId_createdAt_idx" ON "ProfileRequest"("userId", "createdAt");

-- CreateIndex
CREATE INDEX "ProfileRequest_status_createdAt_idx" ON "ProfileRequest"("status", "createdAt");

-- AddForeignKey
ALTER TABLE "MunConference" ADD CONSTRAINT "MunConference_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ProfileRequest" ADD CONSTRAINT "ProfileRequest_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ProfileRequest" ADD CONSTRAINT "ProfileRequest_reviewerId_fkey" FOREIGN KEY ("reviewerId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

ALTER TABLE "User" ADD CONSTRAINT "User_mun_totals" CHECK (
  "munsAttended" >= "munsWon" AND "munsWon" >= 0 AND
  "bestDelegate" >= 0 AND "highCommendation" >= 0 AND
  "specialMention" >= 0 AND "honourableMention" >= 0
);

CREATE UNIQUE INDEX "ProfileRequest_one_pending" ON "ProfileRequest" ("userId")
  WHERE "status" = 'requested';

ALTER TABLE "ProfileRequest" ADD CONSTRAINT "ProfileRequest_decision" CHECK (
  ("status" = 'requested' AND "reviewedAt" IS NULL AND "reason" IS NULL)
  OR ("status" = 'approved' AND "reviewedAt" IS NOT NULL AND "reason" IS NULL)
  OR ("status" = 'rejected' AND "reviewedAt" IS NOT NULL AND "reason" IS NOT NULL AND length(trim("reason")) > 0)
);

ALTER TABLE "ProfileRequest" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "MunConference" ENABLE ROW LEVEL SECURITY;
COMMIT;
