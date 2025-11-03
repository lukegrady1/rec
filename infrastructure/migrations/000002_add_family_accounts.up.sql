-- Family/Child Profile System Migration

-- Households table: represents a family unit
CREATE TABLE IF NOT EXISTS households (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  org_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  name TEXT NOT NULL, -- e.g., "Smith Family"
  primary_contact_user_id UUID REFERENCES users(id) ON DELETE SET NULL,
  address_line1 TEXT,
  address_line2 TEXT,
  city TEXT,
  state TEXT,
  zip TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX idx_household_org ON households(org_id);
CREATE INDEX idx_household_primary_contact ON households(primary_contact_user_id);

-- Household members: many-to-many relationship between users and households
CREATE TABLE IF NOT EXISTS household_members (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  household_id UUID NOT NULL REFERENCES households(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  role TEXT NOT NULL CHECK (role IN ('PRIMARY', 'GUARDIAN', 'EMERGENCY_CONTACT')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE(household_id, user_id)
);

CREATE INDEX idx_household_member_household ON household_members(household_id);
CREATE INDEX idx_household_member_user ON household_members(user_id);

-- Child profiles: the children/participants in programs
CREATE TABLE IF NOT EXISTS child_profiles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  org_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  household_id UUID NOT NULL REFERENCES households(id) ON DELETE CASCADE,
  first_name TEXT NOT NULL,
  last_name TEXT NOT NULL,
  dob DATE NOT NULL,
  gender TEXT CHECK (gender IN ('MALE', 'FEMALE', 'OTHER', 'PREFER_NOT_TO_SAY')),
  grade TEXT, -- e.g., "5th", "Kindergarten"
  school TEXT,
  jersey_size TEXT,
  medical_notes TEXT,
  allergies TEXT,
  medications TEXT,
  special_needs TEXT,
  -- Emergency contact info
  emergency_contact_name TEXT,
  emergency_contact_phone TEXT,
  emergency_contact_relationship TEXT,
  -- Doctor info
  doctor_name TEXT,
  doctor_phone TEXT,
  insurance_provider TEXT,
  insurance_policy_number TEXT,
  -- Profile
  avatar_url TEXT,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX idx_child_org ON child_profiles(org_id);
CREATE INDEX idx_child_household ON child_profiles(household_id);
CREATE INDEX idx_child_dob ON child_profiles(dob);
CREATE INDEX idx_child_active ON child_profiles(is_active);

-- Child guardians: many-to-many relationship between children and users
CREATE TABLE IF NOT EXISTS child_guardians (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  child_id UUID NOT NULL REFERENCES child_profiles(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  relationship TEXT NOT NULL, -- 'PARENT', 'GRANDPARENT', 'GUARDIAN', etc.
  can_register BOOLEAN NOT NULL DEFAULT TRUE,
  can_pickup BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE(child_id, user_id)
);

CREATE INDEX idx_child_guardian_child ON child_guardians(child_id);
CREATE INDEX idx_child_guardian_user ON child_guardians(user_id);

-- Update registrations table to link to child_profiles instead of participants
-- Note: we're keeping participants table for backward compatibility but adding child_id
ALTER TABLE registrations ADD COLUMN IF NOT EXISTS child_id UUID REFERENCES child_profiles(id) ON DELETE CASCADE;

CREATE INDEX IF NOT EXISTS idx_registration_child ON registrations(child_id);

-- Add unique constraint to prevent duplicate registrations for same child in same program
CREATE UNIQUE INDEX IF NOT EXISTS uniq_child_program_active ON registrations(org_id, program_id, child_id)
WHERE status IN ('ACTIVE', 'WAITLIST');

-- Update participants table to optionally link to child_profiles for migration path
ALTER TABLE participants ADD COLUMN IF NOT EXISTS child_id UUID REFERENCES child_profiles(id) ON DELETE SET NULL;

CREATE INDEX IF NOT EXISTS idx_participant_child ON participants(child_id);
