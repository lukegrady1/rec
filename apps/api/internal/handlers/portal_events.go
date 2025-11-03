package handlers

import (
	"database/sql"
	"net/http"
	"strconv"
	"strings"
	"time"

	"github.com/gin-gonic/gin"
	"github.com/google/uuid"
)

type PortalEventsHandler struct {
	db *sql.DB
}

func NewPortalEventsHandler(db *sql.DB) *PortalEventsHandler {
	return &PortalEventsHandler{db: db}
}

type PublicEvent struct {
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
}

// GET /api/v1/portal/events
func (h *PortalEventsHandler) ListPublicEvents(c *gin.Context) {
	// Parse query parameters
	query := c.Query("q")
	category := c.Query("category")
	location := c.Query("location")
	from := c.Query("from")
	to := c.Query("to")

	// Build WHERE clause - only show public, active events
	whereClauses := []string{"visibility = 'public'", "active = true"}
	args := []interface{}{}
	argCount := 1

	if query != "" {
		whereClauses = append(whereClauses, "(title ILIKE $"+strconv.Itoa(argCount)+" OR description ILIKE $"+strconv.Itoa(argCount)+")")
		args = append(args, "%"+query+"%")
		argCount++
	}

	if category != "" {
		whereClauses = append(whereClauses, "category = $"+strconv.Itoa(argCount))
		args = append(args, category)
		argCount++
	}

	if location != "" {
		whereClauses = append(whereClauses, "location ILIKE $"+strconv.Itoa(argCount))
		args = append(args, "%"+location+"%")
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

	// Fetch events
	listQuery := `
		SELECT id, title, description, start_ts, end_ts, all_day, location,
		       image_url, category, capacity, requires_rsvp, spots_remaining
		FROM community_event
		WHERE ` + whereClause + `
		ORDER BY start_ts ASC
	`

	rows, err := h.db.Query(listQuery, args...)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{
			"code":    "DB_ERROR",
			"message": "Failed to fetch events",
		})
		return
	}
	defer rows.Close()

	events := []PublicEvent{}
	for rows.Next() {
		var e PublicEvent
		err := rows.Scan(&e.ID, &e.Title, &e.Description, &e.StartTs, &e.EndTs, &e.AllDay,
			&e.Location, &e.ImageURL, &e.Category, &e.Capacity, &e.RequiresRSVP,
			&e.SpotsRemaining)
		if err != nil {
			continue
		}
		events = append(events, e)
	}

	c.JSON(http.StatusOK, gin.H{
		"items": events,
	})
}
