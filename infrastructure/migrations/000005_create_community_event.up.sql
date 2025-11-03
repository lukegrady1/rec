-- Create community_event table for public calendar events
CREATE TABLE IF NOT EXISTS community_event (
  id                UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title             TEXT NOT NULL,
  description       TEXT,
  start_ts          TIMESTAMPTZ NOT NULL,
  end_ts            TIMESTAMPTZ,
  all_day           BOOLEAN NOT NULL DEFAULT FALSE,
  location          TEXT,
  image_url         TEXT,
  category          TEXT,
  capacity          INT,
  requires_rsvp     BOOLEAN NOT NULL DEFAULT FALSE,
  spots_remaining   INT,
  visibility        TEXT NOT NULL DEFAULT 'public' CHECK (visibility IN ('public', 'hidden', 'draft')),
  featured          BOOLEAN NOT NULL DEFAULT FALSE,
  created_by_user   UUID REFERENCES users(id),
  updated_by_user   UUID REFERENCES users(id),
  created_at        TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at        TIMESTAMPTZ NOT NULL DEFAULT now(),
  active            BOOLEAN NOT NULL DEFAULT TRUE
);

-- Useful indexes
CREATE INDEX IF NOT EXISTS idx_event_timerange ON community_event (start_ts, end_ts);
CREATE INDEX IF NOT EXISTS idx_event_category   ON community_event (category);
CREATE INDEX IF NOT EXISTS idx_event_visibility ON community_event (visibility);
CREATE INDEX IF NOT EXISTS idx_event_active     ON community_event (active);

-- Add trigger to update updated_at timestamp
CREATE OR REPLACE FUNCTION update_community_event_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trigger_update_community_event_updated_at
BEFORE UPDATE ON community_event
FOR EACH ROW
EXECUTE FUNCTION update_community_event_updated_at();
