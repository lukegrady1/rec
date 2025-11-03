-- Add user preference columns for account management
ALTER TABLE users
  ADD COLUMN IF NOT EXISTS comm_email BOOLEAN NOT NULL DEFAULT TRUE,
  ADD COLUMN IF NOT EXISTS comm_sms BOOLEAN NOT NULL DEFAULT FALSE;
