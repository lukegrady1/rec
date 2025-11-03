-- Public Portal Tables: Community Events, Facilities, and Reservations

-- Community Events table
CREATE TABLE IF NOT EXISTS community_events (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  org_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  description TEXT,
  start_ts TIMESTAMPTZ NOT NULL,
  end_ts TIMESTAMPTZ,
  location TEXT,
  image_url TEXT,
  capacity INT,
  requires_rsvp BOOLEAN NOT NULL DEFAULT FALSE,
  active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX idx_community_events_org ON community_events(org_id);
CREATE INDEX idx_community_events_start_ts ON community_events(start_ts);
CREATE INDEX idx_community_events_active ON community_events(active);

-- Event RSVPs
CREATE TABLE IF NOT EXISTS event_rsvps (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  event_id UUID NOT NULL REFERENCES community_events(id) ON DELETE CASCADE,
  household_id UUID NOT NULL REFERENCES households(id) ON DELETE CASCADE,
  attendee_count INT NOT NULL DEFAULT 1,
  notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE(event_id, household_id)
);

CREATE INDEX idx_event_rsvps_event ON event_rsvps(event_id);
CREATE INDEX idx_event_rsvps_household ON event_rsvps(household_id);

-- Update facilities table (may already exist from init schema)
-- Add columns if they don't exist
ALTER TABLE facilities ADD COLUMN IF NOT EXISTS type TEXT;
ALTER TABLE facilities ADD COLUMN IF NOT EXISTS description TEXT;
ALTER TABLE facilities ADD COLUMN IF NOT EXISTS image_url TEXT;
ALTER TABLE facilities ADD COLUMN IF NOT EXISTS hourly_rate_cents INT;
ALTER TABLE facilities ADD COLUMN IF NOT EXISTS reservable BOOLEAN NOT NULL DEFAULT TRUE;

-- Facility Reservations
CREATE TABLE IF NOT EXISTS facility_reservations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  org_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  facility_id UUID NOT NULL REFERENCES facilities(id) ON DELETE RESTRICT,
  household_id UUID NOT NULL REFERENCES households(id) ON DELETE RESTRICT,
  start_ts TIMESTAMPTZ NOT NULL,
  end_ts TIMESTAMPTZ NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'confirmed', 'cancelled')),
  price_cents INT NOT NULL,
  notes TEXT,
  created_by_user UUID REFERENCES users(id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX idx_facility_reservations_org ON facility_reservations(org_id);
CREATE INDEX idx_facility_reservations_facility ON facility_reservations(facility_id);
CREATE INDEX idx_facility_reservations_household ON facility_reservations(household_id);
CREATE INDEX idx_facility_reservations_start_ts ON facility_reservations(start_ts);
CREATE INDEX idx_facility_reservations_status ON facility_reservations(status);

-- Add conflict check: prevent overlapping reservations for same facility
CREATE UNIQUE INDEX idx_facility_no_overlap ON facility_reservations(facility_id, start_ts, end_ts)
WHERE status != 'cancelled';
