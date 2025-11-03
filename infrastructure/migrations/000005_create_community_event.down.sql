-- Drop trigger and function
DROP TRIGGER IF EXISTS trigger_update_community_event_updated_at ON community_event;
DROP FUNCTION IF EXISTS update_community_event_updated_at();

-- Drop indexes
DROP INDEX IF EXISTS idx_event_active;
DROP INDEX IF EXISTS idx_event_visibility;
DROP INDEX IF EXISTS idx_event_category;
DROP INDEX IF EXISTS idx_event_timerange;

-- Drop table
DROP TABLE IF EXISTS community_event;
