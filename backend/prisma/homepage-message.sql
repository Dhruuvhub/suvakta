BEGIN;
SET LOCAL lock_timeout = '5s';
CREATE TABLE public."HomepageMessage" (
  "id" INTEGER PRIMARY KEY DEFAULT 1 CHECK ("id" = 1),
  "message" VARCHAR(60) NOT NULL CHECK (length(trim("message")) > 0)
);
ALTER TABLE public."HomepageMessage" ENABLE ROW LEVEL SECURITY;
COMMIT;
