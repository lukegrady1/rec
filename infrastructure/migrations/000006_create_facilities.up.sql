-- Create facility table for rooms, gyms, fields, courts
CREATE TABLE IF NOT EXISTS facility (
  id                   UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name                 TEXT NOT NULL,
  type                 TEXT NOT NULL CHECK (type IN ('Room', 'Gym', 'Field', 'Court', 'Other')),
  description          TEXT,
  address              TEXT,
  image_urls           TEXT[],
  surface_type         TEXT,
  indoor               BOOLEAN NOT NULL DEFAULT TRUE,
  amenities            TEXT[],
  hourly_rate_cents    INT NOT NULL,
  min_booking_minutes  INT NOT NULL DEFAULT 60,
  booking_increment    INT NOT NULL DEFAULT 30,
  buffer_before_min    INT NOT NULL DEFAULT 0,
  buffer_after_min     INT NOT NULL DEFAULT 0,
  open_hours_json      JSONB,
  max_advance_days     INT NOT NULL DEFAULT 120,
  cancellation_policy  TEXT,
  active               BOOLEAN NOT NULL DEFAULT TRUE,
  created_at           TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at           TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Create facility blackouts table for closures
CREATE TABLE IF NOT EXISTS facility_blackout (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  facility_id   UUID NOT NULL REFERENCES facility(id) ON DELETE CASCADE,
  start_ts      TIMESTAMPTZ NOT NULL,
  end_ts        TIMESTAMPTZ NOT NULL,
  reason        TEXT,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Create reservation table for user bookings
CREATE TABLE IF NOT EXISTS reservation (
  id             UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  facility_id    UUID NOT NULL REFERENCES facility(id) ON DELETE RESTRICT,
  household_id   UUID REFERENCES households(id) ON DELETE RESTRICT,
  user_id        UUID NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
  start_ts       TIMESTAMPTZ NOT NULL,
  end_ts         TIMESTAMPTZ NOT NULL,
  status         TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'confirmed', 'cancelled')),
  price_cents    INT NOT NULL,
  notes          TEXT,
  created_at     TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Create indexes for performance
CREATE INDEX IF NOT EXISTS idx_facility_type ON facility (type) WHERE active = true;
CREATE INDEX IF NOT EXISTS idx_facility_indoor ON facility (indoor) WHERE active = true;
CREATE INDEX IF NOT EXISTS idx_facility_active ON facility (active);
CREATE INDEX IF NOT EXISTS idx_blackout_facility_time ON facility_blackout (facility_id, start_ts, end_ts);
CREATE INDEX IF NOT EXISTS idx_reservation_facility_time ON reservation (facility_id, start_ts, end_ts);
CREATE INDEX IF NOT EXISTS idx_reservation_user ON reservation (user_id);
CREATE INDEX IF NOT EXISTS idx_reservation_household ON reservation (household_id);

-- Add trigger to update facility updated_at
CREATE OR REPLACE FUNCTION update_facility_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trigger_update_facility_updated_at
BEFORE UPDATE ON facility
FOR EACH ROW
EXECUTE FUNCTION update_facility_updated_at();
