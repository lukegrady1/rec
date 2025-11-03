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

	"github.com/yourusername/rec/apps/api/internal/auth"
	"github.com/yourusername/rec/apps/api/internal/middleware"
	"github.com/yourusername/rec/apps/api/internal/models"
)

type AuthHandler struct {
	db         *sql.DB
	jwtService *auth.JWTService
	logger     *zap.Logger
}

func NewAuthHandler(db *sql.DB, jwtService *auth.JWTService, logger *zap.Logger) *AuthHandler {
	return &AuthHandler{
		db:         db,
		jwtService: jwtService,
		logger:     logger,
	}
}

type RegisterRequest struct {
	Email     string  `json:"email" binding:"required,email"`
	Password  string  `json:"password" binding:"required,min=8"`
	FirstName *string `json:"first_name"`
	LastName  *string `json:"last_name"`
	Phone     *string `json:"phone"`
}

type LoginRequest struct {
	Email    string `json:"email" binding:"required,email"`
	Password string `json:"password" binding:"required"`
}

type AuthResponse struct {
	AccessToken  string       `json:"access_token"`
	TokenType    string       `json:"token_type"`
	ExpiresIn    int          `json:"expires_in"`
	User         models.User  `json:"user"`
}

// Register creates a new user account
func (h *AuthHandler) Register(c *gin.Context) {
	var req RegisterRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, models.ErrorResponse{
			Code:    "INVALID_REQUEST",
			Message: err.Error(),
		})
		return
	}

	// Check if email already exists
	var exists bool
	err := h.db.QueryRow("SELECT EXISTS(SELECT 1 FROM users WHERE email = $1)", req.Email).Scan(&exists)
	if err != nil {
		h.logger.Error("Failed to check email existence", zap.Error(err))
		c.JSON(http.StatusInternalServerError, models.ErrorResponse{
			Code:    "DATABASE_ERROR",
			Message: "Failed to register user",
		})
		return
	}

	if exists {
		c.JSON(http.StatusConflict, models.ErrorResponse{
			Code:    "EMAIL_EXISTS",
			Message: "Email already registered",
		})
		return
	}

	// Hash password
	passwordHash, err := auth.HashPassword(req.Password)
	if err != nil {
		h.logger.Error("Failed to hash password", zap.Error(err))
		c.JSON(http.StatusInternalServerError, models.ErrorResponse{
			Code:    "SERVER_ERROR",
			Message: "Failed to register user",
		})
		return
	}

	// Create user
	var user models.User
	err = h.db.QueryRow(`
		INSERT INTO users (email, password_hash, first_name, last_name, phone)
		VALUES ($1, $2, $3, $4, $5)
		RETURNING id, email, first_name, last_name, phone, is_superadmin, email_verified, created_at, updated_at, last_login_at
	`, req.Email, passwordHash, req.FirstName, req.LastName, req.Phone).Scan(
		&user.ID, &user.Email, &user.FirstName, &user.LastName, &user.Phone,
		&user.IsSuperAdmin, &user.EmailVerified, &user.CreatedAt, &user.UpdatedAt, &user.LastLoginAt,
	)

	if err != nil {
		h.logger.Error("Failed to create user", zap.Error(err))
		c.JSON(http.StatusInternalServerError, models.ErrorResponse{
			Code:    "DATABASE_ERROR",
			Message: "Failed to register user",
		})
		return
	}

	// Generate tokens
	accessToken, err := h.jwtService.GenerateAccessToken(user.ID, user.Email, user.IsSuperAdmin)
	if err != nil {
		h.logger.Error("Failed to generate access token", zap.Error(err))
		c.JSON(http.StatusInternalServerError, models.ErrorResponse{
			Code:    "SERVER_ERROR",
			Message: "Failed to generate tokens",
		})
		return
	}

	refreshToken, err := h.jwtService.GenerateRefreshToken()
	if err != nil {
		h.logger.Error("Failed to generate refresh token", zap.Error(err))
		c.JSON(http.StatusInternalServerError, models.ErrorResponse{
			Code:    "SERVER_ERROR",
			Message: "Failed to generate tokens",
		})
		return
	}

	// Store refresh token
	tokenHash := h.jwtService.HashRefreshToken(refreshToken)
	expiresAt := time.Now().Add(h.jwtService.GetRefreshTTL())
	_, err = h.db.Exec(`
		INSERT INTO refresh_tokens (user_id, token_hash, expires_at)
		VALUES ($1, $2, $3)
	`, user.ID, tokenHash, expiresAt)

	if err != nil {
		h.logger.Error("Failed to store refresh token", zap.Error(err))
		c.JSON(http.StatusInternalServerError, models.ErrorResponse{
			Code:    "DATABASE_ERROR",
			Message: "Failed to store refresh token",
		})
		return
	}

	// Set refresh token cookie
	c.SetCookie(
		"refresh_token",
		refreshToken,
		int(h.jwtService.GetRefreshTTL().Seconds()),
		"/",
		"",
		true,  // Secure
		true,  // HttpOnly
	)

	c.JSON(http.StatusCreated, AuthResponse{
		AccessToken: accessToken,
		TokenType:   "Bearer",
		ExpiresIn:   int(h.jwtService.GetAccessTTL().Seconds()),
		User:        user,
	})
}

// Login authenticates a user and returns tokens
func (h *AuthHandler) Login(c *gin.Context) {
	var req LoginRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, models.ErrorResponse{
			Code:    "INVALID_REQUEST",
			Message: err.Error(),
		})
		return
	}

	// Fetch user
	var user models.User
	err := h.db.QueryRow(`
		SELECT id, email, password_hash, first_name, last_name, phone, is_superadmin, email_verified, created_at, updated_at, last_login_at
		FROM users
		WHERE email = $1
	`, req.Email).Scan(
		&user.ID, &user.Email, &user.PasswordHash, &user.FirstName, &user.LastName, &user.Phone,
		&user.IsSuperAdmin, &user.EmailVerified, &user.CreatedAt, &user.UpdatedAt, &user.LastLoginAt,
	)

	if err == sql.ErrNoRows {
		c.JSON(http.StatusUnauthorized, models.ErrorResponse{
			Code:    "INVALID_CREDENTIALS",
			Message: "Invalid email or password",
		})
		return
	}

	if err != nil {
		h.logger.Error("Failed to fetch user", zap.Error(err))
		c.JSON(http.StatusInternalServerError, models.ErrorResponse{
			Code:    "DATABASE_ERROR",
			Message: "Failed to authenticate",
		})
		return
	}

	// Verify password
	if !auth.CheckPassword(req.Password, user.PasswordHash) {
		c.JSON(http.StatusUnauthorized, models.ErrorResponse{
			Code:    "INVALID_CREDENTIALS",
			Message: "Invalid email or password",
		})
		return
	}

	// Update last login
	_, err = h.db.Exec("UPDATE users SET last_login_at = $1 WHERE id = $2", time.Now(), user.ID)
	if err != nil {
		h.logger.Warn("Failed to update last login", zap.Error(err))
	}

	// Generate tokens
	accessToken, err := h.jwtService.GenerateAccessToken(user.ID, user.Email, user.IsSuperAdmin)
	if err != nil {
		h.logger.Error("Failed to generate access token", zap.Error(err))
		c.JSON(http.StatusInternalServerError, models.ErrorResponse{
			Code:    "SERVER_ERROR",
			Message: "Failed to generate tokens",
		})
		return
	}

	refreshToken, err := h.jwtService.GenerateRefreshToken()
	if err != nil {
		h.logger.Error("Failed to generate refresh token", zap.Error(err))
		c.JSON(http.StatusInternalServerError, models.ErrorResponse{
			Code:    "SERVER_ERROR",
			Message: "Failed to generate tokens",
		})
		return
	}

	// Store refresh token
	tokenHash := h.jwtService.HashRefreshToken(refreshToken)
	expiresAt := time.Now().Add(h.jwtService.GetRefreshTTL())
	_, err = h.db.Exec(`
		INSERT INTO refresh_tokens (user_id, token_hash, expires_at)
		VALUES ($1, $2, $3)
	`, user.ID, tokenHash, expiresAt)

	if err != nil {
		h.logger.Error("Failed to store refresh token", zap.Error(err))
		c.JSON(http.StatusInternalServerError, models.ErrorResponse{
			Code:    "DATABASE_ERROR",
			Message: "Failed to store refresh token",
		})
		return
	}

	// Set refresh token cookie
	c.SetCookie(
		"refresh_token",
		refreshToken,
		int(h.jwtService.GetRefreshTTL().Seconds()),
		"/",
		"",
		true,  // Secure
		true,  // HttpOnly
	)

	c.JSON(http.StatusOK, AuthResponse{
		AccessToken: accessToken,
		TokenType:   "Bearer",
		ExpiresIn:   int(h.jwtService.GetAccessTTL().Seconds()),
		User:        user,
	})
}

// Refresh generates a new access token using refresh token
func (h *AuthHandler) Refresh(c *gin.Context) {
	refreshToken, err := c.Cookie("refresh_token")
	if err != nil {
		c.JSON(http.StatusUnauthorized, models.ErrorResponse{
			Code:    "MISSING_REFRESH_TOKEN",
			Message: "Refresh token not found",
		})
		return
	}

	// Verify refresh token
	tokenHash := h.jwtService.HashRefreshToken(refreshToken)
	var userID uuid.UUID
	var expiresAt time.Time

	err = h.db.QueryRow(`
		SELECT user_id, expires_at
		FROM refresh_tokens
		WHERE token_hash = $1 AND revoked_at IS NULL
	`, tokenHash).Scan(&userID, &expiresAt)

	if err == sql.ErrNoRows {
		c.JSON(http.StatusUnauthorized, models.ErrorResponse{
			Code:    "INVALID_REFRESH_TOKEN",
			Message: "Invalid or revoked refresh token",
		})
		return
	}

	if err != nil {
		h.logger.Error("Failed to verify refresh token", zap.Error(err))
		c.JSON(http.StatusInternalServerError, models.ErrorResponse{
			Code:    "DATABASE_ERROR",
			Message: "Failed to refresh token",
		})
		return
	}

	if time.Now().After(expiresAt) {
		c.JSON(http.StatusUnauthorized, models.ErrorResponse{
			Code:    "EXPIRED_REFRESH_TOKEN",
			Message: "Refresh token has expired",
		})
		return
	}

	// Fetch user
	var user models.User
	err = h.db.QueryRow(`
		SELECT id, email, is_superadmin
		FROM users
		WHERE id = $1
	`, userID).Scan(&user.ID, &user.Email, &user.IsSuperAdmin)

	if err != nil {
		h.logger.Error("Failed to fetch user", zap.Error(err))
		c.JSON(http.StatusInternalServerError, models.ErrorResponse{
			Code:    "DATABASE_ERROR",
			Message: "Failed to refresh token",
		})
		return
	}

	// Generate new access token
	accessToken, err := h.jwtService.GenerateAccessToken(user.ID, user.Email, user.IsSuperAdmin)
	if err != nil {
		h.logger.Error("Failed to generate access token", zap.Error(err))
		c.JSON(http.StatusInternalServerError, models.ErrorResponse{
			Code:    "SERVER_ERROR",
			Message: "Failed to generate access token",
		})
		return
	}

	c.JSON(http.StatusOK, gin.H{
		"access_token": accessToken,
		"token_type":   "Bearer",
		"expires_in":   int(h.jwtService.GetAccessTTL().Seconds()),
	})
}

// Logout revokes the refresh token
func (h *AuthHandler) Logout(c *gin.Context) {
	refreshToken, err := c.Cookie("refresh_token")
	if err != nil {
		// No refresh token, but that's ok
		c.JSON(http.StatusOK, models.SuccessResponse{
			Message: "Logged out successfully",
		})
		return
	}

	// Revoke refresh token
	tokenHash := h.jwtService.HashRefreshToken(refreshToken)
	_, err = h.db.Exec(`
		UPDATE refresh_tokens
		SET revoked_at = $1
		WHERE token_hash = $2
	`, time.Now(), tokenHash)

	if err != nil {
		h.logger.Warn("Failed to revoke refresh token", zap.Error(err))
	}

	// Clear cookie
	c.SetCookie("refresh_token", "", -1, "/", "", true, true)

	c.JSON(http.StatusOK, models.SuccessResponse{
		Message: "Logged out successfully",
	})
}

// GetMe returns the current user's basic info (for auth state)
func (h *AuthHandler) GetMe(c *gin.Context) {
	userID := middleware.GetUserID(c)

	var user struct {
		ID           uuid.UUID `json:"id"`
		Email        string    `json:"email"`
		FirstName    *string   `json:"first_name"`
		LastName     *string   `json:"last_name"`
		IsSuperAdmin bool      `json:"is_superadmin"`
	}

	err := h.db.QueryRow(`
		SELECT id, email, first_name, last_name, is_superadmin
		FROM users
		WHERE id = $1
	`, userID).Scan(
		&user.ID, &user.Email, &user.FirstName, &user.LastName, &user.IsSuperAdmin,
	)

	if err != nil {
		h.logger.Error("Failed to fetch user", zap.Error(err))
		c.JSON(http.StatusUnauthorized, models.ErrorResponse{
			Code:    "UNAUTHORIZED",
			Message: "Invalid session",
		})
		return
	}

	c.JSON(http.StatusOK, gin.H{
		"data": user,
	})
}

// GetProfile returns the current user's profile
func (h *AuthHandler) GetProfile(c *gin.Context) {
	userID := middleware.GetUserID(c)

	var user models.User
	err := h.db.QueryRow(`
		SELECT id, email, first_name, last_name, phone, is_superadmin, email_verified, created_at, updated_at, last_login_at
		FROM users
		WHERE id = $1
	`, userID).Scan(
		&user.ID, &user.Email, &user.FirstName, &user.LastName, &user.Phone,
		&user.IsSuperAdmin, &user.EmailVerified, &user.CreatedAt, &user.UpdatedAt, &user.LastLoginAt,
	)

	if err != nil {
		h.logger.Error("Failed to fetch user profile", zap.Error(err))
		c.JSON(http.StatusInternalServerError, models.ErrorResponse{
			Code:    "DATABASE_ERROR",
			Message: "Failed to fetch profile",
		})
		return
	}

	// Fetch user's organizations
	rows, err := h.db.Query(`
		SELECT o.id, o.name, o.slug, om.role
		FROM org_memberships om
		JOIN organizations o ON om.org_id = o.id
		WHERE om.user_id = $1
		ORDER BY o.name
	`, userID)

	if err != nil {
		h.logger.Error("Failed to fetch organizations", zap.Error(err))
		c.JSON(http.StatusInternalServerError, models.ErrorResponse{
			Code:    "DATABASE_ERROR",
			Message: "Failed to fetch organizations",
		})
		return
	}
	defer rows.Close()

	type OrgMembership struct {
		ID   uuid.UUID   `json:"id"`
		Name string      `json:"name"`
		Slug string      `json:"slug"`
		Role models.Role `json:"role"`
	}

	var orgs []OrgMembership
	for rows.Next() {
		var org OrgMembership
		if err := rows.Scan(&org.ID, &org.Name, &org.Slug, &org.Role); err != nil {
			h.logger.Error("Failed to scan organization", zap.Error(err))
			continue
		}
		orgs = append(orgs, org)
	}

	c.JSON(http.StatusOK, gin.H{
		"user":          user,
		"organizations": orgs,
	})
}

// GetAccount returns the current user's full account information
func (h *AuthHandler) GetAccount(c *gin.Context) {
	userID := middleware.GetUserID(c)

	var account struct {
		ID           uuid.UUID `json:"id"`
		Email        string    `json:"email"`
		FirstName    *string   `json:"first_name"`
		LastName     *string   `json:"last_name"`
		Phone        *string   `json:"phone"`
		AddressLine1 *string   `json:"address_line1"`
		AddressLine2 *string   `json:"address_line2"`
		City         *string   `json:"city"`
		State        *string   `json:"state"`
		PostalCode   *string   `json:"postal_code"`
		AvatarURL    *string   `json:"avatar_url"`
		CommEmail    bool      `json:"comm_email"`
		CommSMS      bool      `json:"comm_sms"`
		IsSuperAdmin bool      `json:"is_superadmin"`
	}

	err := h.db.QueryRow(`
		SELECT id, email, first_name, last_name, phone, is_superadmin,
		       COALESCE(comm_email, true) as comm_email,
		       COALESCE(comm_sms, false) as comm_sms
		FROM users
		WHERE id = $1
	`, userID).Scan(
		&account.ID, &account.Email, &account.FirstName, &account.LastName,
		&account.Phone, &account.IsSuperAdmin, &account.CommEmail, &account.CommSMS,
	)

	if err != nil {
		h.logger.Error("Failed to fetch account", zap.Error(err))
		c.JSON(http.StatusInternalServerError, models.ErrorResponse{
			Code:    "DATABASE_ERROR",
			Message: "Failed to fetch account",
		})
		return
	}

	c.JSON(http.StatusOK, gin.H{
		"data": account,
	})
}

type AccountUpdate struct {
	FirstName    *string `json:"first_name"`
	LastName     *string `json:"last_name"`
	Phone        *string `json:"phone"`
	AddressLine1 *string `json:"address_line1"`
	AddressLine2 *string `json:"address_line2"`
	City         *string `json:"city"`
	State        *string `json:"state"`
	PostalCode   *string `json:"postal_code"`
	AvatarURL    *string `json:"avatar_url"`
	CommEmail    *bool   `json:"comm_email"`
	CommSMS      *bool   `json:"comm_sms"`
}

// UpdateAccount updates the current user's account information
func (h *AuthHandler) UpdateAccount(c *gin.Context) {
	userID := middleware.GetUserID(c)

	var req AccountUpdate
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, models.ErrorResponse{
			Code:    "INVALID_REQUEST",
			Message: err.Error(),
		})
		return
	}

	// Build dynamic update query
	updates := []string{"updated_at = NOW()"}
	args := []interface{}{}
	argCount := 1

	if req.FirstName != nil {
		updates = append(updates, "first_name = $"+strconv.Itoa(argCount))
		args = append(args, *req.FirstName)
		argCount++
	}
	if req.LastName != nil {
		updates = append(updates, "last_name = $"+strconv.Itoa(argCount))
		args = append(args, *req.LastName)
		argCount++
	}
	if req.Phone != nil {
		updates = append(updates, "phone = $"+strconv.Itoa(argCount))
		args = append(args, *req.Phone)
		argCount++
	}
	if req.CommEmail != nil {
		updates = append(updates, "comm_email = $"+strconv.Itoa(argCount))
		args = append(args, *req.CommEmail)
		argCount++
	}
	if req.CommSMS != nil {
		updates = append(updates, "comm_sms = $"+strconv.Itoa(argCount))
		args = append(args, *req.CommSMS)
		argCount++
	}

	query := "UPDATE users SET " + strings.Join(updates, ", ") + " WHERE id = $" + strconv.Itoa(argCount)
	args = append(args, userID)

	_, err := h.db.Exec(query, args...)
	if err != nil {
		h.logger.Error("Failed to update account", zap.Error(err))
		c.JSON(http.StatusInternalServerError, models.ErrorResponse{
			Code:    "DATABASE_ERROR",
			Message: "Failed to update account",
		})
		return
	}

	c.Status(http.StatusNoContent)
}

type PasswordChange struct {
	OldPassword string `json:"old_password" binding:"required"`
	NewPassword string `json:"new_password" binding:"required"`
}

// ChangePassword validates old password and sets new one
func (h *AuthHandler) ChangePassword(c *gin.Context) {
	userID := middleware.GetUserID(c)

	var req PasswordChange
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, models.ErrorResponse{
			Code:    "INVALID_REQUEST",
			Message: err.Error(),
		})
		return
	}

	// Fetch current user with password hash
	var passwordHash string
	err := h.db.QueryRow(`SELECT password_hash FROM users WHERE id = $1`, userID).Scan(&passwordHash)
	if err != nil {
		h.logger.Error("Failed to fetch user", zap.Error(err))
		c.JSON(http.StatusInternalServerError, models.ErrorResponse{
			Code:    "DATABASE_ERROR",
			Message: "Failed to verify password",
		})
		return
	}

	// Verify old password
	if !auth.CheckPassword(req.OldPassword, passwordHash) {
		c.JSON(http.StatusUnprocessableEntity, models.ErrorResponse{
			Code:    "INVALID_PASSWORD",
			Message: "Current password is incorrect",
		})
		return
	}

	// Validate new password strength (min 8 chars for now)
	if len(req.NewPassword) < 8 {
		c.JSON(http.StatusUnprocessableEntity, models.ErrorResponse{
			Code:    "WEAK_PASSWORD",
			Message: "Password too weak. Use at least 8 characters.",
		})
		return
	}

	// Hash new password
	newHash, err := auth.HashPassword(req.NewPassword)
	if err != nil {
		h.logger.Error("Failed to hash password", zap.Error(err))
		c.JSON(http.StatusInternalServerError, models.ErrorResponse{
			Code:    "SERVER_ERROR",
			Message: "Failed to update password",
		})
		return
	}

	// Update password
	_, err = h.db.Exec(`UPDATE users SET password_hash = $1, updated_at = NOW() WHERE id = $2`, newHash, userID)
	if err != nil {
		h.logger.Error("Failed to update password", zap.Error(err))
		c.JSON(http.StatusInternalServerError, models.ErrorResponse{
			Code:    "DATABASE_ERROR",
			Message: "Failed to update password",
		})
		return
	}

	c.Status(http.StatusNoContent)
}
