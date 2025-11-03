-- Rollback Public Portal Tables

-- Drop indexes and tables in reverse order
DROP INDEX IF EXISTS idx_facility_no_overlap;
DROP INDEX IF EXISTS idx_facility_reservations_status;
DROP INDEX IF EXISTS idx_facility_reservations_start_ts;
DROP INDEX IF EXISTS idx_facility_reservations_household;
DROP INDEX IF EXISTS idx_facility_reservations_facility;
DROP INDEX IF EXISTS idx_facility_reservations_org;

DROP TABLE IF EXISTS facility_reservations;

-- Remove columns added to facilities
ALTER TABLE facilities DROP COLUMN IF EXISTS reservable;
ALTER TABLE facilities DROP COLUMN IF EXISTS hourly_rate_cents;
ALTER TABLE facilities DROP COLUMN IF EXISTS image_url;
ALTER TABLE facilities DROP COLUMN IF EXISTS description;
ALTER TABLE facilities DROP COLUMN IF EXISTS type;

DROP INDEX IF EXISTS idx_event_rsvps_household;
DROP INDEX IF EXISTS idx_event_rsvps_event;
DROP TABLE IF EXISTS event_rsvps;

DROP INDEX IF EXISTS idx_community_events_active;
DROP INDEX IF EXISTS idx_community_events_start_ts;
DROP INDEX IF EXISTS idx_community_events_org;
DROP TABLE IF EXISTS community_events;
