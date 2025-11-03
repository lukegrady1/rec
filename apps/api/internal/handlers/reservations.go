package handlers

import (
	"database/sql"
	"net/http"
	"time"

	"github.com/gin-gonic/gin"
	"github.com/google/uuid"

	"github.com/yourusername/rec/apps/api/internal/middleware"
	"github.com/yourusername/rec/apps/api/internal/models"
)

type ReservationsHandler struct {
	db *sql.DB
}

func NewReservationsHandler(db *sql.DB) *ReservationsHandler {
	return &ReservationsHandler{db: db}
}

type ReservationRequest struct {
	FacilityID uuid.UUID `json:"facilityId" binding:"required"`
	StartTs    time.Time `json:"start_ts" binding:"required"`
	EndTs      time.Time `json:"end_ts" binding:"required"`
	Notes      *string   `json:"notes"`
}

type ReservationResponse struct {
	ID         uuid.UUID `json:"id"`
	Status     string    `json:"status"`
	PriceCents int       `json:"price_cents"`
}

// POST /api/v1/reservations
func (h *ReservationsHandler) CreateReservation(c *gin.Context) {
	userID := middleware.GetUserID(c)

	var req ReservationRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, models.ErrorResponse{
			Code:    "INVALID_INPUT",
			Message: err.Error(),
		})
		return
	}

	// Validate times
	if req.EndTs.Before(req.StartTs) || req.EndTs.Equal(req.StartTs) {
		c.JSON(http.StatusUnprocessableEntity, models.ErrorResponse{
			Code:    "INVALID_TIME_RANGE",
			Message: "End time must be after start time",
		})
		return
	}

	// Get facility details
	var hourlyRate, minBooking, increment, bufferBefore, bufferAfter, maxAdvanceDays int
	err := h.db.QueryRow(`
		SELECT hourly_rate_cents, min_booking_minutes, booking_increment,
		       buffer_before_min, buffer_after_min, max_advance_days
		FROM facility
		WHERE id = $1 AND active = true
	`, req.FacilityID).Scan(&hourlyRate, &minBooking, &increment, &bufferBefore, &bufferAfter, &maxAdvanceDays)

	if err == sql.ErrNoRows {
		c.JSON(http.StatusNotFound, models.ErrorResponse{
			Code:    "NOT_FOUND",
			Message: "Facility not found",
		})
		return
	}

	if err != nil {
		c.JSON(http.StatusInternalServerError, models.ErrorResponse{
			Code:    "DB_ERROR",
			Message: "Failed to fetch facility",
		})
		return
	}

	// Calculate duration in minutes
	durationMinutes := int(req.EndTs.Sub(req.StartTs).Minutes())

	// Validate minimum duration
	if durationMinutes < minBooking {
		c.JSON(http.StatusUnprocessableEntity, models.ErrorResponse{
			Code:    "DURATION_TOO_SHORT",
			Message: "Booking duration is less than minimum required",
		})
		return
	}

	// Validate booking increment alignment
	if durationMinutes%increment != 0 {
		c.JSON(http.StatusUnprocessableEntity, models.ErrorResponse{
			Code:    "INVALID_INCREMENT",
			Message: "Booking duration must align to facility increment",
		})
		return
	}

	// Validate max advance days
	now := time.Now()
	maxAdvanceTime := now.AddDate(0, 0, maxAdvanceDays)
	if req.StartTs.After(maxAdvanceTime) {
		c.JSON(http.StatusUnprocessableEntity, models.ErrorResponse{
			Code:    "TOO_FAR_AHEAD",
			Message: "Booking is too far in the future",
		})
		return
	}

	// Check for conflicts (including buffers)
	startWithBuffer := req.StartTs.Add(-time.Duration(bufferBefore) * time.Minute)
	endWithBuffer := req.EndTs.Add(time.Duration(bufferAfter) * time.Minute)

	var conflictCount int
	err = h.db.QueryRow(`
		SELECT COUNT(*)
		FROM reservation
		WHERE facility_id = $1
		  AND status IN ('pending', 'confirmed')
		  AND NOT (end_ts <= $2 OR start_ts >= $3)
	`, req.FacilityID, startWithBuffer, endWithBuffer).Scan(&conflictCount)

	if err != nil {
		c.JSON(http.StatusInternalServerError, models.ErrorResponse{
			Code:    "DB_ERROR",
			Message: "Failed to check availability",
		})
		return
	}

	if conflictCount > 0 {
		c.JSON(http.StatusConflict, models.ErrorResponse{
			Code:    "TIME_CONFLICT",
			Message: "That time slot is no longer available",
		})
		return
	}

	// Check blackouts
	err = h.db.QueryRow(`
		SELECT COUNT(*)
		FROM facility_blackout
		WHERE facility_id = $1
		  AND NOT (end_ts <= $2 OR start_ts >= $3)
	`, req.FacilityID, req.StartTs, req.EndTs).Scan(&conflictCount)

	if err == nil && conflictCount > 0 {
		c.JSON(http.StatusConflict, models.ErrorResponse{
			Code:    "FACILITY_CLOSED",
			Message: "Facility is closed during the selected time",
		})
		return
	}

	// Calculate price
	priceCents := (durationMinutes * hourlyRate) / 60

	// Get or create household for user
	var householdID *uuid.UUID
	err = h.db.QueryRow(`
		SELECT id FROM households WHERE guardian_user_id = $1 LIMIT 1
	`, userID).Scan(&householdID)

	// If no household, set to NULL (optional field)
	if err == sql.ErrNoRows {
		householdID = nil
	}

	// Create reservation
	var reservationID uuid.UUID
	err = h.db.QueryRow(`
		INSERT INTO reservation (
			facility_id, household_id, user_id, start_ts, end_ts,
			status, price_cents, notes
		) VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
		RETURNING id
	`, req.FacilityID, householdID, userID, req.StartTs, req.EndTs,
		"pending", priceCents, req.Notes,
	).Scan(&reservationID)

	if err != nil {
		c.JSON(http.StatusInternalServerError, models.ErrorResponse{
			Code:    "DB_ERROR",
			Message: "Failed to create reservation",
		})
		return
	}

	response := ReservationResponse{
		ID:         reservationID,
		Status:     "pending",
		PriceCents: priceCents,
	}

	c.JSON(http.StatusCreated, response)
}
