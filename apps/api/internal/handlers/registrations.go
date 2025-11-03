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

// RegistrationHandler handles registration operations
type RegistrationHandler struct {
	db     *sql.DB
	logger *zap.Logger
}

func NewRegistrationHandler(db *sql.DB, logger *zap.Logger) *RegistrationHandler {
	return &RegistrationHandler{db: db, logger: logger}
}

// CreateRegistrationRequest represents the request body for creating a registration
type CreateRegistrationRequest struct {
	ProgramID     string  `json:"program_id" binding:"required,uuid"`
	ParticipantID string  `json:"participant_id" binding:"required,uuid"`
	Notes         *string `json:"notes"`
}

// UpdateRegistrationRequest represents the request body for updating a registration
type UpdateRegistrationRequest struct {
	Notes *string `json:"notes"`
}

// List retrieves registrations with pagination and filtering
func (h *RegistrationHandler) List(c *gin.Context) {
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
	programID := c.Query("program_id")
	participantID := c.Query("participant_id")
	status := c.Query("status")

	// Build query
	query := `
		SELECT r.id, r.org_id, r.program_id, r.participant_id, r.status,
		       r.registered_at, r.cancelled_at, r.notes, r.created_at, r.updated_at,
		       p.title as program_title, pt.first_name as participant_first_name,
		       pt.last_name as participant_last_name
		FROM registrations r
		JOIN programs p ON r.program_id = p.id
		JOIN participants pt ON r.participant_id = pt.id
		WHERE r.org_id = $1
	`
	countQuery := `SELECT COUNT(*) FROM registrations WHERE org_id = $1`
	args := []interface{}{orgID}
	argCount := 1

	if programID != "" {
		argCount++
		query += ` AND r.program_id = $` + strconv.Itoa(argCount)
		countQuery += ` AND program_id = $` + strconv.Itoa(argCount)
		args = append(args, programID)
	}

	if participantID != "" {
		argCount++
		query += ` AND r.participant_id = $` + strconv.Itoa(argCount)
		countQuery += ` AND participant_id = $` + strconv.Itoa(argCount)
		args = append(args, participantID)
	}

	if status != "" {
		argCount++
		query += ` AND r.status = $` + strconv.Itoa(argCount)
		countQuery += ` AND status = $` + strconv.Itoa(argCount)
		args = append(args, status)
	}

	// Get total count
	var totalItems int64
	err := h.db.QueryRow(countQuery, args...).Scan(&totalItems)
	if err != nil {
		h.logger.Error("Failed to count registrations", zap.Error(err))
		c.JSON(http.StatusInternalServerError, models.ErrorResponse{
			Code:    "DATABASE_ERROR",
			Message: "Failed to retrieve registrations",
		})
		return
	}

	// Add ordering and pagination
	query += ` ORDER BY r.registered_at DESC LIMIT $` + strconv.Itoa(argCount+1) + ` OFFSET $` + strconv.Itoa(argCount+2)
	args = append(args, limit, offset)

	rows, err := h.db.Query(query, args...)
	if err != nil {
		h.logger.Error("Failed to query registrations", zap.Error(err))
		c.JSON(http.StatusInternalServerError, models.ErrorResponse{
			Code:    "DATABASE_ERROR",
			Message: "Failed to retrieve registrations",
		})
		return
	}
	defer rows.Close()

	type RegistrationWithDetails struct {
		models.Registration
		ProgramTitle          string `json:"program_title"`
		ParticipantFirstName  string `json:"participant_first_name"`
		ParticipantLastName   string `json:"participant_last_name"`
	}

	registrations := []RegistrationWithDetails{}
	for rows.Next() {
		var r RegistrationWithDetails
		err := rows.Scan(
			&r.ID, &r.OrgID, &r.ProgramID, &r.ParticipantID, &r.Status,
			&r.RegisteredAt, &r.CancelledAt, &r.Notes, &r.CreatedAt, &r.UpdatedAt,
			&r.ProgramTitle, &r.ParticipantFirstName, &r.ParticipantLastName,
		)
		if err != nil {
			h.logger.Error("Failed to scan registration", zap.Error(err))
			continue
		}
		registrations = append(registrations, r)
	}

	totalPages := int((totalItems + int64(limit) - 1) / int64(limit))

	c.JSON(http.StatusOK, models.SuccessResponse{
		Data: registrations,
		Meta: models.PaginationMeta{
			Page:       page,
			Limit:      limit,
			TotalItems: totalItems,
			TotalPages: totalPages,
		},
	})
}

// Create creates a new registration with capacity checking
func (h *RegistrationHandler) Create(c *gin.Context) {
	orgID, exists := c.Get("org_id")
	if !exists {
		c.JSON(http.StatusBadRequest, models.ErrorResponse{
			Code:    "ORG_ID_MISSING",
			Message: "Organization ID is required",
		})
		return
	}

	var req CreateRegistrationRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, models.ErrorResponse{
			Code:    "INVALID_REQUEST",
			Message: "Invalid request body: " + err.Error(),
		})
		return
	}

	// Start transaction for atomic capacity checking
	tx, err := h.db.Begin()
	if err != nil {
		h.logger.Error("Failed to begin transaction", zap.Error(err))
		c.JSON(http.StatusInternalServerError, models.ErrorResponse{
			Code:    "DATABASE_ERROR",
			Message: "Failed to create registration",
		})
		return
	}
	defer tx.Rollback()

	// Verify program exists and get details
	var program models.Program
	err = tx.QueryRow(`
		SELECT id, org_id, title, capacity, min_age, max_age, registration_opens,
		       registration_closes, waitlist_enabled, active
		FROM programs
		WHERE id = $1 AND org_id = $2 FOR UPDATE
	`, req.ProgramID, orgID).Scan(
		&program.ID, &program.OrgID, &program.Title, &program.Capacity,
		&program.MinAge, &program.MaxAge, &program.RegistrationOpens,
		&program.RegistrationCloses, &program.WaitlistEnabled, &program.Active,
	)

	if err == sql.ErrNoRows {
		c.JSON(http.StatusNotFound, models.ErrorResponse{
			Code:    "PROGRAM_NOT_FOUND",
			Message: "Program not found",
		})
		return
	}

	if err != nil {
		h.logger.Error("Failed to get program", zap.Error(err))
		c.JSON(http.StatusInternalServerError, models.ErrorResponse{
			Code:    "DATABASE_ERROR",
			Message: "Failed to create registration",
		})
		return
	}

	// Check if program is active
	if !program.Active {
		c.JSON(http.StatusBadRequest, models.ErrorResponse{
			Code:    "PROGRAM_INACTIVE",
			Message: "Program is not accepting registrations",
		})
		return
	}

	// Check registration window
	now := time.Now()
	if program.RegistrationOpens != nil && now.Before(*program.RegistrationOpens) {
		c.JSON(http.StatusBadRequest, models.ErrorResponse{
			Code:    "REGISTRATION_NOT_OPEN",
			Message: "Registration has not opened yet",
			Meta: map[string]interface{}{
				"opens_at": program.RegistrationOpens,
			},
		})
		return
	}

	if program.RegistrationCloses != nil && now.After(*program.RegistrationCloses) {
		c.JSON(http.StatusBadRequest, models.ErrorResponse{
			Code:    "REGISTRATION_CLOSED",
			Message: "Registration has closed",
			Meta: map[string]interface{}{
				"closed_at": program.RegistrationCloses,
			},
		})
		return
	}

	// Verify participant exists and get age
	var participant models.Participant
	err = tx.QueryRow(`
		SELECT id, org_id, first_name, last_name, dob
		FROM participants
		WHERE id = $1 AND org_id = $2
	`, req.ParticipantID, orgID).Scan(
		&participant.ID, &participant.OrgID, &participant.FirstName,
		&participant.LastName, &participant.DOB,
	)

	if err == sql.ErrNoRows {
		c.JSON(http.StatusNotFound, models.ErrorResponse{
			Code:    "PARTICIPANT_NOT_FOUND",
			Message: "Participant not found",
		})
		return
	}

	if err != nil {
		h.logger.Error("Failed to get participant", zap.Error(err))
		c.JSON(http.StatusInternalServerError, models.ErrorResponse{
			Code:    "DATABASE_ERROR",
			Message: "Failed to create registration",
		})
		return
	}

	// Check age eligibility
	if participant.DOB != nil && (program.MinAge != nil || program.MaxAge != nil) {
		age := calculateAge(*participant.DOB, now)

		if program.MinAge != nil && age < *program.MinAge {
			c.JSON(http.StatusBadRequest, models.ErrorResponse{
				Code:    "AGE_BELOW_MINIMUM",
				Message: "Participant does not meet minimum age requirement",
				Meta: map[string]interface{}{
					"participant_age": age,
					"minimum_age":     *program.MinAge,
				},
			})
			return
		}

		if program.MaxAge != nil && age > *program.MaxAge {
			c.JSON(http.StatusBadRequest, models.ErrorResponse{
				Code:    "AGE_ABOVE_MAXIMUM",
				Message: "Participant exceeds maximum age requirement",
				Meta: map[string]interface{}{
					"participant_age": age,
					"maximum_age":     *program.MaxAge,
				},
			})
			return
		}
	}

	// Check for duplicate registration
	var existingID uuid.UUID
	err = tx.QueryRow(`
		SELECT id FROM registrations
		WHERE program_id = $1 AND participant_id = $2 AND org_id = $3
		  AND status IN ('ACTIVE', 'WAITLIST')
	`, req.ProgramID, req.ParticipantID, orgID).Scan(&existingID)

	if err == nil {
		c.JSON(http.StatusConflict, models.ErrorResponse{
			Code:    "ALREADY_REGISTERED",
			Message: "Participant is already registered for this program",
			Meta: map[string]interface{}{
				"existing_registration_id": existingID,
			},
		})
		return
	}

	// Determine registration status based on capacity
	status := models.RegistrationActive
	var activeCount int

	if program.Capacity != nil {
		err = tx.QueryRow(`
			SELECT COUNT(*) FROM registrations
			WHERE program_id = $1 AND org_id = $2 AND status = 'ACTIVE'
		`, req.ProgramID, orgID).Scan(&activeCount)

		if err != nil {
			h.logger.Error("Failed to count active registrations", zap.Error(err))
			c.JSON(http.StatusInternalServerError, models.ErrorResponse{
				Code:    "DATABASE_ERROR",
				Message: "Failed to create registration",
			})
			return
		}

		// If at or over capacity, place on waitlist (if enabled)
		if activeCount >= *program.Capacity {
			if program.WaitlistEnabled {
				status = models.RegistrationWaitlist
			} else {
				c.JSON(http.StatusConflict, models.ErrorResponse{
					Code:    "PROGRAM_FULL",
					Message: "Program is at full capacity and waitlist is not enabled",
					Meta: map[string]interface{}{
						"capacity":       *program.Capacity,
						"active_count":   activeCount,
						"spots_left":     0,
					},
				})
				return
			}
		}
	}

	// Create registration
	var registration models.Registration
	err = tx.QueryRow(`
		INSERT INTO registrations (
			org_id, program_id, participant_id, status, registered_at, notes
		) VALUES ($1, $2, $3, $4, NOW(), $5)
		RETURNING id, org_id, program_id, participant_id, status, registered_at,
		          cancelled_at, notes, created_at, updated_at
	`, orgID, req.ProgramID, req.ParticipantID, status, req.Notes).Scan(
		&registration.ID, &registration.OrgID, &registration.ProgramID,
		&registration.ParticipantID, &registration.Status, &registration.RegisteredAt,
		&registration.CancelledAt, &registration.Notes, &registration.CreatedAt,
		&registration.UpdatedAt,
	)

	if err != nil {
		h.logger.Error("Failed to create registration", zap.Error(err))
		c.JSON(http.StatusInternalServerError, models.ErrorResponse{
			Code:    "DATABASE_ERROR",
			Message: "Failed to create registration",
		})
		return
	}

	// Commit transaction
	if err = tx.Commit(); err != nil {
		h.logger.Error("Failed to commit transaction", zap.Error(err))
		c.JSON(http.StatusInternalServerError, models.ErrorResponse{
			Code:    "DATABASE_ERROR",
			Message: "Failed to create registration",
		})
		return
	}

	h.logger.Info("Registration created",
		zap.String("registration_id", registration.ID.String()),
		zap.String("program_id", req.ProgramID),
		zap.String("status", string(registration.Status)),
	)

	// Calculate spots left for response
	var spotsLeft *int
	if program.Capacity != nil && status == models.RegistrationActive {
		spots := *program.Capacity - (activeCount + 1)
		spotsLeft = &spots
	}

	responseMsg := "Registration created successfully"
	if status == models.RegistrationWaitlist {
		responseMsg = "Registration created on waitlist - program is at capacity"
	}

	c.JSON(http.StatusCreated, models.SuccessResponse{
		Data:    registration,
		Message: responseMsg,
		Meta: map[string]interface{}{
			"spots_left": spotsLeft,
		},
	})
}

// Get retrieves a single registration by ID
func (h *RegistrationHandler) Get(c *gin.Context) {
	orgID, exists := c.Get("org_id")
	if !exists {
		c.JSON(http.StatusBadRequest, models.ErrorResponse{
			Code:    "ORG_ID_MISSING",
			Message: "Organization ID is required",
		})
		return
	}

	registrationID := c.Param("id")
	if _, err := uuid.Parse(registrationID); err != nil {
		c.JSON(http.StatusBadRequest, models.ErrorResponse{
			Code:    "INVALID_ID",
			Message: "Invalid registration ID format",
		})
		return
	}

	var registration models.Registration
	err := h.db.QueryRow(`
		SELECT id, org_id, program_id, participant_id, status, registered_at,
		       cancelled_at, notes, created_at, updated_at
		FROM registrations
		WHERE id = $1 AND org_id = $2
	`, registrationID, orgID).Scan(
		&registration.ID, &registration.OrgID, &registration.ProgramID,
		&registration.ParticipantID, &registration.Status, &registration.RegisteredAt,
		&registration.CancelledAt, &registration.Notes, &registration.CreatedAt,
		&registration.UpdatedAt,
	)

	if err == sql.ErrNoRows {
		c.JSON(http.StatusNotFound, models.ErrorResponse{
			Code:    "REGISTRATION_NOT_FOUND",
			Message: "Registration not found",
		})
		return
	}

	if err != nil {
		h.logger.Error("Failed to get registration", zap.Error(err))
		c.JSON(http.StatusInternalServerError, models.ErrorResponse{
			Code:    "DATABASE_ERROR",
			Message: "Failed to retrieve registration",
		})
		return
	}

	c.JSON(http.StatusOK, models.SuccessResponse{
		Data: registration,
	})
}

// Update updates a registration
func (h *RegistrationHandler) Update(c *gin.Context) {
	orgID, exists := c.Get("org_id")
	if !exists {
		c.JSON(http.StatusBadRequest, models.ErrorResponse{
			Code:    "ORG_ID_MISSING",
			Message: "Organization ID is required",
		})
		return
	}

	registrationID := c.Param("id")
	if _, err := uuid.Parse(registrationID); err != nil {
		c.JSON(http.StatusBadRequest, models.ErrorResponse{
			Code:    "INVALID_ID",
			Message: "Invalid registration ID format",
		})
		return
	}

	var req UpdateRegistrationRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, models.ErrorResponse{
			Code:    "INVALID_REQUEST",
			Message: "Invalid request body: " + err.Error(),
		})
		return
	}

	var registration models.Registration
	err := h.db.QueryRow(`
		UPDATE registrations
		SET notes = $1, updated_at = NOW()
		WHERE id = $2 AND org_id = $3
		RETURNING id, org_id, program_id, participant_id, status, registered_at,
		          cancelled_at, notes, created_at, updated_at
	`, req.Notes, registrationID, orgID).Scan(
		&registration.ID, &registration.OrgID, &registration.ProgramID,
		&registration.ParticipantID, &registration.Status, &registration.RegisteredAt,
		&registration.CancelledAt, &registration.Notes, &registration.CreatedAt,
		&registration.UpdatedAt,
	)

	if err == sql.ErrNoRows {
		c.JSON(http.StatusNotFound, models.ErrorResponse{
			Code:    "REGISTRATION_NOT_FOUND",
			Message: "Registration not found",
		})
		return
	}

	if err != nil {
		h.logger.Error("Failed to update registration", zap.Error(err))
		c.JSON(http.StatusInternalServerError, models.ErrorResponse{
			Code:    "DATABASE_ERROR",
			Message: "Failed to update registration",
		})
		return
	}

	c.JSON(http.StatusOK, models.SuccessResponse{
		Data:    registration,
		Message: "Registration updated successfully",
	})
}

// Cancel cancels a registration and promotes waitlist if applicable
func (h *RegistrationHandler) Cancel(c *gin.Context) {
	orgID, exists := c.Get("org_id")
	if !exists {
		c.JSON(http.StatusBadRequest, models.ErrorResponse{
			Code:    "ORG_ID_MISSING",
			Message: "Organization ID is required",
		})
		return
	}

	registrationID := c.Param("id")
	if _, err := uuid.Parse(registrationID); err != nil {
		c.JSON(http.StatusBadRequest, models.ErrorResponse{
			Code:    "INVALID_ID",
			Message: "Invalid registration ID format",
		})
		return
	}

	// Start transaction
	tx, err := h.db.Begin()
	if err != nil {
		h.logger.Error("Failed to begin transaction", zap.Error(err))
		c.JSON(http.StatusInternalServerError, models.ErrorResponse{
			Code:    "DATABASE_ERROR",
			Message: "Failed to cancel registration",
		})
		return
	}
	defer tx.Rollback()

	// Get current registration
	var registration models.Registration
	err = tx.QueryRow(`
		SELECT id, org_id, program_id, participant_id, status
		FROM registrations
		WHERE id = $1 AND org_id = $2 FOR UPDATE
	`, registrationID, orgID).Scan(
		&registration.ID, &registration.OrgID, &registration.ProgramID,
		&registration.ParticipantID, &registration.Status,
	)

	if err == sql.ErrNoRows {
		c.JSON(http.StatusNotFound, models.ErrorResponse{
			Code:    "REGISTRATION_NOT_FOUND",
			Message: "Registration not found",
		})
		return
	}

	if err != nil {
		h.logger.Error("Failed to get registration", zap.Error(err))
		c.JSON(http.StatusInternalServerError, models.ErrorResponse{
			Code:    "DATABASE_ERROR",
			Message: "Failed to cancel registration",
		})
		return
	}

	// Check if already cancelled
	if registration.Status == models.RegistrationCancelled ||
		registration.Status == models.RegistrationRefunded {
		c.JSON(http.StatusBadRequest, models.ErrorResponse{
			Code:    "ALREADY_CANCELLED",
			Message: "Registration is already cancelled",
		})
		return
	}

	// Cancel the registration
	_, err = tx.Exec(`
		UPDATE registrations
		SET status = 'CANCELLED', cancelled_at = NOW(), updated_at = NOW()
		WHERE id = $1 AND org_id = $2
	`, registrationID, orgID)

	if err != nil {
		h.logger.Error("Failed to cancel registration", zap.Error(err))
		c.JSON(http.StatusInternalServerError, models.ErrorResponse{
			Code:    "DATABASE_ERROR",
			Message: "Failed to cancel registration",
		})
		return
	}

	// If this was an ACTIVE registration, promote someone from waitlist
	var promotedRegistrationID *uuid.UUID
	if registration.Status == models.RegistrationActive {
		var promotedID uuid.UUID
		err = tx.QueryRow(`
			UPDATE registrations
			SET status = 'ACTIVE', updated_at = NOW()
			WHERE id = (
				SELECT id FROM registrations
				WHERE program_id = $1 AND org_id = $2 AND status = 'WAITLIST'
				ORDER BY registered_at ASC
				LIMIT 1
			)
			RETURNING id
		`, registration.ProgramID, orgID).Scan(&promotedID)

		if err == nil {
			promotedRegistrationID = &promotedID
			h.logger.Info("Promoted waitlist registration",
				zap.String("registration_id", promotedID.String()),
				zap.String("program_id", registration.ProgramID.String()),
			)
		} else if err != sql.ErrNoRows {
			// Log the error but don't fail the cancellation
			h.logger.Error("Failed to promote waitlist", zap.Error(err))
		}
	}

	// Commit transaction
	if err = tx.Commit(); err != nil {
		h.logger.Error("Failed to commit transaction", zap.Error(err))
		c.JSON(http.StatusInternalServerError, models.ErrorResponse{
			Code:    "DATABASE_ERROR",
			Message: "Failed to cancel registration",
		})
		return
	}

	h.logger.Info("Registration cancelled",
		zap.String("registration_id", registrationID),
		zap.String("program_id", registration.ProgramID.String()),
	)

	response := gin.H{
		"message": "Registration cancelled successfully",
	}

	if promotedRegistrationID != nil {
		response["waitlist_promoted"] = true
		response["promoted_registration_id"] = promotedRegistrationID.String()
	}

	c.JSON(http.StatusOK, response)
}

// calculateAge calculates age in years from date of birth
func calculateAge(dob time.Time, referenceDate time.Time) int {
	age := referenceDate.Year() - dob.Year()
	if referenceDate.YearDay() < dob.YearDay() {
		age--
	}
	return age
}
