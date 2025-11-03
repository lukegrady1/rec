package handlers

import (
	"database/sql"
	"net/http"
	"strconv"
	"strings"
	"time"

	"github.com/gin-gonic/gin"
	"github.com/google/uuid"
	"go.uber.org/zap"

	"github.com/yourusername/rec/apps/api/internal/middleware"
	"github.com/yourusername/rec/apps/api/internal/models"
)

type PortalHandler struct {
	db     *sql.DB
	logger *zap.Logger
}

func NewPortalHandler(db *sql.DB, logger *zap.Logger) *PortalHandler {
	return &PortalHandler{
		db:     db,
		logger: logger,
	}
}

type PortalSummary struct {
	ProgramsCount   int `json:"programs_count"`
	EventsCount     int `json:"events_count"`
	FacilitiesCount int `json:"facilities_count"`
}

type ProgramItem struct {
	ID                  uuid.UUID  `json:"id"`
	Title               string     `json:"title"`
	Description         *string    `json:"description"`
	Season              *string    `json:"season"`
	MinAge              *int       `json:"min_age"`
	MaxAge              *int       `json:"max_age"`
	Capacity            *int       `json:"capacity"`
	PriceCents          int        `json:"price_cents"`
	RegistrationOpens   *time.Time `json:"registration_opens"`
	RegistrationCloses  *time.Time `json:"registration_closes"`
	WaitlistEnabled     bool       `json:"waitlist_enabled"`
	ActiveRegistrations int        `json:"active_registrations"`
	IsEligible          *bool      `json:"is_eligible,omitempty"`
}

type EventItem struct {
	ID            uuid.UUID  `json:"id"`
	Title         string     `json:"title"`
	Description   *string    `json:"description"`
	StartTs       time.Time  `json:"start_ts"`
	EndTs         *time.Time `json:"end_ts"`
	Location      *string    `json:"location"`
	ImageURL      *string    `json:"image_url"`
	Capacity      *int       `json:"capacity"`
	RequiresRSVP  bool       `json:"requires_rsvp"`
	CurrentRSVPs  int        `json:"current_rsvps"`
	UserHasRSVPed bool       `json:"user_has_rsvped"`
}

type FacilityItem struct {
	ID              uuid.UUID `json:"id"`
	Name            string    `json:"name"`
	Type            *string   `json:"type"`
	Description     *string   `json:"description"`
	Address         *string   `json:"address"`
	ImageURL        *string   `json:"image_url"`
	HourlyRateCents *int      `json:"hourly_rate_cents"`
	Reservable      bool      `json:"reservable"`
}

type PaginatedResponse struct {
	Items      interface{} `json:"items"`
	Total      int         `json:"total"`
	Page       int         `json:"page"`
	Limit      int         `json:"limit"`
	TotalPages int         `json:"total_pages"`
}

// GetSummary returns counts of available programs, events, and facilities
func (h *PortalHandler) GetSummary(c *gin.Context) {
	orgID := middleware.GetOrgID(c)

	var summary PortalSummary

	// Count active programs
	err := h.db.QueryRow(`
		SELECT COUNT(*) FROM programs WHERE org_id = $1
	`, orgID).Scan(&summary.ProgramsCount)
	if err != nil {
		h.logger.Error("Failed to count programs", zap.Error(err))
	}

	// Count active events
	err = h.db.QueryRow(`
		SELECT COUNT(*) FROM community_events WHERE org_id = $1 AND active = TRUE
	`, orgID).Scan(&summary.EventsCount)
	if err != nil {
		h.logger.Error("Failed to count events", zap.Error(err))
	}

	// Count facilities
	err = h.db.QueryRow(`
		SELECT COUNT(*) FROM facilities WHERE org_id = $1
	`, orgID).Scan(&summary.FacilitiesCount)
	if err != nil {
		h.logger.Error("Failed to count facilities", zap.Error(err))
	}

	c.JSON(http.StatusOK, summary)
}

// ListPrograms returns paginated programs with optional filters
func (h *PortalHandler) ListPrograms(c *gin.Context) {
	orgID := middleware.GetOrgID(c)
	userID := middleware.GetUserID(c)

	page, _ := strconv.Atoi(c.DefaultQuery("page", "1"))
	limit, _ := strconv.Atoi(c.DefaultQuery("limit", "12"))
	if page < 1 {
		page = 1
	}
	if limit < 1 || limit > 100 {
		limit = 12
	}
	offset := (page - 1) * limit

	query := c.Query("q")
	season := c.Query("season")
	eligibleChildID := c.Query("eligibleFor")

	// Build WHERE clauses
	whereClauses := []string{"p.org_id = $1"}
	args := []interface{}{orgID}
	argIndex := 2

	if query != "" {
		whereClauses = append(whereClauses, "(p.title ILIKE $"+strconv.Itoa(argIndex)+" OR p.description ILIKE $"+strconv.Itoa(argIndex)+")")
		args = append(args, "%"+query+"%")
		argIndex++
	}

	if season != "" {
		whereClauses = append(whereClauses, "p.season = $"+strconv.Itoa(argIndex))
		args = append(args, season)
		argIndex++
	}

	whereSQL := strings.Join(whereClauses, " AND ")

	// Get total count
	var total int
	countSQL := "SELECT COUNT(*) FROM programs p WHERE " + whereSQL
	err := h.db.QueryRow(countSQL, args...).Scan(&total)
	if err != nil {
		h.logger.Error("Failed to count programs", zap.Error(err))
		c.JSON(http.StatusInternalServerError, models.ErrorResponse{
			Code:    "DATABASE_ERROR",
			Message: "Failed to fetch programs",
		})
		return
	}

	// Get programs with active registration counts
	listSQL := `
		SELECT
			p.id, p.title, p.description, p.season, p.min_age, p.max_age,
			p.capacity, p.price_cents, p.registration_opens, p.registration_closes,
			p.waitlist_enabled,
			COALESCE((SELECT COUNT(*) FROM registrations r WHERE r.program_id = p.id AND r.status = 'ACTIVE'), 0) as active_registrations
		FROM programs p
		WHERE ` + whereSQL + `
		ORDER BY p.created_at DESC
		LIMIT $` + strconv.Itoa(argIndex) + ` OFFSET $` + strconv.Itoa(argIndex+1)

	args = append(args, limit, offset)

	rows, err := h.db.Query(listSQL, args...)
	if err != nil {
		h.logger.Error("Failed to query programs", zap.Error(err))
		c.JSON(http.StatusInternalServerError, models.ErrorResponse{
			Code:    "DATABASE_ERROR",
			Message: "Failed to fetch programs",
		})
		return
	}
	defer rows.Close()

	programs := []ProgramItem{}
	for rows.Next() {
		var p ProgramItem
		err := rows.Scan(
			&p.ID, &p.Title, &p.Description, &p.Season, &p.MinAge, &p.MaxAge,
			&p.Capacity, &p.PriceCents, &p.RegistrationOpens, &p.RegistrationCloses,
			&p.WaitlistEnabled, &p.ActiveRegistrations,
		)
		if err != nil {
			h.logger.Error("Failed to scan program", zap.Error(err))
			continue
		}

		// Check eligibility if child ID provided
		if eligibleChildID != "" {
			childUUID, err := uuid.Parse(eligibleChildID)
			if err == nil {
				eligible := h.checkEligibility(orgID, userID, childUUID, p.MinAge, p.MaxAge)
				p.IsEligible = &eligible
			}
		}

		programs = append(programs, p)
	}

	totalPages := (total + limit - 1) / limit

	c.JSON(http.StatusOK, PaginatedResponse{
		Items:      programs,
		Total:      total,
		Page:       page,
		Limit:      limit,
		TotalPages: totalPages,
	})
}

// checkEligibility verifies if a child meets age requirements for a program
func (h *PortalHandler) checkEligibility(orgID, userID, childID uuid.UUID, minAge, maxAge *int) bool {
	if minAge == nil && maxAge == nil {
		return true // No age restrictions
	}

	// Verify child belongs to user's household
	var dob *time.Time
	err := h.db.QueryRow(`
		SELECT cp.date_of_birth
		FROM child_profiles cp
		JOIN child_guardians cg ON cp.id = cg.child_id
		WHERE cp.id = $1 AND cg.user_id = $2 AND cp.org_id = $3
	`, childID, userID, orgID).Scan(&dob)

	if err != nil || dob == nil {
		return false
	}

	// Calculate age
	now := time.Now()
	age := now.Year() - dob.Year()
	if now.YearDay() < dob.YearDay() {
		age--
	}

	if minAge != nil && age < *minAge {
		return false
	}
	if maxAge != nil && age > *maxAge {
		return false
	}

	return true
}

// ListEvents returns paginated community events with optional filters
func (h *PortalHandler) ListEvents(c *gin.Context) {
	orgID := middleware.GetOrgID(c)
	userID := middleware.GetUserID(c)

	page, _ := strconv.Atoi(c.DefaultQuery("page", "1"))
	limit, _ := strconv.Atoi(c.DefaultQuery("limit", "12"))
	if page < 1 {
		page = 1
	}
	if limit < 1 || limit > 100 {
		limit = 12
	}
	offset := (page - 1) * limit

	query := c.Query("q")
	upcoming := c.Query("upcoming") == "true"

	// Build WHERE clauses
	whereClauses := []string{"e.org_id = $1", "e.active = TRUE"}
	args := []interface{}{orgID}
	argIndex := 2

	if query != "" {
		whereClauses = append(whereClauses, "(e.title ILIKE $"+strconv.Itoa(argIndex)+" OR e.description ILIKE $"+strconv.Itoa(argIndex)+")")
		args = append(args, "%"+query+"%")
		argIndex++
	}

	if upcoming {
		whereClauses = append(whereClauses, "e.start_ts >= NOW()")
	}

	whereSQL := strings.Join(whereClauses, " AND ")

	// Get total count
	var total int
	countSQL := "SELECT COUNT(*) FROM community_events e WHERE " + whereSQL
	err := h.db.QueryRow(countSQL, args...).Scan(&total)
	if err != nil {
		h.logger.Error("Failed to count events", zap.Error(err))
		c.JSON(http.StatusInternalServerError, models.ErrorResponse{
			Code:    "DATABASE_ERROR",
			Message: "Failed to fetch events",
		})
		return
	}

	// Get household ID for RSVP checking
	var householdID *uuid.UUID
	err = h.db.QueryRow(`
		SELECT id FROM households WHERE org_id = $1 AND primary_guardian_id = $2 LIMIT 1
	`, orgID, userID).Scan(&householdID)
	if err != nil && err != sql.ErrNoRows {
		h.logger.Warn("Failed to get household", zap.Error(err))
	}

	// Get events with RSVP counts
	listSQL := `
		SELECT
			e.id, e.title, e.description, e.start_ts, e.end_ts, e.location,
			e.image_url, e.capacity, e.requires_rsvp,
			COALESCE((SELECT COUNT(*) FROM event_rsvps er WHERE er.event_id = e.id), 0) as current_rsvps
		FROM community_events e
		WHERE ` + whereSQL + `
		ORDER BY e.start_ts ASC
		LIMIT $` + strconv.Itoa(argIndex) + ` OFFSET $` + strconv.Itoa(argIndex+1)

	args = append(args, limit, offset)

	rows, err := h.db.Query(listSQL, args...)
	if err != nil {
		h.logger.Error("Failed to query events", zap.Error(err))
		c.JSON(http.StatusInternalServerError, models.ErrorResponse{
			Code:    "DATABASE_ERROR",
			Message: "Failed to fetch events",
		})
		return
	}
	defer rows.Close()

	events := []EventItem{}
	for rows.Next() {
		var e EventItem
		err := rows.Scan(
			&e.ID, &e.Title, &e.Description, &e.StartTs, &e.EndTs, &e.Location,
			&e.ImageURL, &e.Capacity, &e.RequiresRSVP, &e.CurrentRSVPs,
		)
		if err != nil {
			h.logger.Error("Failed to scan event", zap.Error(err))
			continue
		}

		// Check if user has RSVP'd
		if householdID != nil {
			var hasRSVP bool
			err = h.db.QueryRow(`
				SELECT EXISTS(SELECT 1 FROM event_rsvps WHERE event_id = $1 AND household_id = $2)
			`, e.ID, householdID).Scan(&hasRSVP)
			if err == nil {
				e.UserHasRSVPed = hasRSVP
			}
		}

		events = append(events, e)
	}

	totalPages := (total + limit - 1) / limit

	c.JSON(http.StatusOK, PaginatedResponse{
		Items:      events,
		Total:      total,
		Page:       page,
		Limit:      limit,
		TotalPages: totalPages,
	})
}

// ListFacilities returns paginated facilities with optional filters
func (h *PortalHandler) ListFacilities(c *gin.Context) {
	orgID := middleware.GetOrgID(c)

	page, _ := strconv.Atoi(c.DefaultQuery("page", "1"))
	limit, _ := strconv.Atoi(c.DefaultQuery("limit", "12"))
	if page < 1 {
		page = 1
	}
	if limit < 1 || limit > 100 {
		limit = 12
	}
	offset := (page - 1) * limit

	query := c.Query("q")
	facilityType := c.Query("type")
	reservableOnly := c.Query("reservable") == "true"

	// Build WHERE clauses
	whereClauses := []string{"org_id = $1"}
	args := []interface{}{orgID}
	argIndex := 2

	if query != "" {
		whereClauses = append(whereClauses, "(name ILIKE $"+strconv.Itoa(argIndex)+" OR description ILIKE $"+strconv.Itoa(argIndex)+")")
		args = append(args, "%"+query+"%")
		argIndex++
	}

	if facilityType != "" {
		whereClauses = append(whereClauses, "type = $"+strconv.Itoa(argIndex))
		args = append(args, facilityType)
		argIndex++
	}

	if reservableOnly {
		whereClauses = append(whereClauses, "reservable = TRUE")
	}

	whereSQL := strings.Join(whereClauses, " AND ")

	// Get total count
	var total int
	countSQL := "SELECT COUNT(*) FROM facilities WHERE " + whereSQL
	err := h.db.QueryRow(countSQL, args...).Scan(&total)
	if err != nil {
		h.logger.Error("Failed to count facilities", zap.Error(err))
		c.JSON(http.StatusInternalServerError, models.ErrorResponse{
			Code:    "DATABASE_ERROR",
			Message: "Failed to fetch facilities",
		})
		return
	}

	// Get facilities
	listSQL := `
		SELECT id, name, type, description, address, image_url, hourly_rate_cents, reservable
		FROM facilities
		WHERE ` + whereSQL + `
		ORDER BY name ASC
		LIMIT $` + strconv.Itoa(argIndex) + ` OFFSET $` + strconv.Itoa(argIndex+1)

	args = append(args, limit, offset)

	rows, err := h.db.Query(listSQL, args...)
	if err != nil {
		h.logger.Error("Failed to query facilities", zap.Error(err))
		c.JSON(http.StatusInternalServerError, models.ErrorResponse{
			Code:    "DATABASE_ERROR",
			Message: "Failed to fetch facilities",
		})
		return
	}
	defer rows.Close()

	facilities := []FacilityItem{}
	for rows.Next() {
		var f FacilityItem
		err := rows.Scan(&f.ID, &f.Name, &f.Type, &f.Description, &f.Address, &f.ImageURL, &f.HourlyRateCents, &f.Reservable)
		if err != nil {
			h.logger.Error("Failed to scan facility", zap.Error(err))
			continue
		}
		facilities = append(facilities, f)
	}

	totalPages := (total + limit - 1) / limit

	c.JSON(http.StatusOK, PaginatedResponse{
		Items:      facilities,
		Total:      total,
		Page:       page,
		Limit:      limit,
		TotalPages: totalPages,
	})
}

type CreateRSVPRequest struct {
	AttendeeCount int `json:"attendee_count" binding:"required,min=1"`
}

// CreateEventRSVP creates an RSVP for a community event
func (h *PortalHandler) CreateEventRSVP(c *gin.Context) {
	orgID := middleware.GetOrgID(c)
	userID := middleware.GetUserID(c)

	eventID, err := uuid.Parse(c.Param("eventID"))
	if err != nil {
		c.JSON(http.StatusBadRequest, models.ErrorResponse{
			Code:    "INVALID_EVENT_ID",
			Message: "Invalid event ID",
		})
		return
	}

	var req CreateRSVPRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, models.ErrorResponse{
			Code:    "INVALID_REQUEST",
			Message: err.Error(),
		})
		return
	}

	// Get household
	var householdID uuid.UUID
	err = h.db.QueryRow(`
		SELECT id FROM households WHERE org_id = $1 AND primary_guardian_id = $2
	`, orgID, userID).Scan(&householdID)
	if err != nil {
		h.logger.Error("Failed to get household", zap.Error(err))
		c.JSON(http.StatusNotFound, models.ErrorResponse{
			Code:    "HOUSEHOLD_NOT_FOUND",
			Message: "No household found for user",
		})
		return
	}

	// Check if event exists and is active
	var capacity *int
	err = h.db.QueryRow(`
		SELECT capacity FROM community_events WHERE id = $1 AND org_id = $2 AND active = TRUE
	`, eventID, orgID).Scan(&capacity)
	if err == sql.ErrNoRows {
		c.JSON(http.StatusNotFound, models.ErrorResponse{
			Code:    "EVENT_NOT_FOUND",
			Message: "Event not found",
		})
		return
	}
	if err != nil {
		h.logger.Error("Failed to get event", zap.Error(err))
		c.JSON(http.StatusInternalServerError, models.ErrorResponse{
			Code:    "DATABASE_ERROR",
			Message: "Failed to create RSVP",
		})
		return
	}

	// Check for existing RSVP
	var existingRSVP bool
	err = h.db.QueryRow(`
		SELECT EXISTS(SELECT 1 FROM event_rsvps WHERE event_id = $1 AND household_id = $2)
	`, eventID, householdID).Scan(&existingRSVP)
	if err != nil {
		h.logger.Error("Failed to check existing RSVP", zap.Error(err))
	}
	if existingRSVP {
		c.JSON(http.StatusConflict, models.ErrorResponse{
			Code:    "ALREADY_RSVPED",
			Message: "You have already RSVP'd to this event",
		})
		return
	}

	// Check capacity
	if capacity != nil {
		var currentCount int
		err = h.db.QueryRow(`
			SELECT COALESCE(SUM(attendee_count), 0) FROM event_rsvps WHERE event_id = $1
		`, eventID).Scan(&currentCount)
		if err != nil {
			h.logger.Error("Failed to count RSVPs", zap.Error(err))
		} else if currentCount+req.AttendeeCount > *capacity {
			c.JSON(http.StatusConflict, models.ErrorResponse{
				Code:    "EVENT_FULL",
				Message: "Event is at capacity",
			})
			return
		}
	}

	// Create RSVP
	_, err = h.db.Exec(`
		INSERT INTO event_rsvps (event_id, household_id, attendee_count)
		VALUES ($1, $2, $3)
	`, eventID, householdID, req.AttendeeCount)
	if err != nil {
		h.logger.Error("Failed to create RSVP", zap.Error(err))
		c.JSON(http.StatusInternalServerError, models.ErrorResponse{
			Code:    "DATABASE_ERROR",
			Message: "Failed to create RSVP",
		})
		return
	}

	c.JSON(http.StatusCreated, models.SuccessResponse{
		Message: "RSVP created successfully",
	})
}

type CreateReservationRequest struct {
	FacilityID uuid.UUID `json:"facility_id" binding:"required"`
	StartsAt   time.Time `json:"starts_at" binding:"required"`
	EndsAt     time.Time `json:"ends_at" binding:"required"`
	Purpose    string    `json:"purpose" binding:"required"`
}

// CreateReservation creates a facility reservation
func (h *PortalHandler) CreateReservation(c *gin.Context) {
	orgID := middleware.GetOrgID(c)
	userID := middleware.GetUserID(c)

	var req CreateReservationRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, models.ErrorResponse{
			Code:    "INVALID_REQUEST",
			Message: err.Error(),
		})
		return
	}

	// Validate time range
	if req.EndsAt.Before(req.StartsAt) || req.EndsAt.Equal(req.StartsAt) {
		c.JSON(http.StatusBadRequest, models.ErrorResponse{
			Code:    "INVALID_TIME_RANGE",
			Message: "End time must be after start time",
		})
		return
	}

	// Check if facility exists and is reservable
	var reservable bool
	err := h.db.QueryRow(`
		SELECT reservable FROM facilities WHERE id = $1 AND org_id = $2
	`, req.FacilityID, orgID).Scan(&reservable)
	if err == sql.ErrNoRows {
		c.JSON(http.StatusNotFound, models.ErrorResponse{
			Code:    "FACILITY_NOT_FOUND",
			Message: "Facility not found",
		})
		return
	}
	if err != nil {
		h.logger.Error("Failed to get facility", zap.Error(err))
		c.JSON(http.StatusInternalServerError, models.ErrorResponse{
			Code:    "DATABASE_ERROR",
			Message: "Failed to create reservation",
		})
		return
	}
	if !reservable {
		c.JSON(http.StatusBadRequest, models.ErrorResponse{
			Code:    "NOT_RESERVABLE",
			Message: "This facility is not available for reservation",
		})
		return
	}

	// Check for conflicts
	var hasConflict bool
	err = h.db.QueryRow(`
		SELECT EXISTS(
			SELECT 1 FROM facility_reservations
			WHERE facility_id = $1
			AND status IN ('PENDING', 'CONFIRMED')
			AND (
				(starts_at < $3 AND ends_at > $2)
			)
		)
	`, req.FacilityID, req.StartsAt, req.EndsAt).Scan(&hasConflict)
	if err != nil {
		h.logger.Error("Failed to check conflicts", zap.Error(err))
	}
	if hasConflict {
		c.JSON(http.StatusConflict, models.ErrorResponse{
			Code:    "TIME_CONFLICT",
			Message: "This facility is already reserved for the requested time",
		})
		return
	}

	// Get household
	var householdID uuid.UUID
	err = h.db.QueryRow(`
		SELECT id FROM households WHERE org_id = $1 AND primary_guardian_id = $2
	`, orgID, userID).Scan(&householdID)
	if err != nil {
		h.logger.Error("Failed to get household", zap.Error(err))
		c.JSON(http.StatusNotFound, models.ErrorResponse{
			Code:    "HOUSEHOLD_NOT_FOUND",
			Message: "No household found for user",
		})
		return
	}

	// Create reservation
	var reservationID uuid.UUID
	err = h.db.QueryRow(`
		INSERT INTO facility_reservations (facility_id, household_id, starts_at, ends_at, purpose, status)
		VALUES ($1, $2, $3, $4, $5, 'PENDING')
		RETURNING id
	`, req.FacilityID, householdID, req.StartsAt, req.EndsAt, req.Purpose).Scan(&reservationID)
	if err != nil {
		h.logger.Error("Failed to create reservation", zap.Error(err))
		c.JSON(http.StatusInternalServerError, models.ErrorResponse{
			Code:    "DATABASE_ERROR",
			Message: "Failed to create reservation",
		})
		return
	}

	c.JSON(http.StatusCreated, gin.H{
		"message":        "Reservation created successfully",
		"reservation_id": reservationID,
	})
}
