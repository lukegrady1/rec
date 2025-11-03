package middleware

import (
	"net/http"
	"strings"

	"github.com/gin-gonic/gin"
	"github.com/google/uuid"
	"github.com/yourusername/rec/apps/api/internal/auth"
	"github.com/yourusername/rec/apps/api/internal/models"
)

// AuthMiddleware validates JWT tokens and attaches user info to context
func AuthMiddleware(jwtService *auth.JWTService) gin.HandlerFunc {
	return func(c *gin.Context) {
		authHeader := c.GetHeader("Authorization")
		if authHeader == "" {
			c.JSON(http.StatusUnauthorized, models.ErrorResponse{
				Code:    "UNAUTHORIZED",
				Message: "Authorization header required",
			})
			c.Abort()
			return
		}

		// Extract token from "Bearer <token>"
		parts := strings.Split(authHeader, " ")
		if len(parts) != 2 || parts[0] != "Bearer" {
			c.JSON(http.StatusUnauthorized, models.ErrorResponse{
				Code:    "INVALID_TOKEN_FORMAT",
				Message: "Invalid authorization header format",
			})
			c.Abort()
			return
		}

		token := parts[1]
		claims, err := jwtService.ValidateAccessToken(token)
		if err != nil {
			if err == auth.ErrExpiredToken {
				c.JSON(http.StatusUnauthorized, models.ErrorResponse{
					Code:    "TOKEN_EXPIRED",
					Message: "Access token has expired",
				})
			} else {
				c.JSON(http.StatusUnauthorized, models.ErrorResponse{
					Code:    "INVALID_TOKEN",
					Message: "Invalid access token",
				})
			}
			c.Abort()
			return
		}

		// Attach user info to context
		c.Set("user_id", claims.UserID)
		c.Set("email", claims.Email)
		c.Set("is_superadmin", claims.IsSuperAdmin)

		c.Next()
	}
}

// RequireRole checks if user has the required role in the organization
func RequireRole(allowedRoles ...models.Role) gin.HandlerFunc {
	return func(c *gin.Context) {
		userRole, exists := c.Get("user_role")
		if !exists {
			c.JSON(http.StatusForbidden, models.ErrorResponse{
				Code:    "FORBIDDEN",
				Message: "User role not found in context",
			})
			c.Abort()
			return
		}

		role := userRole.(models.Role)
		for _, allowedRole := range allowedRoles {
			if role == allowedRole {
				c.Next()
				return
			}
		}

		c.JSON(http.StatusForbidden, models.ErrorResponse{
			Code:    "INSUFFICIENT_PERMISSIONS",
			Message: "You do not have permission to perform this action",
		})
		c.Abort()
	}
}

// RequireSuperAdmin checks if user is a superadmin
func RequireSuperAdmin() gin.HandlerFunc {
	return func(c *gin.Context) {
		isSuperAdmin, exists := c.Get("is_superadmin")
		if !exists || !isSuperAdmin.(bool) {
			c.JSON(http.StatusForbidden, models.ErrorResponse{
				Code:    "SUPERADMIN_REQUIRED",
				Message: "This action requires superadmin privileges",
			})
			c.Abort()
			return
		}
		c.Next()
	}
}

// GetUserID retrieves the user ID from context
func GetUserID(c *gin.Context) uuid.UUID {
	userID, _ := c.Get("user_id")
	return userID.(uuid.UUID)
}

// GetOrgID retrieves the org ID from context
func GetOrgID(c *gin.Context) uuid.UUID {
	orgID, _ := c.Get("org_id")
	return orgID.(uuid.UUID)
}

// GetUserRole retrieves the user's role from context
func GetUserRole(c *gin.Context) models.Role {
	role, _ := c.Get("user_role")
	return role.(models.Role)
}
