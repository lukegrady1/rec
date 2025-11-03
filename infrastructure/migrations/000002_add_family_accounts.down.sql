-- Rollback Family/Child Profile System Migration

-- Remove indexes and constraints from registrations
DROP INDEX IF EXISTS uniq_child_program_active;
DROP INDEX IF EXISTS idx_registration_child;
ALTER TABLE registrations DROP COLUMN IF EXISTS child_id;

-- Remove child_id from participants
DROP INDEX IF EXISTS idx_participant_child;
ALTER TABLE participants DROP COLUMN IF EXISTS child_id;

-- Drop child_guardians table
DROP TABLE IF EXISTS child_guardians;

-- Drop child_profiles table
DROP TABLE IF EXISTS child_profiles;

-- Drop household_members table
DROP TABLE IF EXISTS household_members;

-- Drop households table
DROP TABLE IF EXISTS households;
