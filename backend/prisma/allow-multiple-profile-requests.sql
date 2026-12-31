-- Allow a member to have multiple pending ProfileRequest rows at once.
BEGIN;
SET LOCAL lock_timeout = '5s';
SET LOCAL search_path = public;

DROP INDEX IF EXISTS "ProfileRequest_one_pending";

COMMIT;
