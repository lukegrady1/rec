package handlers

import (
	"database/sql"
	"net/http"
	"strconv"
	"strings"
	"time"

	"github.com/gin-gonic/gin"
	"github.com/google/uuid"

	"github.com/yourusername/rec/apps/api/internal/middleware"
	"github.com/yourusername/rec/apps/api/internal/models"
)

type AdminEventsHandler struct {
	db *sql.DB
}

func NewAdminEventsHandler(db *sql.DB) *AdminEventsHandler {
	return &AdminEventsHandler{db: db}
}

type EventPayload struct {
	Title         string    `json:"title" binding:"required,max=120"`
	Description   *string   `json:"description"`
	StartTs       time.Time `json:"start_ts" binding:"required"`
	EndTs         *time.Time `json:"end_ts"`
	AllDay        bool      `json:"all_day"`
	Location      *string   `json:"location"`
	ImageURL      *string   `json:"image_url"`
	Category      *string   `json:"category"`
	Capacity      *int      `json:"capacity"`
	RequiresRSVP  bool      `json:"requires_rsvp"`
	Visibility    string    `json:"visibility" binding:"required,oneof=draft hidden public"`
	Featured      bool      `json:"featured"`
}

type Event struct {
	ID              uuid.UUID  `json:"id"`
	Title           string     `json:"title"`
	Description     *string    `json:"description"`
	StartTs         time.Time  `json:"start_ts"`
	EndTs           *time.Time `json:"end_ts"`
	AllDay          bool       `json:"all_day"`
	Location        *string    `json:"location"`
	ImageURL        *string    `json:"image_url"`
	Category        *string    `json:"category"`
	Capacity        *int       `json:"capacity"`
	RequiresRSVP    bool       `json:"requires_rsvp"`
	SpotsRemaining  *int       `json:"spots_remaining"`
	Visibility      string     `json:"visibility"`
	Featured        bool       `json:"featured"`
	CreatedByUser   *uuid.UUID `json:"created_by_user"`
	UpdatedByUser   *uuid.UUID `json:"updated_by_user"`
	CreatedAt       time.Time  `json:"created_at"`
	UpdatedAt       time.Time  `json:"updated_at"`
	Active          bool       `json:"active"`
}

// GET /api/admin/events
func (h *AdminEventsHandler) ListEvents(c *gin.Context) {
	// Parse query parameters
	query := c.Query("query")
	category := c.Query("category")
	visibility := c.Query("visibility")
	from := c.Query("from")
	to := c.Query("to")
	pageStr := c.DefaultQuery("page", "1")
	limitStr := c.DefaultQuery("limit", "20")

	page, _ := strconv.Atoi(pageStr)
	limit, _ := strconv.Atoi(limitStr)
	if page < 1 {
		page = 1
	}
	if limit < 1 || limit > 100 {
		limit = 20
	}
	offset := (page - 1) * limit

	// Build WHERE clause
	whereClauses := []string{"active = true"}
	args := []interface{}{}
	argCount := 1

	if query != "" {
		whereClauses = append(whereClauses, "(title ILIKE $"+strconv.Itoa(argCount)+" OR location ILIKE $"+strconv.Itoa(argCount)+")")
		args = append(args, "%"+query+"%")
		argCount++
	}

	if category != "" {
		whereClauses = append(whereClauses, "category = $"+strconv.Itoa(argCount))
		args = append(args, category)
		argCount++
	}

	if visibility != "" {
		whereClauses = append(whereClauses, "visibility = $"+strconv.Itoa(argCount))
		args = append(args, visibility)
		argCount++
	}

	if from != "" {
		whereClauses = append(whereClauses, "start_ts >= $"+strconv.Itoa(argCount))
		args = append(args, from)
		argCount++
	}

	if to != "" {
		whereClauses = append(whereClauses, "start_ts <= $"+strconv.Itoa(argCount))
		args = append(args, to)
		argCount++
	}

	whereClause := strings.Join(whereClauses, " AND ")

	// Count total
	var total int
	countQuery := "SELECT COUNT(*) FROM community_event WHERE " + whereClause
	err := h.db.QueryRow(countQuery, args...).Scan(&total)
	if err != nil {
		c.JSON(http.StatusInternalServerError, models.ErrorResponse{
			Code:    "DB_ERROR",
			Message: "Failed to count events",
		})
		return
	}

	// Fetch events
	args = append(args, limit, offset)
	listQuery := `
		SELECT id, title, description, start_ts, end_ts, all_day, location,
		       image_url, category, capacity, requires_rsvp, spots_remaining,
		       visibility, featured, created_by_user, updated_by_user,
		       created_at, updated_at, active
		FROM community_event
		WHERE ` + whereClause + `
		ORDER BY start_ts DESC
		LIMIT $` + strconv.Itoa(argCount) + ` OFFSET $` + strconv.Itoa(argCount+1)

	rows, err := h.db.Query(listQuery, args...)
	if err != nil {
		c.JSON(http.StatusInternalServerError, models.ErrorResponse{
			Code:    "DB_ERROR",
			Message: "Failed to fetch events",
		})
		return
	}
	defer rows.Close()

	events := []Event{}
	for rows.Next() {
		var e Event
		err := rows.Scan(&e.ID, &e.Title, &e.Description, &e.StartTs, &e.EndTs, &e.AllDay,
			&e.Location, &e.ImageURL, &e.Category, &e.Capacity, &e.RequiresRSVP,
			&e.SpotsRemaining, &e.Visibility, &e.Featured, &e.CreatedByUser,
			&e.UpdatedByUser, &e.CreatedAt, &e.UpdatedAt, &e.Active)
		if err != nil {
			continue
		}
		events = append(events, e)
	}

	c.JSON(http.StatusOK, gin.H{
		"items": events,
		"total": total,
	})
}

// POST /api/admin/events
func (h *AdminEventsHandler) CreateEvent(c *gin.Context) {
	userID := middleware.GetUserID(c)

	var req EventPayload
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, models.ErrorResponse{
			Code:    "INVALID_INPUT",
			Message: err.Error(),
		})
		return
	}

	// Validate end time
	if req.EndTs != nil && req.EndTs.Before(req.StartTs) {
		c.JSON(http.StatusUnprocessableEntity, models.ErrorResponse{
			Code:    "INVALID_TIME_RANGE",
			Message: "End time must be after start time",
		})
		return
	}

	// Validate capacity
	if req.Capacity != nil && *req.Capacity < 0 {
		c.JSON(http.StatusUnprocessableEntity, models.ErrorResponse{
			Code:    "INVALID_CAPACITY",
			Message: "Capacity must be non-negative",
		})
		return
	}

	// Trim and validate title
	req.Title = strings.TrimSpace(req.Title)
	if len(req.Title) == 0 || len(req.Title) > 120 {
		c.JSON(http.StatusUnprocessableEntity, models.ErrorResponse{
			Code:    "INVALID_TITLE",
			Message: "Title must be 1-120 characters",
		})
		return
	}

	// Insert event
	var eventID uuid.UUID
	query := `
		INSERT INTO community_event (
			title, description, start_ts, end_ts, all_day, location,
			image_url, category, capacity, requires_rsvp, visibility,
			featured, created_by_user, updated_by_user
		) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14)
		RETURNING id
	`
	err := h.db.QueryRow(query,
		req.Title, req.Description, req.StartTs, req.EndTs, req.AllDay, req.Location,
		req.ImageURL, req.Category, req.Capacity, req.RequiresRSVP, req.Visibility,
		req.Featured, userID, userID,
	).Scan(&eventID)

	if err != nil {
		c.JSON(http.StatusInternalServerError, models.ErrorResponse{
			Code:    "DB_ERROR",
			Message: "Failed to create event",
		})
		return
	}

	// Fetch created event
	var e Event
	fetchQuery := `
		SELECT id, title, description, start_ts, end_ts, all_day, location,
		       image_url, category, capacity, requires_rsvp, spots_remaining,
		       visibility, featured, created_by_user, updated_by_user,
		       created_at, updated_at, active
		FROM community_event WHERE id = $1
	`
	err = h.db.QueryRow(fetchQuery, eventID).Scan(
		&e.ID, &e.Title, &e.Description, &e.StartTs, &e.EndTs, &e.AllDay,
		&e.Location, &e.ImageURL, &e.Category, &e.Capacity, &e.RequiresRSVP,
		&e.SpotsRemaining, &e.Visibility, &e.Featured, &e.CreatedByUser,
		&e.UpdatedByUser, &e.CreatedAt, &e.UpdatedAt, &e.Active,
	)
	if err != nil {
		c.JSON(http.StatusInternalServerError, models.ErrorResponse{
			Code:    "DB_ERROR",
			Message: "Failed to fetch created event",
		})
		return
	}

	c.JSON(http.StatusCreated, e)
}

// GET /api/admin/events/:id
func (h *AdminEventsHandler) GetEvent(c *gin.Context) {
	id := c.Param("id")
	eventID, err := uuid.Parse(id)
	if err != nil {
		c.JSON(http.StatusBadRequest, models.ErrorResponse{
			Code:    "INVALID_ID",
			Message: "Invalid event ID",
		})
		return
	}

	var e Event
	query := `
		SELECT id, title, description, start_ts, end_ts, all_day, location,
		       image_url, category, capacity, requires_rsvp, spots_remaining,
		       visibility, featured, created_by_user, updated_by_user,
		       created_at, updated_at, active
		FROM community_event WHERE id = $1 AND active = true
	`
	err = h.db.QueryRow(query, eventID).Scan(
		&e.ID, &e.Title, &e.Description, &e.StartTs, &e.EndTs, &e.AllDay,
		&e.Location, &e.ImageURL, &e.Category, &e.Capacity, &e.RequiresRSVP,
		&e.SpotsRemaining, &e.Visibility, &e.Featured, &e.CreatedByUser,
		&e.UpdatedByUser, &e.CreatedAt, &e.UpdatedAt, &e.Active,
	)

	if err == sql.ErrNoRows {
		c.JSON(http.StatusNotFound, models.ErrorResponse{
			Code:    "NOT_FOUND",
			Message: "Event not found",
		})
		return
	}

	if err != nil {
		c.JSON(http.StatusInternalServerError, models.ErrorResponse{
			Code:    "DB_ERROR",
			Message: "Failed to fetch event",
		})
		return
	}

	c.JSON(http.StatusOK, e)
}

// PATCH /api/admin/events/:id
func (h *AdminEventsHandler) UpdateEvent(c *gin.Context) {
	userID := middleware.GetUserID(c)
	id := c.Param("id")
	eventID, err := uuid.Parse(id)
	if err != nil {
		c.JSON(http.StatusBadRequest, models.ErrorResponse{
			Code:    "INVALID_ID",
			Message: "Invalid event ID",
		})
		return
	}

	var req map[string]interface{}
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, models.ErrorResponse{
			Code:    "INVALID_INPUT",
			Message: err.Error(),
		})
		return
	}

	// Build dynamic UPDATE query
	updates := []string{}
	args := []interface{}{}
	argCount := 1

	if title, ok := req["title"].(string); ok {
		title = strings.TrimSpace(title)
		if len(title) > 0 && len(title) <= 120 {
			updates = append(updates, "title = $"+strconv.Itoa(argCount))
			args = append(args, title)
			argCount++
		}
	}

	if description, ok := req["description"]; ok {
		updates = append(updates, "description = $"+strconv.Itoa(argCount))
		args = append(args, description)
		argCount++
	}

	if startTs, ok := req["start_ts"].(string); ok {
		t, err := time.Parse(time.RFC3339, startTs)
		if err == nil {
			updates = append(updates, "start_ts = $"+strconv.Itoa(argCount))
			args = append(args, t)
			argCount++
		}
	}

	if endTs, ok := req["end_ts"]; ok {
		updates = append(updates, "end_ts = $"+strconv.Itoa(argCount))
		if endTs != nil {
			if endTsStr, ok := endTs.(string); ok {
				t, err := time.Parse(time.RFC3339, endTsStr)
				if err == nil {
					args = append(args, t)
				} else {
					args = append(args, nil)
				}
			}
		} else {
			args = append(args, nil)
		}
		argCount++
	}

	if allDay, ok := req["all_day"].(bool); ok {
		updates = append(updates, "all_day = $"+strconv.Itoa(argCount))
		args = append(args, allDay)
		argCount++
	}

	if location, ok := req["location"]; ok {
		updates = append(updates, "location = $"+strconv.Itoa(argCount))
		args = append(args, location)
		argCount++
	}

	if imageURL, ok := req["image_url"]; ok {
		updates = append(updates, "image_url = $"+strconv.Itoa(argCount))
		args = append(args, imageURL)
		argCount++
	}

	if category, ok := req["category"]; ok {
		updates = append(updates, "category = $"+strconv.Itoa(argCount))
		args = append(args, category)
		argCount++
	}

	if capacity, ok := req["capacity"]; ok {
		updates = append(updates, "capacity = $"+strconv.Itoa(argCount))
		if capacity != nil {
			if capFloat, ok := capacity.(float64); ok {
				args = append(args, int(capFloat))
			} else {
				args = append(args, capacity)
			}
		} else {
			args = append(args, nil)
		}
		argCount++
	}

	if requiresRSVP, ok := req["requires_rsvp"].(bool); ok {
		updates = append(updates, "requires_rsvp = $"+strconv.Itoa(argCount))
		args = append(args, requiresRSVP)
		argCount++
	}

	if visibility, ok := req["visibility"].(string); ok {
		if visibility == "draft" || visibility == "hidden" || visibility == "public" {
			updates = append(updates, "visibility = $"+strconv.Itoa(argCount))
			args = append(args, visibility)
			argCount++
		}
	}

	if featured, ok := req["featured"].(bool); ok {
		updates = append(updates, "featured = $"+strconv.Itoa(argCount))
		args = append(args, featured)
		argCount++
	}

	if len(updates) == 0 {
		c.JSON(http.StatusBadRequest, models.ErrorResponse{
			Code:    "NO_UPDATES",
			Message: "No valid fields to update",
		})
		return
	}

	// Add updated_by_user
	updates = append(updates, "updated_by_user = $"+strconv.Itoa(argCount))
	args = append(args, userID)
	argCount++

	// Add WHERE clause
	args = append(args, eventID)

	query := "UPDATE community_event SET " + strings.Join(updates, ", ") +
		" WHERE id = $" + strconv.Itoa(argCount) + " AND active = true"

	result, err := h.db.Exec(query, args...)
	if err != nil {
		c.JSON(http.StatusInternalServerError, models.ErrorResponse{
			Code:    "DB_ERROR",
			Message: "Failed to update event",
		})
		return
	}

	rowsAffected, _ := result.RowsAffected()
	if rowsAffected == 0 {
		c.JSON(http.StatusNotFound, models.ErrorResponse{
			Code:    "NOT_FOUND",
			Message: "Event not found",
		})
		return
	}

	// Fetch updated event
	var e Event
	fetchQuery := `
		SELECT id, title, description, start_ts, end_ts, all_day, location,
		       image_url, category, capacity, requires_rsvp, spots_remaining,
		       visibility, featured, created_by_user, updated_by_user,
		       created_at, updated_at, active
		FROM community_event WHERE id = $1
	`
	err = h.db.QueryRow(fetchQuery, eventID).Scan(
		&e.ID, &e.Title, &e.Description, &e.StartTs, &e.EndTs, &e.AllDay,
		&e.Location, &e.ImageURL, &e.Category, &e.Capacity, &e.RequiresRSVP,
		&e.SpotsRemaining, &e.Visibility, &e.Featured, &e.CreatedByUser,
		&e.UpdatedByUser, &e.CreatedAt, &e.UpdatedAt, &e.Active,
	)
	if err != nil {
		c.JSON(http.StatusInternalServerError, models.ErrorResponse{
			Code:    "DB_ERROR",
			Message: "Failed to fetch updated event",
		})
		return
	}

	c.JSON(http.StatusOK, e)
}

// DELETE /api/admin/events/:id
func (h *AdminEventsHandler) DeleteEvent(c *gin.Context) {
	id := c.Param("id")
	eventID, err := uuid.Parse(id)
	if err != nil {
		c.JSON(http.StatusBadRequest, models.ErrorResponse{
			Code:    "INVALID_ID",
			Message: "Invalid event ID",
		})
		return
	}

	// Soft delete
	query := "UPDATE community_event SET active = false WHERE id = $1 AND active = true"
	result, err := h.db.Exec(query, eventID)
	if err != nil {
		c.JSON(http.StatusInternalServerError, models.ErrorResponse{
			Code:    "DB_ERROR",
			Message: "Failed to delete event",
		})
		return
	}

	rowsAffected, _ := result.RowsAffected()
	if rowsAffected == 0 {
		c.JSON(http.StatusNotFound, models.ErrorResponse{
			Code:    "NOT_FOUND",
			Message: "Event not found",
		})
		return
	}

	c.Status(http.StatusNoContent)
}

// POST /api/admin/events/:id/publish
func (h *AdminEventsHandler) PublishEvent(c *gin.Context) {
	id := c.Param("id")
	eventID, err := uuid.Parse(id)
	if err != nil {
		c.JSON(http.StatusBadRequest, models.ErrorResponse{
			Code:    "INVALID_ID",
			Message: "Invalid event ID",
		})
		return
	}

	query := "UPDATE community_event SET visibility = 'public' WHERE id = $1 AND active = true"
	result, err := h.db.Exec(query, eventID)
	if err != nil {
		c.JSON(http.StatusInternalServerError, models.ErrorResponse{
			Code:    "DB_ERROR",
			Message: "Failed to publish event",
		})
		return
	}

	rowsAffected, _ := result.RowsAffected()
	if rowsAffected == 0 {
		c.JSON(http.StatusNotFound, models.ErrorResponse{
			Code:    "NOT_FOUND",
			Message: "Event not found",
		})
		return
	}

	c.Status(http.StatusNoContent)
}

// POST /api/admin/events/:id/unpublish
func (h *AdminEventsHandler) UnpublishEvent(c *gin.Context) {
	id := c.Param("id")
	eventID, err := uuid.Parse(id)
	if err != nil {
		c.JSON(http.StatusBadRequest, models.ErrorResponse{
			Code:    "INVALID_ID",
			Message: "Invalid event ID",
		})
		return
	}

	query := "UPDATE community_event SET visibility = 'hidden' WHERE id = $1 AND active = true"
	result, err := h.db.Exec(query, eventID)
	if err != nil {
		c.JSON(http.StatusInternalServerError, models.ErrorResponse{
			Code:    "DB_ERROR",
			Message: "Failed to unpublish event",
		})
		return
	}

	rowsAffected, _ := result.RowsAffected()
	if rowsAffected == 0 {
		c.JSON(http.StatusNotFound, models.ErrorResponse{
			Code:    "NOT_FOUND",
			Message: "Event not found",
		})
		return
	}

	c.Status(http.StatusNoContent)
}
