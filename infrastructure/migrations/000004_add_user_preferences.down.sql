-- Remove user preference columns
ALTER TABLE users
  DROP COLUMN IF EXISTS comm_email,
  DROP COLUMN IF EXISTS comm_sms;
