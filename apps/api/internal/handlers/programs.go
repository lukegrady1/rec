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

// ProgramHandler handles program operations
type ProgramHandler struct {
	db     *sql.DB
	logger *zap.Logger
}

func NewProgramHandler(db *sql.DB, logger *zap.Logger) *ProgramHandler {
	return &ProgramHandler{db: db, logger: logger}
}

// CreateProgramRequest represents the request body for creating a program
type CreateProgramRequest struct {
	Title              string     `json:"title" binding:"required,min=3,max=200"`
	Description        *string    `json:"description"`
	Season             *string    `json:"season"`
	SportType          *string    `json:"sport_type"`
	MinAge             *int       `json:"min_age"`
	MaxAge             *int       `json:"max_age"`
	Capacity           *int       `json:"capacity"`
	PriceCents         int        `json:"price_cents" binding:"gte=0"`
	RegistrationOpens  *time.Time `json:"registration_opens"`
	RegistrationCloses *time.Time `json:"registration_closes"`
	StartDate          *time.Time `json:"start_date"`
	EndDate            *time.Time `json:"end_date"`
	WaitlistEnabled    bool       `json:"waitlist_enabled"`
	Active             bool       `json:"active"`
}

// UpdateProgramRequest represents the request body for updating a program
type UpdateProgramRequest struct {
	Title              *string    `json:"title" binding:"omitempty,min=3,max=200"`
	Description        *string    `json:"description"`
	Season             *string    `json:"season"`
	SportType          *string    `json:"sport_type"`
	MinAge             *int       `json:"min_age"`
	MaxAge             *int       `json:"max_age"`
	Capacity           *int       `json:"capacity"`
	PriceCents         *int       `json:"price_cents" binding:"omitempty,gte=0"`
	RegistrationOpens  *time.Time `json:"registration_opens"`
	RegistrationCloses *time.Time `json:"registration_closes"`
	StartDate          *time.Time `json:"start_date"`
	EndDate            *time.Time `json:"end_date"`
	WaitlistEnabled    *bool      `json:"waitlist_enabled"`
	Active             *bool      `json:"active"`
}

// List retrieves programs with pagination and filtering
func (h *ProgramHandler) List(c *gin.Context) {
	orgID, exists := c.Get("org_id")
	if !exists {
		c.JSON(http.StatusBadRequest, models.ErrorResponse{
			Code:    "ORG_ID_MISSING",
			Message: "Organization ID is required",
		})
		return
	}

	// Pagination parameters
	page, _ := strconv.Atoi(c.DefaultQuery("page", "1"))
	limit, _ := strconv.Atoi(c.DefaultQuery("limit", "20"))
	if page < 1 {
		page = 1
	}
	if limit < 1 || limit > 100 {
		limit = 20
	}
	offset := (page - 1) * limit

	// Filter parameters
	season := c.Query("season")
	sportType := c.Query("sport_type")
	activeOnly := c.DefaultQuery("active", "true") == "true"

	// Build query
	query := `
		SELECT id, org_id, title, description, season, sport_type, min_age, max_age,
		       capacity, price_cents, registration_opens, registration_closes,
		       start_date, end_date, waitlist_enabled, active, created_at, updated_at
		FROM programs
		WHERE org_id = $1
	`
	countQuery := `SELECT COUNT(*) FROM programs WHERE org_id = $1`
	args := []interface{}{orgID}
	argCount := 1

	if activeOnly {
		argCount++
		query += ` AND active = $` + strconv.Itoa(argCount)
		countQuery += ` AND active = $` + strconv.Itoa(argCount)
		args = append(args, true)
	}

	if season != "" {
		argCount++
		query += ` AND season = $` + strconv.Itoa(argCount)
		countQuery += ` AND season = $` + strconv.Itoa(argCount)
		args = append(args, season)
	}

	if sportType != "" {
		argCount++
		query += ` AND sport_type = $` + strconv.Itoa(argCount)
		countQuery += ` AND sport_type = $` + strconv.Itoa(argCount)
		args = append(args, sportType)
	}

	// Get total count
	var totalItems int64
	err := h.db.QueryRow(countQuery, args...).Scan(&totalItems)
	if err != nil {
		h.logger.Error("Failed to count programs", zap.Error(err))
		c.JSON(http.StatusInternalServerError, models.ErrorResponse{
			Code:    "DATABASE_ERROR",
			Message: "Failed to retrieve programs",
		})
		return
	}

	// Add ordering and pagination
	query += ` ORDER BY created_at DESC LIMIT $` + strconv.Itoa(argCount+1) + ` OFFSET $` + strconv.Itoa(argCount+2)
	args = append(args, limit, offset)

	// Execute query
	rows, err := h.db.Query(query, args...)
	if err != nil {
		h.logger.Error("Failed to query programs", zap.Error(err))
		c.JSON(http.StatusInternalServerError, models.ErrorResponse{
			Code:    "DATABASE_ERROR",
			Message: "Failed to retrieve programs",
		})
		return
	}
	defer rows.Close()

	programs := []models.Program{}
	for rows.Next() {
		var p models.Program
		err := rows.Scan(
			&p.ID, &p.OrgID, &p.Title, &p.Description, &p.Season, &p.SportType,
			&p.MinAge, &p.MaxAge, &p.Capacity, &p.PriceCents,
			&p.RegistrationOpens, &p.RegistrationCloses,
			&p.StartDate, &p.EndDate, &p.WaitlistEnabled, &p.Active,
			&p.CreatedAt, &p.UpdatedAt,
		)
		if err != nil {
			h.logger.Error("Failed to scan program", zap.Error(err))
			continue
		}
		programs = append(programs, p)
	}

	totalPages := int((totalItems + int64(limit) - 1) / int64(limit))

	c.JSON(http.StatusOK, models.SuccessResponse{
		Data: programs,
		Meta: models.PaginationMeta{
			Page:       page,
			Limit:      limit,
			TotalItems: totalItems,
			TotalPages: totalPages,
		},
	})
}

// Create creates a new program
func (h *ProgramHandler) Create(c *gin.Context) {
	orgID, exists := c.Get("org_id")
	if !exists {
		c.JSON(http.StatusBadRequest, models.ErrorResponse{
			Code:    "ORG_ID_MISSING",
			Message: "Organization ID is required",
		})
		return
	}

	var req CreateProgramRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, models.ErrorResponse{
			Code:    "INVALID_REQUEST",
			Message: "Invalid request body: " + err.Error(),
		})
		return
	}

	// Validate age range if both provided
	if req.MinAge != nil && req.MaxAge != nil && *req.MinAge > *req.MaxAge {
		c.JSON(http.StatusBadRequest, models.ErrorResponse{
			Code:    "INVALID_AGE_RANGE",
			Message: "Minimum age cannot be greater than maximum age",
		})
		return
	}

	// Validate registration dates
	if req.RegistrationOpens != nil && req.RegistrationCloses != nil &&
		req.RegistrationOpens.After(*req.RegistrationCloses) {
		c.JSON(http.StatusBadRequest, models.ErrorResponse{
			Code:    "INVALID_DATE_RANGE",
			Message: "Registration opening date must be before closing date",
		})
		return
	}

	// Validate program dates
	if req.StartDate != nil && req.EndDate != nil && req.StartDate.After(*req.EndDate) {
		c.JSON(http.StatusBadRequest, models.ErrorResponse{
			Code:    "INVALID_DATE_RANGE",
			Message: "Start date must be before end date",
		})
		return
	}

	// Insert program
	var program models.Program
	err := h.db.QueryRow(`
		INSERT INTO programs (
			org_id, title, description, season, sport_type, min_age, max_age,
			capacity, price_cents, registration_opens, registration_closes,
			start_date, end_date, waitlist_enabled, active
		) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15)
		RETURNING id, org_id, title, description, season, sport_type, min_age, max_age,
		          capacity, price_cents, registration_opens, registration_closes,
		          start_date, end_date, waitlist_enabled, active, created_at, updated_at
	`, orgID, req.Title, req.Description, req.Season, req.SportType, req.MinAge, req.MaxAge,
		req.Capacity, req.PriceCents, req.RegistrationOpens, req.RegistrationCloses,
		req.StartDate, req.EndDate, req.WaitlistEnabled, req.Active).Scan(
		&program.ID, &program.OrgID, &program.Title, &program.Description, &program.Season,
		&program.SportType, &program.MinAge, &program.MaxAge, &program.Capacity,
		&program.PriceCents, &program.RegistrationOpens, &program.RegistrationCloses,
		&program.StartDate, &program.EndDate, &program.WaitlistEnabled, &program.Active,
		&program.CreatedAt, &program.UpdatedAt,
	)

	if err != nil {
		h.logger.Error("Failed to create program", zap.Error(err))
		c.JSON(http.StatusInternalServerError, models.ErrorResponse{
			Code:    "DATABASE_ERROR",
			Message: "Failed to create program",
		})
		return
	}

	h.logger.Info("Program created",
		zap.String("program_id", program.ID.String()),
		zap.String("org_id", orgID.(uuid.UUID).String()),
	)

	c.JSON(http.StatusCreated, models.SuccessResponse{
		Data:    program,
		Message: "Program created successfully",
	})
}

// Get retrieves a single program by ID
func (h *ProgramHandler) Get(c *gin.Context) {
	orgID, exists := c.Get("org_id")
	if !exists {
		c.JSON(http.StatusBadRequest, models.ErrorResponse{
			Code:    "ORG_ID_MISSING",
			Message: "Organization ID is required",
		})
		return
	}

	programID := c.Param("id")
	if _, err := uuid.Parse(programID); err != nil {
		c.JSON(http.StatusBadRequest, models.ErrorResponse{
			Code:    "INVALID_ID",
			Message: "Invalid program ID format",
		})
		return
	}

	var program models.Program
	err := h.db.QueryRow(`
		SELECT id, org_id, title, description, season, sport_type, min_age, max_age,
		       capacity, price_cents, registration_opens, registration_closes,
		       start_date, end_date, waitlist_enabled, active, created_at, updated_at
		FROM programs
		WHERE id = $1 AND org_id = $2
	`, programID, orgID).Scan(
		&program.ID, &program.OrgID, &program.Title, &program.Description, &program.Season,
		&program.SportType, &program.MinAge, &program.MaxAge, &program.Capacity,
		&program.PriceCents, &program.RegistrationOpens, &program.RegistrationCloses,
		&program.StartDate, &program.EndDate, &program.WaitlistEnabled, &program.Active,
		&program.CreatedAt, &program.UpdatedAt,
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
			Message: "Failed to retrieve program",
		})
		return
	}

	// Get enrollment stats
	var enrollmentStats struct {
		TotalActive   int `json:"total_active"`
		TotalWaitlist int `json:"total_waitlist"`
		SpotsLeft     int `json:"spots_left"`
	}

	h.db.QueryRow(`
		SELECT
			COUNT(*) FILTER (WHERE status = 'ACTIVE') as total_active,
			COUNT(*) FILTER (WHERE status = 'WAITLIST') as total_waitlist
		FROM registrations
		WHERE program_id = $1 AND org_id = $2
	`, programID, orgID).Scan(&enrollmentStats.TotalActive, &enrollmentStats.TotalWaitlist)

	if program.Capacity != nil {
		enrollmentStats.SpotsLeft = *program.Capacity - enrollmentStats.TotalActive
		if enrollmentStats.SpotsLeft < 0 {
			enrollmentStats.SpotsLeft = 0
		}
	}

	c.JSON(http.StatusOK, models.SuccessResponse{
		Data: program,
		Meta: enrollmentStats,
	})
}

// Update updates an existing program
func (h *ProgramHandler) Update(c *gin.Context) {
	orgID, exists := c.Get("org_id")
	if !exists {
		c.JSON(http.StatusBadRequest, models.ErrorResponse{
			Code:    "ORG_ID_MISSING",
			Message: "Organization ID is required",
		})
		return
	}

	programID := c.Param("id")
	if _, err := uuid.Parse(programID); err != nil {
		c.JSON(http.StatusBadRequest, models.ErrorResponse{
			Code:    "INVALID_ID",
			Message: "Invalid program ID format",
		})
		return
	}

	var req UpdateProgramRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, models.ErrorResponse{
			Code:    "INVALID_REQUEST",
			Message: "Invalid request body: " + err.Error(),
		})
		return
	}

	// Check if program exists
	var exists2 bool
	err := h.db.QueryRow(`SELECT EXISTS(SELECT 1 FROM programs WHERE id = $1 AND org_id = $2)`,
		programID, orgID).Scan(&exists2)
	if err != nil || !exists2 {
		c.JSON(http.StatusNotFound, models.ErrorResponse{
			Code:    "PROGRAM_NOT_FOUND",
			Message: "Program not found",
		})
		return
	}

	// Build dynamic update query
	query := `UPDATE programs SET updated_at = NOW()`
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
	if req.Season != nil {
		argCount++
		query += `, season = $` + strconv.Itoa(argCount)
		args = append(args, *req.Season)
	}
	if req.SportType != nil {
		argCount++
		query += `, sport_type = $` + strconv.Itoa(argCount)
		args = append(args, *req.SportType)
	}
	if req.MinAge != nil {
		argCount++
		query += `, min_age = $` + strconv.Itoa(argCount)
		args = append(args, *req.MinAge)
	}
	if req.MaxAge != nil {
		argCount++
		query += `, max_age = $` + strconv.Itoa(argCount)
		args = append(args, *req.MaxAge)
	}
	if req.Capacity != nil {
		argCount++
		query += `, capacity = $` + strconv.Itoa(argCount)
		args = append(args, *req.Capacity)
	}
	if req.PriceCents != nil {
		argCount++
		query += `, price_cents = $` + strconv.Itoa(argCount)
		args = append(args, *req.PriceCents)
	}
	if req.RegistrationOpens != nil {
		argCount++
		query += `, registration_opens = $` + strconv.Itoa(argCount)
		args = append(args, *req.RegistrationOpens)
	}
	if req.RegistrationCloses != nil {
		argCount++
		query += `, registration_closes = $` + strconv.Itoa(argCount)
		args = append(args, *req.RegistrationCloses)
	}
	if req.StartDate != nil {
		argCount++
		query += `, start_date = $` + strconv.Itoa(argCount)
		args = append(args, *req.StartDate)
	}
	if req.EndDate != nil {
		argCount++
		query += `, end_date = $` + strconv.Itoa(argCount)
		args = append(args, *req.EndDate)
	}
	if req.WaitlistEnabled != nil {
		argCount++
		query += `, waitlist_enabled = $` + strconv.Itoa(argCount)
		args = append(args, *req.WaitlistEnabled)
	}
	if req.Active != nil {
		argCount++
		query += `, active = $` + strconv.Itoa(argCount)
		args = append(args, *req.Active)
	}

	// Add WHERE clause
	argCount++
	query += ` WHERE id = $` + strconv.Itoa(argCount)
	args = append(args, programID)
	argCount++
	query += ` AND org_id = $` + strconv.Itoa(argCount)
	args = append(args, orgID)

	// Add RETURNING clause
	query += ` RETURNING id, org_id, title, description, season, sport_type, min_age, max_age,
	           capacity, price_cents, registration_opens, registration_closes,
	           start_date, end_date, waitlist_enabled, active, created_at, updated_at`

	var program models.Program
	err = h.db.QueryRow(query, args...).Scan(
		&program.ID, &program.OrgID, &program.Title, &program.Description, &program.Season,
		&program.SportType, &program.MinAge, &program.MaxAge, &program.Capacity,
		&program.PriceCents, &program.RegistrationOpens, &program.RegistrationCloses,
		&program.StartDate, &program.EndDate, &program.WaitlistEnabled, &program.Active,
		&program.CreatedAt, &program.UpdatedAt,
	)

	if err != nil {
		h.logger.Error("Failed to update program", zap.Error(err))
		c.JSON(http.StatusInternalServerError, models.ErrorResponse{
			Code:    "DATABASE_ERROR",
			Message: "Failed to update program",
		})
		return
	}

	h.logger.Info("Program updated",
		zap.String("program_id", program.ID.String()),
		zap.String("org_id", orgID.(uuid.UUID).String()),
	)

	c.JSON(http.StatusOK, models.SuccessResponse{
		Data:    program,
		Message: "Program updated successfully",
	})
}

// Delete soft deletes a program (sets active = false)
func (h *ProgramHandler) Delete(c *gin.Context) {
	orgID, exists := c.Get("org_id")
	if !exists {
		c.JSON(http.StatusBadRequest, models.ErrorResponse{
			Code:    "ORG_ID_MISSING",
			Message: "Organization ID is required",
		})
		return
	}

	programID := c.Param("id")
	if _, err := uuid.Parse(programID); err != nil {
		c.JSON(http.StatusBadRequest, models.ErrorResponse{
			Code:    "INVALID_ID",
			Message: "Invalid program ID format",
		})
		return
	}

	// Check for active registrations
	var activeCount int
	err := h.db.QueryRow(`
		SELECT COUNT(*) FROM registrations
		WHERE program_id = $1 AND org_id = $2 AND status IN ('ACTIVE', 'WAITLIST')
	`, programID, orgID).Scan(&activeCount)

	if err != nil {
		h.logger.Error("Failed to check registrations", zap.Error(err))
		c.JSON(http.StatusInternalServerError, models.ErrorResponse{
			Code:    "DATABASE_ERROR",
			Message: "Failed to delete program",
		})
		return
	}

	if activeCount > 0 {
		c.JSON(http.StatusConflict, models.ErrorResponse{
			Code:    "HAS_ACTIVE_REGISTRATIONS",
			Message: "Cannot delete program with active registrations",
			Meta: map[string]interface{}{
				"active_registrations": activeCount,
			},
		})
		return
	}

	// Soft delete by setting active = false
	result, err := h.db.Exec(`
		UPDATE programs SET active = false, updated_at = NOW()
		WHERE id = $1 AND org_id = $2
	`, programID, orgID)

	if err != nil {
		h.logger.Error("Failed to delete program", zap.Error(err))
		c.JSON(http.StatusInternalServerError, models.ErrorResponse{
			Code:    "DATABASE_ERROR",
			Message: "Failed to delete program",
		})
		return
	}

	rowsAffected, _ := result.RowsAffected()
	if rowsAffected == 0 {
		c.JSON(http.StatusNotFound, models.ErrorResponse{
			Code:    "PROGRAM_NOT_FOUND",
			Message: "Program not found",
		})
		return
	}

	h.logger.Info("Program deleted",
		zap.String("program_id", programID),
		zap.String("org_id", orgID.(uuid.UUID).String()),
	)

	c.JSON(http.StatusOK, models.SuccessResponse{
		Message: "Program deleted successfully",
	})
}
