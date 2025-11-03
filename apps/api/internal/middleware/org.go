package middleware

import (
	"database/sql"
	"net/http"
	"strings"

	"github.com/gin-gonic/gin"
	"github.com/yourusername/rec/apps/api/internal/models"
)

// OrgMiddleware extracts organization from subdomain or header and validates membership
func OrgMiddleware(db *sql.DB) gin.HandlerFunc {
	return func(c *gin.Context) {
		var orgSlug string

		// Try to get org from URL path parameter first (e.g., /api/v1/orgs/:orgSlug/...)
		orgSlug = c.Param("orgSlug")

		// If not in path, try X-Org-Slug header
		if orgSlug == "" {
			orgSlug = c.GetHeader("X-Org-Slug")
		}

		// If not in header, try to extract from subdomain
		if orgSlug == "" {
			host := c.Request.Host
			parts := strings.Split(host, ".")
			if len(parts) > 2 {
				// Assume format: orgslug.domain.com
				orgSlug = parts[0]
			}
		}

		// DEBUG: Log what we received
		println("DEBUG: OrgMiddleware - Path param orgSlug:", c.Param("orgSlug"))
		println("DEBUG: OrgMiddleware - X-Org-Slug header:", c.GetHeader("X-Org-Slug"))
		println("DEBUG: OrgMiddleware - Host:", c.Request.Host)
		println("DEBUG: OrgMiddleware - Final orgSlug:", orgSlug)

		if orgSlug == "" {
			c.JSON(http.StatusBadRequest, models.ErrorResponse{
				Code:    "ORG_NOT_SPECIFIED",
				Message: "Organization not specified in subdomain or header",
			})
			c.Abort()
			return
		}

		// Fetch organization from database
		var org models.Organization
		err := db.QueryRow(`
			SELECT id, name, slug, timezone, logo_url, primary_color, created_at, updated_at
			FROM organizations
			WHERE slug = $1
		`, orgSlug).Scan(
			&org.ID, &org.Name, &org.Slug, &org.Timezone,
			&org.LogoURL, &org.PrimaryColor, &org.CreatedAt, &org.UpdatedAt,
		)

		if err == sql.ErrNoRows {
			c.JSON(http.StatusNotFound, models.ErrorResponse{
				Code:    "ORG_NOT_FOUND",
				Message: "Organization not found: " + orgSlug,
			})
			c.Abort()
			return
		}

		if err != nil {
			c.JSON(http.StatusInternalServerError, models.ErrorResponse{
				Code:    "DATABASE_ERROR",
				Message: "Failed to fetch organization: " + err.Error(),
			})
			c.Abort()
			return
		}

		// Attach org to context
		c.Set("org_id", org.ID)
		c.Set("org", org)

		// If user is authenticated, check membership and role
		userID, exists := c.Get("user_id")
		if exists {
			var membership models.OrgMembership
			err := db.QueryRow(`
				SELECT id, org_id, user_id, role, created_at, updated_at
				FROM org_memberships
				WHERE org_id = $1 AND user_id = $2
			`, org.ID, userID).Scan(
				&membership.ID, &membership.OrgID, &membership.UserID,
				&membership.Role, &membership.CreatedAt, &membership.UpdatedAt,
			)

			if err == sql.ErrNoRows {
				// Check if superadmin
				isSuperAdmin, _ := c.Get("is_superadmin")
				if isSuperAdmin != nil && isSuperAdmin.(bool) {
					// Superadmins can access any org
					c.Set("user_role", models.RoleAdmin)
				} else {
					c.JSON(http.StatusForbidden, models.ErrorResponse{
						Code:    "NOT_ORG_MEMBER",
						Message: "You are not a member of this organization",
					})
					c.Abort()
					return
				}
			} else if err != nil {
				c.JSON(http.StatusInternalServerError, models.ErrorResponse{
					Code:    "DATABASE_ERROR",
					Message: "Failed to check organization membership",
				})
				c.Abort()
				return
			} else {
				c.Set("user_role", membership.Role)
				c.Set("membership", membership)
			}
		}

		c.Next()
	}
}
