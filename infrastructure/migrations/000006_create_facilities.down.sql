-- Drop trigger and function
DROP TRIGGER IF EXISTS trigger_update_facility_updated_at ON facility;
DROP FUNCTION IF EXISTS update_facility_updated_at();

-- Drop indexes
DROP INDEX IF EXISTS idx_reservation_household;
DROP INDEX IF EXISTS idx_reservation_user;
DROP INDEX IF EXISTS idx_reservation_facility_time;
DROP INDEX IF EXISTS idx_blackout_facility_time;
DROP INDEX IF EXISTS idx_facility_active;
DROP INDEX IF EXISTS idx_facility_indoor;
DROP INDEX IF EXISTS idx_facility_type;

-- Drop tables (in reverse dependency order)
DROP TABLE IF EXISTS reservation;
DROP TABLE IF EXISTS facility_blackout;
DROP TABLE IF EXISTS facility;
