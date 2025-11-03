package handlers

import (
	"database/sql"
	"net/http"
	"strconv"
	"time"

	"github.com/gin-gonic/gin"
	"github.com/google/uuid"
	"go.uber.org/zap"

	"github.com/yourusername/rec/apps/api/internal/models"
)

// BookingHandler handles booking operations
type BookingHandler struct {
	db     *sql.DB
	logger *zap.Logger
}

func NewBookingHandler(db *sql.DB, logger *zap.Logger) *BookingHandler {
	return &BookingHandler{db: db, logger: logger}
}

// CreateBookingRequest represents the request body for creating a booking
type CreateBookingRequest struct {
	FacilityID  string     `json:"facility_id" binding:"required,uuid"`
	ProgramID   *string    `json:"program_id" binding:"omitempty,uuid"`
	Title       string     `json:"title" binding:"required,min=3,max=200"`
	Description *string    `json:"description"`
	StartsAt    time.Time  `json:"starts_at" binding:"required"`
	EndsAt      time.Time  `json:"ends_at" binding:"required"`
	Status      *string    `json:"status" binding:"omitempty,oneof=PENDING CONFIRMED CANCELLED"`
}

// UpdateBookingRequest represents the request body for updating a booking
type UpdateBookingRequest struct {
	Title       *string    `json:"title" binding:"omitempty,min=3,max=200"`
	Description *string    `json:"description"`
	StartsAt    *time.Time `json:"starts_at"`
	EndsAt      *time.Time `json:"ends_at"`
	Status      *string    `json:"status" binding:"omitempty,oneof=PENDING CONFIRMED CANCELLED"`
}

// List retrieves bookings with pagination and filtering
func (h *BookingHandler) List(c *gin.Context) {
	orgID, exists := c.Get("org_id")
	if !exists {
		c.JSON(http.StatusBadRequest, models.ErrorResponse{
			Code:    "ORG_ID_MISSING",
			Message: "Organization ID is required",
		})
		return
	}

	// Pagination
	page, _ := strconv.Atoi(c.DefaultQuery("page", "1"))
	limit, _ := strconv.Atoi(c.DefaultQuery("limit", "50"))
	if page < 1 {
		page = 1
	}
	if limit < 1 || limit > 100 {
		limit = 50
	}
	offset := (page - 1) * limit

	// Filters
	facilityID := c.Query("facility_id")
	programID := c.Query("program_id")
	status := c.Query("status")
	startDate := c.Query("start_date") // Format: 2006-01-02
	endDate := c.Query("end_date")

	// Build query
	query := `
		SELECT b.id, b.org_id, b.facility_id, b.program_id, b.title, b.description,
		       b.starts_at, b.ends_at, b.status, b.created_by, b.created_at, b.updated_at,
		       f.name as facility_name
		FROM bookings b
		JOIN facilities f ON b.facility_id = f.id
		WHERE b.org_id = $1
	`
	countQuery := `SELECT COUNT(*) FROM bookings WHERE org_id = $1`
	args := []interface{}{orgID}
	argCount := 1

	if facilityID != "" {
		argCount++
		query += ` AND b.facility_id = $` + strconv.Itoa(argCount)
		countQuery += ` AND facility_id = $` + strconv.Itoa(argCount)
		args = append(args, facilityID)
	}

	if programID != "" {
		argCount++
		query += ` AND b.program_id = $` + strconv.Itoa(argCount)
		countQuery += ` AND program_id = $` + strconv.Itoa(argCount)
		args = append(args, programID)
	}

	if status != "" {
		argCount++
		query += ` AND b.status = $` + strconv.Itoa(argCount)
		countQuery += ` AND status = $` + strconv.Itoa(argCount)
		args = append(args, status)
	}

	if startDate != "" {
		argCount++
		query += ` AND b.starts_at >= $` + strconv.Itoa(argCount)
		countQuery += ` AND starts_at >= $` + strconv.Itoa(argCount)
		args = append(args, startDate)
	}

	if endDate != "" {
		argCount++
		query += ` AND b.ends_at <= $` + strconv.Itoa(argCount)
		countQuery += ` AND ends_at <= $` + strconv.Itoa(argCount)
		args = append(args, endDate+" 23:59:59")
	}

	// Get total count
	var totalItems int64
	err := h.db.QueryRow(countQuery, args...).Scan(&totalItems)
	if err != nil {
		h.logger.Error("Failed to count bookings", zap.Error(err))
		c.JSON(http.StatusInternalServerError, models.ErrorResponse{
			Code:    "DATABASE_ERROR",
			Message: "Failed to retrieve bookings",
		})
		return
	}

	// Add ordering and pagination
	query += ` ORDER BY b.starts_at ASC LIMIT $` + strconv.Itoa(argCount+1) + ` OFFSET $` + strconv.Itoa(argCount+2)
	args = append(args, limit, offset)

	rows, err := h.db.Query(query, args...)
	if err != nil {
		h.logger.Error("Failed to query bookings", zap.Error(err))
		c.JSON(http.StatusInternalServerError, models.ErrorResponse{
			Code:    "DATABASE_ERROR",
			Message: "Failed to retrieve bookings",
		})
		return
	}
	defer rows.Close()

	type BookingWithDetails struct {
		models.Booking
		FacilityName string `json:"facility_name"`
	}

	bookings := []BookingWithDetails{}
	for rows.Next() {
		var b BookingWithDetails
		err := rows.Scan(
			&b.ID, &b.OrgID, &b.FacilityID, &b.ProgramID, &b.Title, &b.Description,
			&b.StartsAt, &b.EndsAt, &b.Status, &b.CreatedBy, &b.CreatedAt, &b.UpdatedAt,
			&b.FacilityName,
		)
		if err != nil {
			h.logger.Error("Failed to scan booking", zap.Error(err))
			continue
		}
		bookings = append(bookings, b)
	}

	totalPages := int((totalItems + int64(limit) - 1) / int64(limit))

	c.JSON(http.StatusOK, models.SuccessResponse{
		Data: bookings,
		Meta: models.PaginationMeta{
			Page:       page,
			Limit:      limit,
			TotalItems: totalItems,
			TotalPages: totalPages,
		},
	})
}

// Create creates a new booking with conflict detection
func (h *BookingHandler) Create(c *gin.Context) {
	orgID, exists := c.Get("org_id")
	if !exists {
		c.JSON(http.StatusBadRequest, models.ErrorResponse{
			Code:    "ORG_ID_MISSING",
			Message: "Organization ID is required",
		})
		return
	}

	userID, _ := c.Get("user_id")

	var req CreateBookingRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, models.ErrorResponse{
			Code:    "INVALID_REQUEST",
			Message: "Invalid request body: " + err.Error(),
		})
		return
	}

	// Validate time range
	if !req.StartsAt.Before(req.EndsAt) {
		c.JSON(http.StatusBadRequest, models.ErrorResponse{
			Code:    "INVALID_TIME_RANGE",
			Message: "Start time must be before end time",
		})
		return
	}

	// Check minimum duration (e.g., 15 minutes)
	if req.EndsAt.Sub(req.StartsAt) < 15*time.Minute {
		c.JSON(http.StatusBadRequest, models.ErrorResponse{
			Code:    "DURATION_TOO_SHORT",
			Message: "Booking duration must be at least 15 minutes",
		})
		return
	}

	// Check maximum duration (e.g., 12 hours)
	if req.EndsAt.Sub(req.StartsAt) > 12*time.Hour {
		c.JSON(http.StatusBadRequest, models.ErrorResponse{
			Code:    "DURATION_TOO_LONG",
			Message: "Booking duration cannot exceed 12 hours",
		})
		return
	}

	// Start transaction for atomic conflict checking
	tx, err := h.db.Begin()
	if err != nil {
		h.logger.Error("Failed to begin transaction", zap.Error(err))
		c.JSON(http.StatusInternalServerError, models.ErrorResponse{
			Code:    "DATABASE_ERROR",
			Message: "Failed to create booking",
		})
		return
	}
	defer tx.Rollback()

	// Verify facility exists
	var facilityName string
	err = tx.QueryRow(`
		SELECT name FROM facilities
		WHERE id = $1 AND org_id = $2 AND active = true
	`, req.FacilityID, orgID).Scan(&facilityName)

	if err == sql.ErrNoRows {
		c.JSON(http.StatusNotFound, models.ErrorResponse{
			Code:    "FACILITY_NOT_FOUND",
			Message: "Facility not found or inactive",
		})
		return
	}

	if err != nil {
		h.logger.Error("Failed to get facility", zap.Error(err))
		c.JSON(http.StatusInternalServerError, models.ErrorResponse{
			Code:    "DATABASE_ERROR",
			Message: "Failed to create booking",
		})
		return
	}

	// Verify program exists if provided
	if req.ProgramID != nil {
		var programExists bool
		err = tx.QueryRow(`
			SELECT EXISTS(SELECT 1 FROM programs WHERE id = $1 AND org_id = $2)
		`, *req.ProgramID, orgID).Scan(&programExists)

		if err != nil || !programExists {
			c.JSON(http.StatusNotFound, models.ErrorResponse{
				Code:    "PROGRAM_NOT_FOUND",
				Message: "Program not found",
			})
			return
		}
	}

	// CRITICAL: Check for conflicts using PostgreSQL's range exclusion
	// This query checks if there are any overlapping bookings for the same facility
	var conflictingBookings []struct {
		ID       uuid.UUID `json:"id"`
		Title    string    `json:"title"`
		StartsAt time.Time `json:"starts_at"`
		EndsAt   time.Time `json:"ends_at"`
		Status   string    `json:"status"`
	}

	rows, err := tx.Query(`
		SELECT id, title, starts_at, ends_at, status
		FROM bookings
		WHERE facility_id = $1 AND org_id = $2
		  AND status IN ('PENDING', 'CONFIRMED')
		  AND (
		    (starts_at, ends_at) OVERLAPS ($3, $4)
		  )
		ORDER BY starts_at
	`, req.FacilityID, orgID, req.StartsAt, req.EndsAt)

	if err != nil {
		h.logger.Error("Failed to check for conflicts", zap.Error(err))
		c.JSON(http.StatusInternalServerError, models.ErrorResponse{
			Code:    "DATABASE_ERROR",
			Message: "Failed to create booking",
		})
		return
	}
	defer rows.Close()

	for rows.Next() {
		var cb struct {
			ID       uuid.UUID `json:"id"`
			Title    string    `json:"title"`
			StartsAt time.Time `json:"starts_at"`
			EndsAt   time.Time `json:"ends_at"`
			Status   string    `json:"status"`
		}
		if err := rows.Scan(&cb.ID, &cb.Title, &cb.StartsAt, &cb.EndsAt, &cb.Status); err != nil {
			h.logger.Error("Failed to scan conflict", zap.Error(err))
			continue
		}
		conflictingBookings = append(conflictingBookings, cb)
	}

	// If conflicts found, return error
	if len(conflictingBookings) > 0 {
		c.JSON(http.StatusConflict, models.ErrorResponse{
			Code:    "BOOKING_CONFLICT",
			Message: "Facility is already booked during this time period",
			Meta: map[string]interface{}{
				"facility_name":         facilityName,
				"conflicting_bookings":  conflictingBookings,
				"requested_starts_at":   req.StartsAt,
				"requested_ends_at":     req.EndsAt,
			},
		})
		return
	}

	// Set default status
	status := models.BookingPending
	if req.Status != nil {
		status = models.BookingStatus(*req.Status)
	}

	// Create booking
	var programIDPtr *uuid.UUID
	if req.ProgramID != nil {
		pid, _ := uuid.Parse(*req.ProgramID)
		programIDPtr = &pid
	}

	var createdByPtr *uuid.UUID
	if userID != nil {
		uid := userID.(uuid.UUID)
		createdByPtr = &uid
	}

	var booking models.Booking
	err = tx.QueryRow(`
		INSERT INTO bookings (
			org_id, facility_id, program_id, title, description,
			starts_at, ends_at, status, created_by
		) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
		RETURNING id, org_id, facility_id, program_id, title, description,
		          starts_at, ends_at, status, created_by, created_at, updated_at
	`, orgID, req.FacilityID, programIDPtr, req.Title, req.Description,
		req.StartsAt, req.EndsAt, status, createdByPtr).Scan(
		&booking.ID, &booking.OrgID, &booking.FacilityID, &booking.ProgramID,
		&booking.Title, &booking.Description, &booking.StartsAt, &booking.EndsAt,
		&booking.Status, &booking.CreatedBy, &booking.CreatedAt, &booking.UpdatedAt,
	)

	if err != nil {
		h.logger.Error("Failed to create booking", zap.Error(err))
		c.JSON(http.StatusInternalServerError, models.ErrorResponse{
			Code:    "DATABASE_ERROR",
			Message: "Failed to create booking",
		})
		return
	}

	// Commit transaction
	if err = tx.Commit(); err != nil {
		h.logger.Error("Failed to commit transaction", zap.Error(err))
		c.JSON(http.StatusInternalServerError, models.ErrorResponse{
			Code:    "DATABASE_ERROR",
			Message: "Failed to create booking",
		})
		return
	}

	h.logger.Info("Booking created",
		zap.String("booking_id", booking.ID.String()),
		zap.String("facility_id", req.FacilityID),
		zap.Time("starts_at", req.StartsAt),
		zap.Time("ends_at", req.EndsAt),
	)

	c.JSON(http.StatusCreated, models.SuccessResponse{
		Data:    booking,
		Message: "Booking created successfully",
		Meta: map[string]interface{}{
			"facility_name": facilityName,
		},
	})
}

// Get retrieves a single booking by ID
func (h *BookingHandler) Get(c *gin.Context) {
	orgID, exists := c.Get("org_id")
	if !exists {
		c.JSON(http.StatusBadRequest, models.ErrorResponse{
			Code:    "ORG_ID_MISSING",
			Message: "Organization ID is required",
		})
		return
	}

	bookingID := c.Param("id")
	if _, err := uuid.Parse(bookingID); err != nil {
		c.JSON(http.StatusBadRequest, models.ErrorResponse{
			Code:    "INVALID_ID",
			Message: "Invalid booking ID format",
		})
		return
	}

	var booking models.Booking
	err := h.db.QueryRow(`
		SELECT id, org_id, facility_id, program_id, title, description,
		       starts_at, ends_at, status, created_by, created_at, updated_at
		FROM bookings
		WHERE id = $1 AND org_id = $2
	`, bookingID, orgID).Scan(
		&booking.ID, &booking.OrgID, &booking.FacilityID, &booking.ProgramID,
		&booking.Title, &booking.Description, &booking.StartsAt, &booking.EndsAt,
		&booking.Status, &booking.CreatedBy, &booking.CreatedAt, &booking.UpdatedAt,
	)

	if err == sql.ErrNoRows {
		c.JSON(http.StatusNotFound, models.ErrorResponse{
			Code:    "BOOKING_NOT_FOUND",
			Message: "Booking not found",
		})
		return
	}

	if err != nil {
		h.logger.Error("Failed to get booking", zap.Error(err))
		c.JSON(http.StatusInternalServerError, models.ErrorResponse{
			Code:    "DATABASE_ERROR",
			Message: "Failed to retrieve booking",
		})
		return
	}

	c.JSON(http.StatusOK, models.SuccessResponse{
		Data: booking,
	})
}

// Update updates an existing booking with conflict detection
func (h *BookingHandler) Update(c *gin.Context) {
	orgID, exists := c.Get("org_id")
	if !exists {
		c.JSON(http.StatusBadRequest, models.ErrorResponse{
			Code:    "ORG_ID_MISSING",
			Message: "Organization ID is required",
		})
		return
	}

	bookingID := c.Param("id")
	if _, err := uuid.Parse(bookingID); err != nil {
		c.JSON(http.StatusBadRequest, models.ErrorResponse{
			Code:    "INVALID_ID",
			Message: "Invalid booking ID format",
		})
		return
	}

	var req UpdateBookingRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, models.ErrorResponse{
			Code:    "INVALID_REQUEST",
			Message: "Invalid request body: " + err.Error(),
		})
		return
	}

	// If changing times, validate range
	if req.StartsAt != nil && req.EndsAt != nil && !req.StartsAt.Before(*req.EndsAt) {
		c.JSON(http.StatusBadRequest, models.ErrorResponse{
			Code:    "INVALID_TIME_RANGE",
			Message: "Start time must be before end time",
		})
		return
	}

	// Start transaction
	tx, err := h.db.Begin()
	if err != nil {
		h.logger.Error("Failed to begin transaction", zap.Error(err))
		c.JSON(http.StatusInternalServerError, models.ErrorResponse{
			Code:    "DATABASE_ERROR",
			Message: "Failed to update booking",
		})
		return
	}
	defer tx.Rollback()

	// Get current booking
	var currentBooking models.Booking
	err = tx.QueryRow(`
		SELECT id, org_id, facility_id, starts_at, ends_at, status
		FROM bookings
		WHERE id = $1 AND org_id = $2 FOR UPDATE
	`, bookingID, orgID).Scan(
		&currentBooking.ID, &currentBooking.OrgID, &currentBooking.FacilityID,
		&currentBooking.StartsAt, &currentBooking.EndsAt, &currentBooking.Status,
	)

	if err == sql.ErrNoRows {
		c.JSON(http.StatusNotFound, models.ErrorResponse{
			Code:    "BOOKING_NOT_FOUND",
			Message: "Booking not found",
		})
		return
	}

	if err != nil {
		h.logger.Error("Failed to get booking", zap.Error(err))
		c.JSON(http.StatusInternalServerError, models.ErrorResponse{
			Code:    "DATABASE_ERROR",
			Message: "Failed to update booking",
		})
		return
	}

	// Determine new time range for conflict checking
	newStartsAt := currentBooking.StartsAt
	newEndsAt := currentBooking.EndsAt
	if req.StartsAt != nil {
		newStartsAt = *req.StartsAt
	}
	if req.EndsAt != nil {
		newEndsAt = *req.EndsAt
	}

	// Check for conflicts if time changed (excluding this booking)
	if req.StartsAt != nil || req.EndsAt != nil {
		var conflictCount int
		err = tx.QueryRow(`
			SELECT COUNT(*)
			FROM bookings
			WHERE facility_id = $1 AND org_id = $2 AND id != $3
			  AND status IN ('PENDING', 'CONFIRMED')
			  AND (starts_at, ends_at) OVERLAPS ($4, $5)
		`, currentBooking.FacilityID, orgID, bookingID, newStartsAt, newEndsAt).Scan(&conflictCount)

		if err != nil {
			h.logger.Error("Failed to check for conflicts", zap.Error(err))
			c.JSON(http.StatusInternalServerError, models.ErrorResponse{
				Code:    "DATABASE_ERROR",
				Message: "Failed to update booking",
			})
			return
		}

		if conflictCount > 0 {
			c.JSON(http.StatusConflict, models.ErrorResponse{
				Code:    "BOOKING_CONFLICT",
				Message: "Facility is already booked during the requested time period",
			})
			return
		}
	}

	// Build dynamic update query
	query := `UPDATE bookings SET updated_at = NOW()`
	args := []interface{}{}
	argCount := 0

	if req.Title != nil {
		argCount++
		query += `, title = $` + strconv.Itoa(argCount)
		args = append(args, *req.Title)
	}
	if req.Description != nil {
		argCount++
		query += `, description = $` + strconv.Itoa(argCount)
		args = append(args, *req.Description)
	}
	if req.StartsAt != nil {
		argCount++
		query += `, starts_at = $` + strconv.Itoa(argCount)
		args = append(args, *req.StartsAt)
	}
	if req.EndsAt != nil {
		argCount++
		query += `, ends_at = $` + strconv.Itoa(argCount)
		args = append(args, *req.EndsAt)
	}
	if req.Status != nil {
		argCount++
		query += `, status = $` + strconv.Itoa(argCount)
		args = append(args, *req.Status)
	}

	// Add WHERE clause
	argCount++
	query += ` WHERE id = $` + strconv.Itoa(argCount)
	args = append(args, bookingID)
	argCount++
	query += ` AND org_id = $` + strconv.Itoa(argCount)
	args = append(args, orgID)

	// Add RETURNING clause
	query += ` RETURNING id, org_id, facility_id, program_id, title, description,
	           starts_at, ends_at, status, created_by, created_at, updated_at`

	var booking models.Booking
	err = tx.QueryRow(query, args...).Scan(
		&booking.ID, &booking.OrgID, &booking.FacilityID, &booking.ProgramID,
		&booking.Title, &booking.Description, &booking.StartsAt, &booking.EndsAt,
		&booking.Status, &booking.CreatedBy, &booking.CreatedAt, &booking.UpdatedAt,
	)

	if err != nil {
		h.logger.Error("Failed to update booking", zap.Error(err))
		c.JSON(http.StatusInternalServerError, models.ErrorResponse{
			Code:    "DATABASE_ERROR",
			Message: "Failed to update booking",
		})
		return
	}

	// Commit transaction
	if err = tx.Commit(); err != nil {
		h.logger.Error("Failed to commit transaction", zap.Error(err))
		c.JSON(http.StatusInternalServerError, models.ErrorResponse{
			Code:    "DATABASE_ERROR",
			Message: "Failed to update booking",
		})
		return
	}

	h.logger.Info("Booking updated",
		zap.String("booking_id", booking.ID.String()),
	)

	c.JSON(http.StatusOK, models.SuccessResponse{
		Data:    booking,
		Message: "Booking updated successfully",
	})
}

// Cancel cancels a booking
func (h *BookingHandler) Cancel(c *gin.Context) {
	orgID, exists := c.Get("org_id")
	if !exists {
		c.JSON(http.StatusBadRequest, models.ErrorResponse{
			Code:    "ORG_ID_MISSING",
			Message: "Organization ID is required",
		})
		return
	}

	bookingID := c.Param("id")
	if _, err := uuid.Parse(bookingID); err != nil {
		c.JSON(http.StatusBadRequest, models.ErrorResponse{
			Code:    "INVALID_ID",
			Message: "Invalid booking ID format",
		})
		return
	}

	result, err := h.db.Exec(`
		UPDATE bookings
		SET status = 'CANCELLED', updated_at = NOW()
		WHERE id = $1 AND org_id = $2 AND status != 'CANCELLED'
	`, bookingID, orgID)

	if err != nil {
		h.logger.Error("Failed to cancel booking", zap.Error(err))
		c.JSON(http.StatusInternalServerError, models.ErrorResponse{
			Code:    "DATABASE_ERROR",
			Message: "Failed to cancel booking",
		})
		return
	}

	rowsAffected, _ := result.RowsAffected()
	if rowsAffected == 0 {
		c.JSON(http.StatusNotFound, models.ErrorResponse{
			Code:    "BOOKING_NOT_FOUND",
			Message: "Booking not found or already cancelled",
		})
		return
	}

	h.logger.Info("Booking cancelled",
		zap.String("booking_id", bookingID),
	)

	c.JSON(http.StatusOK, models.SuccessResponse{
		Message: "Booking cancelled successfully",
	})
}
