package handlers

import (
	"database/sql"
	"encoding/json"
	"net/http"
	"strconv"
	"time"

	"github.com/gin-gonic/gin"
	"github.com/google/uuid"
	"github.com/lib/pq"
)

type AdminFacilitiesHandler struct {
	db *sql.DB
}

func NewAdminFacilitiesHandler(db *sql.DB) *AdminFacilitiesHandler {
	return &AdminFacilitiesHandler{db: db}
}

// FacilityPayload for create/update
type FacilityPayload struct {
	Name               string         `json:"name" binding:"required,min=1,max=120"`
	Type               string         `json:"type" binding:"required,oneof=Room Gym Field Court Other"`
	Description        *string        `json:"description"`
	Address            *string        `json:"address"`
	ImageURLs          pq.StringArray `json:"image_urls"`
	SurfaceType        *string        `json:"surface_type"`
	Indoor             bool           `json:"indoor"`
	Amenities          pq.StringArray `json:"amenities"`
	HourlyRateCents    int            `json:"hourly_rate_cents" binding:"min=0"`
	MinBookingMinutes  int            `json:"min_booking_minutes" binding:"min=30"`
	BookingIncrement   int            `json:"booking_increment" binding:"oneof=15 30 60"`
	BufferBeforeMin    int            `json:"buffer_before_min" binding:"min=0"`
	BufferAfterMin     int            `json:"buffer_after_min" binding:"min=0"`
	OpenHoursJSON      json.RawMessage `json:"open_hours_json"`
	MaxAdvanceDays     int            `json:"max_advance_days" binding:"min=0"`
	CancellationPolicy *string        `json:"cancellation_policy"`
	Active             bool           `json:"active"`
}

type FacilityResponse struct {
	ID                 uuid.UUID       `json:"id"`
	Name               string          `json:"name"`
	Type               string          `json:"type"`
	Description        *string         `json:"description"`
	Address            *string         `json:"address"`
	ImageURLs          pq.StringArray  `json:"image_urls"`
	SurfaceType        *string         `json:"surface_type"`
	Indoor             bool            `json:"indoor"`
	Amenities          pq.StringArray  `json:"amenities"`
	HourlyRateCents    int             `json:"hourly_rate_cents"`
	MinBookingMinutes  int             `json:"min_booking_minutes"`
	BookingIncrement   int             `json:"booking_increment"`
	BufferBeforeMin    int             `json:"buffer_before_min"`
	BufferAfterMin     int             `json:"buffer_after_min"`
	OpenHoursJSON      json.RawMessage `json:"open_hours_json"`
	MaxAdvanceDays     int             `json:"max_advance_days"`
	CancellationPolicy *string         `json:"cancellation_policy"`
	Active             bool            `json:"active"`
	CreatedAt          time.Time       `json:"created_at"`
	UpdatedAt          time.Time       `json:"updated_at"`
}

type FacilityListItem struct {
	ID              uuid.UUID  `json:"id"`
	Name            string     `json:"name"`
	Type            string     `json:"type"`
	Indoor          bool       `json:"indoor"`
	HourlyRateCents int        `json:"hourly_rate_cents"`
	Active          bool       `json:"active"`
	UpdatedAt       time.Time  `json:"updated_at"`
}

type BlackoutPayload struct {
	StartTs time.Time `json:"start_ts" binding:"required"`
	EndTs   time.Time `json:"end_ts" binding:"required"`
	Reason  *string   `json:"reason"`
}

type BlackoutResponse struct {
	ID         uuid.UUID `json:"id"`
	FacilityID uuid.UUID `json:"facility_id"`
	StartTs    time.Time `json:"start_ts"`
	EndTs      time.Time `json:"end_ts"`
	Reason     *string   `json:"reason"`
}

// ListFacilities - GET /api/admin/facilities
func (h *AdminFacilitiesHandler) ListFacilities(c *gin.Context) {
	query := c.Query("query")
	typeFilter := c.Query("type")
	indoorFilter := c.Query("indoor")
	activeFilter := c.Query("active")
	page, _ := strconv.Atoi(c.DefaultQuery("page", "1"))
	limit, _ := strconv.Atoi(c.DefaultQuery("limit", "20"))
	if page < 1 {
		page = 1
	}
	if limit < 1 || limit > 100 {
		limit = 20
	}
	offset := (page - 1) * limit

	// Build WHERE clause
	whereClauses := []string{}
	args := []interface{}{}
	paramCount := 1

	if query != "" {
		whereClauses = append(whereClauses, "(name ILIKE $"+strconv.Itoa(paramCount)+" OR address ILIKE $"+strconv.Itoa(paramCount)+")")
		args = append(args, "%"+query+"%")
		paramCount++
	}
	if typeFilter != "" {
		whereClauses = append(whereClauses, "type = $"+strconv.Itoa(paramCount))
		args = append(args, typeFilter)
		paramCount++
	}
	if indoorFilter != "" {
		if indoorFilter == "true" {
			whereClauses = append(whereClauses, "indoor = true")
		} else if indoorFilter == "false" {
			whereClauses = append(whereClauses, "indoor = false")
		}
	}
	if activeFilter != "" {
		if activeFilter == "true" {
			whereClauses = append(whereClauses, "active = true")
		} else if activeFilter == "false" {
			whereClauses = append(whereClauses, "active = false")
		}
	}

	whereSQL := ""
	if len(whereClauses) > 0 {
		whereSQL = " WHERE " + whereClauses[0]
		for i := 1; i < len(whereClauses); i++ {
			whereSQL += " AND " + whereClauses[i]
		}
	}

	// Count total
	var total int
	countSQL := "SELECT COUNT(*) FROM facility" + whereSQL
	if err := h.db.QueryRow(countSQL, args...).Scan(&total); err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to count facilities"})
		return
	}

	// Fetch items
	listSQL := "SELECT id, name, type, indoor, hourly_rate_cents, active, updated_at FROM facility" + whereSQL +
		" ORDER BY updated_at DESC LIMIT $" + strconv.Itoa(paramCount) + " OFFSET $" + strconv.Itoa(paramCount+1)
	args = append(args, limit, offset)

	rows, err := h.db.Query(listSQL, args...)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to query facilities"})
		return
	}
	defer rows.Close()

	items := []FacilityListItem{}
	for rows.Next() {
		var item FacilityListItem
		if err := rows.Scan(&item.ID, &item.Name, &item.Type, &item.Indoor, &item.HourlyRateCents, &item.Active, &item.UpdatedAt); err != nil {
			c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to scan facility"})
			return
		}
		items = append(items, item)
	}

	c.JSON(http.StatusOK, gin.H{
		"items": items,
		"total": total,
		"page":  page,
		"limit": limit,
	})
}

// CreateFacility - POST /api/admin/facilities
func (h *AdminFacilitiesHandler) CreateFacility(c *gin.Context) {
	var req FacilityPayload
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	// Additional validation
	if req.MinBookingMinutes%req.BookingIncrement != 0 {
		c.JSON(http.StatusUnprocessableEntity, gin.H{"error": "min_booking_minutes must be a multiple of booking_increment"})
		return
	}

	// Validate image URLs count
	if len(req.ImageURLs) > 12 {
		c.JSON(http.StatusUnprocessableEntity, gin.H{"error": "Maximum 12 images allowed"})
		return
	}

	// Validate amenities
	if len(req.Amenities) > 30 {
		c.JSON(http.StatusUnprocessableEntity, gin.H{"error": "Maximum 30 amenities allowed"})
		return
	}

	id := uuid.New()
	now := time.Now()

	query := `INSERT INTO facility
		(id, name, type, description, address, image_urls, surface_type, indoor, amenities,
		hourly_rate_cents, min_booking_minutes, booking_increment, buffer_before_min, buffer_after_min,
		open_hours_json, max_advance_days, cancellation_policy, active, created_at, updated_at)
		VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, $17, $18, $19, $20)
		RETURNING id, created_at, updated_at`

	var facility FacilityResponse
	err := h.db.QueryRow(query,
		id, req.Name, req.Type, req.Description, req.Address, pq.Array(req.ImageURLs), req.SurfaceType,
		req.Indoor, pq.Array(req.Amenities), req.HourlyRateCents, req.MinBookingMinutes, req.BookingIncrement,
		req.BufferBeforeMin, req.BufferAfterMin, req.OpenHoursJSON, req.MaxAdvanceDays, req.CancellationPolicy,
		req.Active, now, now,
	).Scan(&facility.ID, &facility.CreatedAt, &facility.UpdatedAt)

	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to create facility"})
		return
	}

	// Populate response
	facility.Name = req.Name
	facility.Type = req.Type
	facility.Description = req.Description
	facility.Address = req.Address
	facility.ImageURLs = req.ImageURLs
	facility.SurfaceType = req.SurfaceType
	facility.Indoor = req.Indoor
	facility.Amenities = req.Amenities
	facility.HourlyRateCents = req.HourlyRateCents
	facility.MinBookingMinutes = req.MinBookingMinutes
	facility.BookingIncrement = req.BookingIncrement
	facility.BufferBeforeMin = req.BufferBeforeMin
	facility.BufferAfterMin = req.BufferAfterMin
	facility.OpenHoursJSON = req.OpenHoursJSON
	facility.MaxAdvanceDays = req.MaxAdvanceDays
	facility.CancellationPolicy = req.CancellationPolicy
	facility.Active = req.Active

	c.JSON(http.StatusCreated, facility)
}

// GetFacility - GET /api/admin/facilities/:id
func (h *AdminFacilitiesHandler) GetFacility(c *gin.Context) {
	id := c.Param("id")

	query := `SELECT id, name, type, description, address, image_urls, surface_type, indoor, amenities,
		hourly_rate_cents, min_booking_minutes, booking_increment, buffer_before_min, buffer_after_min,
		open_hours_json, max_advance_days, cancellation_policy, active, created_at, updated_at
		FROM facility WHERE id = $1`

	var facility FacilityResponse
	err := h.db.QueryRow(query, id).Scan(
		&facility.ID, &facility.Name, &facility.Type, &facility.Description, &facility.Address,
		pq.Array(&facility.ImageURLs), &facility.SurfaceType, &facility.Indoor, pq.Array(&facility.Amenities),
		&facility.HourlyRateCents, &facility.MinBookingMinutes, &facility.BookingIncrement,
		&facility.BufferBeforeMin, &facility.BufferAfterMin, &facility.OpenHoursJSON,
		&facility.MaxAdvanceDays, &facility.CancellationPolicy, &facility.Active,
		&facility.CreatedAt, &facility.UpdatedAt,
	)

	if err == sql.ErrNoRows {
		c.JSON(http.StatusNotFound, gin.H{"error": "Facility not found"})
		return
	}
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to fetch facility"})
		return
	}

	c.JSON(http.StatusOK, facility)
}

// UpdateFacility - PATCH /api/admin/facilities/:id
func (h *AdminFacilitiesHandler) UpdateFacility(c *gin.Context) {
	id := c.Param("id")

	var req FacilityPayload
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	// Additional validation
	if req.MinBookingMinutes%req.BookingIncrement != 0 {
		c.JSON(http.StatusUnprocessableEntity, gin.H{"error": "min_booking_minutes must be a multiple of booking_increment"})
		return
	}

	if len(req.ImageURLs) > 12 {
		c.JSON(http.StatusUnprocessableEntity, gin.H{"error": "Maximum 12 images allowed"})
		return
	}

	if len(req.Amenities) > 30 {
		c.JSON(http.StatusUnprocessableEntity, gin.H{"error": "Maximum 30 amenities allowed"})
		return
	}

	query := `UPDATE facility SET
		name = $1, type = $2, description = $3, address = $4, image_urls = $5, surface_type = $6,
		indoor = $7, amenities = $8, hourly_rate_cents = $9, min_booking_minutes = $10,
		booking_increment = $11, buffer_before_min = $12, buffer_after_min = $13,
		open_hours_json = $14, max_advance_days = $15, cancellation_policy = $16, active = $17,
		updated_at = $18
		WHERE id = $19
		RETURNING id, created_at, updated_at`

	var facility FacilityResponse
	err := h.db.QueryRow(query,
		req.Name, req.Type, req.Description, req.Address, pq.Array(req.ImageURLs), req.SurfaceType,
		req.Indoor, pq.Array(req.Amenities), req.HourlyRateCents, req.MinBookingMinutes, req.BookingIncrement,
		req.BufferBeforeMin, req.BufferAfterMin, req.OpenHoursJSON, req.MaxAdvanceDays, req.CancellationPolicy,
		req.Active, time.Now(), id,
	).Scan(&facility.ID, &facility.CreatedAt, &facility.UpdatedAt)

	if err == sql.ErrNoRows {
		c.JSON(http.StatusNotFound, gin.H{"error": "Facility not found"})
		return
	}
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to update facility"})
		return
	}

	// Populate response
	facility.Name = req.Name
	facility.Type = req.Type
	facility.Description = req.Description
	facility.Address = req.Address
	facility.ImageURLs = req.ImageURLs
	facility.SurfaceType = req.SurfaceType
	facility.Indoor = req.Indoor
	facility.Amenities = req.Amenities
	facility.HourlyRateCents = req.HourlyRateCents
	facility.MinBookingMinutes = req.MinBookingMinutes
	facility.BookingIncrement = req.BookingIncrement
	facility.BufferBeforeMin = req.BufferBeforeMin
	facility.BufferAfterMin = req.BufferAfterMin
	facility.OpenHoursJSON = req.OpenHoursJSON
	facility.MaxAdvanceDays = req.MaxAdvanceDays
	facility.CancellationPolicy = req.CancellationPolicy
	facility.Active = req.Active

	c.JSON(http.StatusOK, facility)
}

// DeleteFacility - DELETE /api/admin/facilities/:id (soft delete)
func (h *AdminFacilitiesHandler) DeleteFacility(c *gin.Context) {
	id := c.Param("id")

	query := "UPDATE facility SET active = false, updated_at = $1 WHERE id = $2"
	result, err := h.db.Exec(query, time.Now(), id)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to delete facility"})
		return
	}

	rows, _ := result.RowsAffected()
	if rows == 0 {
		c.JSON(http.StatusNotFound, gin.H{"error": "Facility not found"})
		return
	}

	c.JSON(http.StatusOK, gin.H{"message": "Facility deactivated"})
}

// ActivateFacility - POST /api/admin/facilities/:id/activate
func (h *AdminFacilitiesHandler) ActivateFacility(c *gin.Context) {
	id := c.Param("id")

	query := "UPDATE facility SET active = true, updated_at = $1 WHERE id = $2"
	result, err := h.db.Exec(query, time.Now(), id)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to activate facility"})
		return
	}

	rows, _ := result.RowsAffected()
	if rows == 0 {
		c.JSON(http.StatusNotFound, gin.H{"error": "Facility not found"})
		return
	}

	c.JSON(http.StatusOK, gin.H{"message": "Facility activated"})
}

// DeactivateFacility - POST /api/admin/facilities/:id/deactivate
func (h *AdminFacilitiesHandler) DeactivateFacility(c *gin.Context) {
	id := c.Param("id")

	query := "UPDATE facility SET active = false, updated_at = $1 WHERE id = $2"
	result, err := h.db.Exec(query, time.Now(), id)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to deactivate facility"})
		return
	}

	rows, _ := result.RowsAffected()
	if rows == 0 {
		c.JSON(http.StatusNotFound, gin.H{"error": "Facility not found"})
		return
	}

	c.JSON(http.StatusOK, gin.H{"message": "Facility deactivated"})
}

// DuplicateFacility - POST /api/admin/facilities/:id/duplicate
func (h *AdminFacilitiesHandler) DuplicateFacility(c *gin.Context) {
	id := c.Param("id")

	// Fetch existing facility
	query := `SELECT name, type, description, address, image_urls, surface_type, indoor, amenities,
		hourly_rate_cents, min_booking_minutes, booking_increment, buffer_before_min, buffer_after_min,
		open_hours_json, max_advance_days, cancellation_policy
		FROM facility WHERE id = $1`

	var req FacilityPayload
	err := h.db.QueryRow(query, id).Scan(
		&req.Name, &req.Type, &req.Description, &req.Address, pq.Array(&req.ImageURLs),
		&req.SurfaceType, &req.Indoor, pq.Array(&req.Amenities), &req.HourlyRateCents,
		&req.MinBookingMinutes, &req.BookingIncrement, &req.BufferBeforeMin, &req.BufferAfterMin,
		&req.OpenHoursJSON, &req.MaxAdvanceDays, &req.CancellationPolicy,
	)

	if err == sql.ErrNoRows {
		c.JSON(http.StatusNotFound, gin.H{"error": "Facility not found"})
		return
	}
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to fetch facility"})
		return
	}

	// Modify name
	req.Name = req.Name + " (Copy)"
	req.Active = false // Start inactive

	// Create new facility
	newID := uuid.New()
	now := time.Now()

	insertQuery := `INSERT INTO facility
		(id, name, type, description, address, image_urls, surface_type, indoor, amenities,
		hourly_rate_cents, min_booking_minutes, booking_increment, buffer_before_min, buffer_after_min,
		open_hours_json, max_advance_days, cancellation_policy, active, created_at, updated_at)
		VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, $17, $18, $19, $20)
		RETURNING id, created_at, updated_at`

	var facility FacilityResponse
	err = h.db.QueryRow(insertQuery,
		newID, req.Name, req.Type, req.Description, req.Address, pq.Array(req.ImageURLs), req.SurfaceType,
		req.Indoor, pq.Array(req.Amenities), req.HourlyRateCents, req.MinBookingMinutes, req.BookingIncrement,
		req.BufferBeforeMin, req.BufferAfterMin, req.OpenHoursJSON, req.MaxAdvanceDays, req.CancellationPolicy,
		req.Active, now, now,
	).Scan(&facility.ID, &facility.CreatedAt, &facility.UpdatedAt)

	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to duplicate facility"})
		return
	}

	// Populate response
	facility.Name = req.Name
	facility.Type = req.Type
	facility.Description = req.Description
	facility.Address = req.Address
	facility.ImageURLs = req.ImageURLs
	facility.SurfaceType = req.SurfaceType
	facility.Indoor = req.Indoor
	facility.Amenities = req.Amenities
	facility.HourlyRateCents = req.HourlyRateCents
	facility.MinBookingMinutes = req.MinBookingMinutes
	facility.BookingIncrement = req.BookingIncrement
	facility.BufferBeforeMin = req.BufferBeforeMin
	facility.BufferAfterMin = req.BufferAfterMin
	facility.OpenHoursJSON = req.OpenHoursJSON
	facility.MaxAdvanceDays = req.MaxAdvanceDays
	facility.CancellationPolicy = req.CancellationPolicy
	facility.Active = req.Active

	c.JSON(http.StatusCreated, facility)
}

// ListBlackouts - GET /api/admin/facilities/:id/blackouts
func (h *AdminFacilitiesHandler) ListBlackouts(c *gin.Context) {
	facilityID := c.Param("id")
	from := c.Query("from")
	to := c.Query("to")

	query := "SELECT id, facility_id, start_ts, end_ts, reason FROM facility_blackout WHERE facility_id = $1"
	args := []interface{}{facilityID}
	paramCount := 2

	if from != "" {
		query += " AND end_ts >= $" + strconv.Itoa(paramCount)
		args = append(args, from)
		paramCount++
	}
	if to != "" {
		query += " AND start_ts <= $" + strconv.Itoa(paramCount)
		args = append(args, to)
		paramCount++
	}

	query += " ORDER BY start_ts"

	rows, err := h.db.Query(query, args...)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to fetch blackouts"})
		return
	}
	defer rows.Close()

	blackouts := []BlackoutResponse{}
	for rows.Next() {
		var b BlackoutResponse
		if err := rows.Scan(&b.ID, &b.FacilityID, &b.StartTs, &b.EndTs, &b.Reason); err != nil {
			c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to scan blackout"})
			return
		}
		blackouts = append(blackouts, b)
	}

	c.JSON(http.StatusOK, gin.H{"items": blackouts})
}

// CreateBlackout - POST /api/admin/facilities/:id/blackouts
func (h *AdminFacilitiesHandler) CreateBlackout(c *gin.Context) {
	facilityID := c.Param("id")

	var req BlackoutPayload
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	if req.EndTs.Before(req.StartTs) || req.EndTs.Equal(req.StartTs) {
		c.JSON(http.StatusUnprocessableEntity, gin.H{"error": "end_ts must be after start_ts"})
		return
	}

	id := uuid.New()
	query := "INSERT INTO facility_blackout (id, facility_id, start_ts, end_ts, reason) VALUES ($1, $2, $3, $4, $5) RETURNING id"

	var blackoutID uuid.UUID
	err := h.db.QueryRow(query, id, facilityID, req.StartTs, req.EndTs, req.Reason).Scan(&blackoutID)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to create blackout"})
		return
	}

	c.JSON(http.StatusCreated, BlackoutResponse{
		ID:         blackoutID,
		FacilityID: uuid.MustParse(facilityID),
		StartTs:    req.StartTs,
		EndTs:      req.EndTs,
		Reason:     req.Reason,
	})
}

// DeleteBlackout - DELETE /api/admin/facilities/:id/blackouts/:blkId
func (h *AdminFacilitiesHandler) DeleteBlackout(c *gin.Context) {
	blkID := c.Param("blkId")

	query := "DELETE FROM facility_blackout WHERE id = $1"
	result, err := h.db.Exec(query, blkID)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to delete blackout"})
		return
	}

	rows, _ := result.RowsAffected()
	if rows == 0 {
		c.JSON(http.StatusNotFound, gin.H{"error": "Blackout not found"})
		return
	}

	c.JSON(http.StatusOK, gin.H{"message": "Blackout deleted"})
}
