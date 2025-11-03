package handlers

import (
	"database/sql"
	"net/http"
	"time"

	"github.com/gin-gonic/gin"
	"github.com/google/uuid"
	"go.uber.org/zap"

	"github.com/yourusername/rec/apps/api/internal/models"
)

// FamilyHandler handles household and child profile operations
type FamilyHandler struct {
	db     *sql.DB
	logger *zap.Logger
}

func NewFamilyHandler(db *sql.DB, logger *zap.Logger) *FamilyHandler {
	return &FamilyHandler{db: db, logger: logger}
}

// CreateHouseholdRequest represents the request to create a household
type CreateHouseholdRequest struct {
	Name         string  `json:"name" binding:"required"`
	AddressLine1 *string `json:"address_line1"`
	AddressLine2 *string `json:"address_line2"`
	City         *string `json:"city"`
	State        *string `json:"state"`
	Zip          *string `json:"zip"`
}

// CreateChildRequest represents the request to create a child profile
type CreateChildRequest struct {
	HouseholdID                  *uuid.UUID `json:"household_id"`
	FirstName                    string     `json:"first_name" binding:"required"`
	LastName                     string     `json:"last_name" binding:"required"`
	DOB                          string     `json:"dob" binding:"required"` // YYYY-MM-DD format
	Gender                       *string    `json:"gender"`
	Grade                        *string    `json:"grade"`
	School                       *string    `json:"school"`
	JerseySize                   *string    `json:"jersey_size"`
	MedicalNotes                 *string    `json:"medical_notes"`
	Allergies                    *string    `json:"allergies"`
	Medications                  *string    `json:"medications"`
	SpecialNeeds                 *string    `json:"special_needs"`
	EmergencyContactName         *string    `json:"emergency_contact_name"`
	EmergencyContactPhone        *string    `json:"emergency_contact_phone"`
	EmergencyContactRelationship *string    `json:"emergency_contact_relationship"`
	DoctorName                   *string    `json:"doctor_name"`
	DoctorPhone                  *string    `json:"doctor_phone"`
	InsuranceProvider            *string    `json:"insurance_provider"`
	InsurancePolicyNumber        *string    `json:"insurance_policy_number"`
}

// UpdateChildRequest represents the request to update a child profile
type UpdateChildRequest struct {
	FirstName                    *string `json:"first_name"`
	LastName                     *string `json:"last_name"`
	DOB                          *string `json:"dob"` // YYYY-MM-DD format
	Gender                       *string `json:"gender"`
	Grade                        *string `json:"grade"`
	School                       *string `json:"school"`
	JerseySize                   *string `json:"jersey_size"`
	MedicalNotes                 *string `json:"medical_notes"`
	Allergies                    *string `json:"allergies"`
	Medications                  *string `json:"medications"`
	SpecialNeeds                 *string `json:"special_needs"`
	EmergencyContactName         *string `json:"emergency_contact_name"`
	EmergencyContactPhone        *string `json:"emergency_contact_phone"`
	EmergencyContactRelationship *string `json:"emergency_contact_relationship"`
	DoctorName                   *string `json:"doctor_name"`
	DoctorPhone                  *string `json:"doctor_phone"`
	InsuranceProvider            *string `json:"insurance_provider"`
	InsurancePolicyNumber        *string `json:"insurance_policy_number"`
	IsActive                     *bool   `json:"is_active"`
}

// GetMyHousehold returns the current user's household
func (h *FamilyHandler) GetMyHousehold(c *gin.Context) {
	orgID, _ := c.Get("org_id")
	userID, _ := c.Get("user_id")

	var household models.Household
	err := h.db.QueryRow(`
		SELECT h.id, h.org_id, h.name, h.primary_contact_user_id,
		       h.address_line1, h.address_line2, h.city, h.state, h.zip,
		       h.created_at, h.updated_at
		FROM households h
		INNER JOIN household_members hm ON h.id = hm.household_id
		WHERE h.org_id = $1 AND hm.user_id = $2
		LIMIT 1
	`, orgID, userID).Scan(
		&household.ID, &household.OrgID, &household.Name, &household.PrimaryContactUserID,
		&household.AddressLine1, &household.AddressLine2, &household.City, &household.State, &household.Zip,
		&household.CreatedAt, &household.UpdatedAt,
	)

	if err == sql.ErrNoRows {
		c.JSON(http.StatusNotFound, models.ErrorResponse{
			Code:    "HOUSEHOLD_NOT_FOUND",
			Message: "No household found for this user",
		})
		return
	}

	if err != nil {
		h.logger.Error("failed to get household", zap.Error(err))
		c.JSON(http.StatusInternalServerError, models.ErrorResponse{
			Code:    "INTERNAL_ERROR",
			Message: "Failed to retrieve household",
		})
		return
	}

	c.JSON(http.StatusOK, models.SuccessResponse{Data: household})
}

// CreateHousehold creates a new household for the current user
func (h *FamilyHandler) CreateHousehold(c *gin.Context) {
	var req CreateHouseholdRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, models.ErrorResponse{
			Code:    "INVALID_INPUT",
			Message: err.Error(),
		})
		return
	}

	orgID, _ := c.Get("org_id")
	userID, _ := c.Get("user_id")

	tx, err := h.db.Begin()
	if err != nil {
		h.logger.Error("failed to begin transaction", zap.Error(err))
		c.JSON(http.StatusInternalServerError, models.ErrorResponse{
			Code:    "INTERNAL_ERROR",
			Message: "Failed to create household",
		})
		return
	}
	defer tx.Rollback()

	// Create household
	household := models.Household{
		ID:           uuid.New(),
		OrgID:        orgID.(uuid.UUID),
		Name:         req.Name,
		AddressLine1: req.AddressLine1,
		AddressLine2: req.AddressLine2,
		City:         req.City,
		State:        req.State,
		Zip:          req.Zip,
		CreatedAt:    time.Now(),
		UpdatedAt:    time.Now(),
	}
	household.PrimaryContactUserID = new(uuid.UUID)
	*household.PrimaryContactUserID = userID.(uuid.UUID)

	_, err = tx.Exec(`
		INSERT INTO households (id, org_id, name, primary_contact_user_id, address_line1, address_line2, city, state, zip, created_at, updated_at)
		VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)
	`, household.ID, household.OrgID, household.Name, household.PrimaryContactUserID,
		household.AddressLine1, household.AddressLine2, household.City, household.State, household.Zip,
		household.CreatedAt, household.UpdatedAt)

	if err != nil {
		h.logger.Error("failed to insert household", zap.Error(err))
		c.JSON(http.StatusInternalServerError, models.ErrorResponse{
			Code:    "INTERNAL_ERROR",
			Message: "Failed to create household",
		})
		return
	}

	// Add user as PRIMARY household member
	memberID := uuid.New()
	_, err = tx.Exec(`
		INSERT INTO household_members (id, household_id, user_id, role, created_at)
		VALUES ($1, $2, $3, $4, $5)
	`, memberID, household.ID, userID, models.HouseholdRolePrimary, time.Now())

	if err != nil {
		h.logger.Error("failed to add household member", zap.Error(err))
		c.JSON(http.StatusInternalServerError, models.ErrorResponse{
			Code:    "INTERNAL_ERROR",
			Message: "Failed to create household",
		})
		return
	}

	if err = tx.Commit(); err != nil {
		h.logger.Error("failed to commit transaction", zap.Error(err))
		c.JSON(http.StatusInternalServerError, models.ErrorResponse{
			Code:    "INTERNAL_ERROR",
			Message: "Failed to create household",
		})
		return
	}

	c.JSON(http.StatusCreated, models.SuccessResponse{Data: household})
}

// ListChildren returns all children in the current user's household
func (h *FamilyHandler) ListChildren(c *gin.Context) {
	orgID, _ := c.Get("org_id")
	userID, _ := c.Get("user_id")

	rows, err := h.db.Query(`
		SELECT cp.id, cp.org_id, cp.household_id, cp.first_name, cp.last_name, cp.dob,
		       cp.gender, cp.grade, cp.school, cp.jersey_size, cp.medical_notes,
		       cp.allergies, cp.medications, cp.special_needs,
		       cp.emergency_contact_name, cp.emergency_contact_phone, cp.emergency_contact_relationship,
		       cp.doctor_name, cp.doctor_phone, cp.insurance_provider, cp.insurance_policy_number,
		       cp.avatar_url, cp.is_active, cp.created_at, cp.updated_at
		FROM child_profiles cp
		INNER JOIN households h ON cp.household_id = h.id
		INNER JOIN household_members hm ON h.id = hm.household_id
		WHERE cp.org_id = $1 AND hm.user_id = $2 AND cp.is_active = true
		ORDER BY cp.dob DESC
	`, orgID, userID)

	if err != nil {
		h.logger.Error("failed to list children", zap.Error(err))
		c.JSON(http.StatusInternalServerError, models.ErrorResponse{
			Code:    "INTERNAL_ERROR",
			Message: "Failed to retrieve children",
		})
		return
	}
	defer rows.Close()

	var children []models.ChildProfile
	for rows.Next() {
		var child models.ChildProfile
		err := rows.Scan(
			&child.ID, &child.OrgID, &child.HouseholdID, &child.FirstName, &child.LastName, &child.DOB,
			&child.Gender, &child.Grade, &child.School, &child.JerseySize, &child.MedicalNotes,
			&child.Allergies, &child.Medications, &child.SpecialNeeds,
			&child.EmergencyContactName, &child.EmergencyContactPhone, &child.EmergencyContactRelationship,
			&child.DoctorName, &child.DoctorPhone, &child.InsuranceProvider, &child.InsurancePolicyNumber,
			&child.AvatarURL, &child.IsActive, &child.CreatedAt, &child.UpdatedAt,
		)
		if err != nil {
			h.logger.Error("failed to scan child", zap.Error(err))
			continue
		}
		children = append(children, child)
	}

	if children == nil {
		children = []models.ChildProfile{}
	}

	c.JSON(http.StatusOK, models.SuccessResponse{Data: children})
}

// CreateChild creates a new child profile
func (h *FamilyHandler) CreateChild(c *gin.Context) {
	var req CreateChildRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, models.ErrorResponse{
			Code:    "INVALID_INPUT",
			Message: err.Error(),
		})
		return
	}

	orgID, _ := c.Get("org_id")
	userID, _ := c.Get("user_id")

	// Parse DOB
	dob, err := time.Parse("2006-01-02", req.DOB)
	if err != nil {
		c.JSON(http.StatusBadRequest, models.ErrorResponse{
			Code:    "INVALID_DATE",
			Message: "Invalid date format. Use YYYY-MM-DD",
		})
		return
	}

	// Get user's household
	var householdID uuid.UUID
	if req.HouseholdID != nil {
		householdID = *req.HouseholdID
	} else {
		err = h.db.QueryRow(`
			SELECT h.id FROM households h
			INNER JOIN household_members hm ON h.id = hm.household_id
			WHERE h.org_id = $1 AND hm.user_id = $2
			LIMIT 1
		`, orgID, userID).Scan(&householdID)

		if err == sql.ErrNoRows {
			c.JSON(http.StatusBadRequest, models.ErrorResponse{
				Code:    "NO_HOUSEHOLD",
				Message: "You must create a household before adding children",
			})
			return
		}

		if err != nil {
			h.logger.Error("failed to get household", zap.Error(err))
			c.JSON(http.StatusInternalServerError, models.ErrorResponse{
				Code:    "INTERNAL_ERROR",
				Message: "Failed to create child",
			})
			return
		}
	}

	tx, err := h.db.Begin()
	if err != nil {
		h.logger.Error("failed to begin transaction", zap.Error(err))
		c.JSON(http.StatusInternalServerError, models.ErrorResponse{
			Code:    "INTERNAL_ERROR",
			Message: "Failed to create child",
		})
		return
	}
	defer tx.Rollback()

	// Create child profile
	child := models.ChildProfile{
		ID:                           uuid.New(),
		OrgID:                        orgID.(uuid.UUID),
		HouseholdID:                  householdID,
		FirstName:                    req.FirstName,
		LastName:                     req.LastName,
		DOB:                          dob,
		Grade:                        req.Grade,
		School:                       req.School,
		JerseySize:                   req.JerseySize,
		MedicalNotes:                 req.MedicalNotes,
		Allergies:                    req.Allergies,
		Medications:                  req.Medications,
		SpecialNeeds:                 req.SpecialNeeds,
		EmergencyContactName:         req.EmergencyContactName,
		EmergencyContactPhone:        req.EmergencyContactPhone,
		EmergencyContactRelationship: req.EmergencyContactRelationship,
		DoctorName:                   req.DoctorName,
		DoctorPhone:                  req.DoctorPhone,
		InsuranceProvider:            req.InsuranceProvider,
		InsurancePolicyNumber:        req.InsurancePolicyNumber,
		IsActive:                     true,
		CreatedAt:                    time.Now(),
		UpdatedAt:                    time.Now(),
	}

	if req.Gender != nil {
		gender := models.ChildGender(*req.Gender)
		child.Gender = &gender
	}

	_, err = tx.Exec(`
		INSERT INTO child_profiles (
			id, org_id, household_id, first_name, last_name, dob, gender, grade, school,
			jersey_size, medical_notes, allergies, medications, special_needs,
			emergency_contact_name, emergency_contact_phone, emergency_contact_relationship,
			doctor_name, doctor_phone, insurance_provider, insurance_policy_number,
			is_active, created_at, updated_at
		) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, $17, $18, $19, $20, $21, $22, $23, $24)
	`, child.ID, child.OrgID, child.HouseholdID, child.FirstName, child.LastName, child.DOB,
		child.Gender, child.Grade, child.School, child.JerseySize, child.MedicalNotes,
		child.Allergies, child.Medications, child.SpecialNeeds,
		child.EmergencyContactName, child.EmergencyContactPhone, child.EmergencyContactRelationship,
		child.DoctorName, child.DoctorPhone, child.InsuranceProvider, child.InsurancePolicyNumber,
		child.IsActive, child.CreatedAt, child.UpdatedAt)

	if err != nil {
		h.logger.Error("failed to insert child", zap.Error(err))
		c.JSON(http.StatusInternalServerError, models.ErrorResponse{
			Code:    "INTERNAL_ERROR",
			Message: "Failed to create child",
		})
		return
	}

	// Link child to user as guardian
	guardianID := uuid.New()
	_, err = tx.Exec(`
		INSERT INTO child_guardians (id, child_id, user_id, relationship, can_register, can_pickup, created_at)
		VALUES ($1, $2, $3, $4, $5, $6, $7)
	`, guardianID, child.ID, userID, "PARENT", true, true, time.Now())

	if err != nil {
		h.logger.Error("failed to link guardian", zap.Error(err))
		c.JSON(http.StatusInternalServerError, models.ErrorResponse{
			Code:    "INTERNAL_ERROR",
			Message: "Failed to create child",
		})
		return
	}

	if err = tx.Commit(); err != nil {
		h.logger.Error("failed to commit transaction", zap.Error(err))
		c.JSON(http.StatusInternalServerError, models.ErrorResponse{
			Code:    "INTERNAL_ERROR",
			Message: "Failed to create child",
		})
		return
	}

	c.JSON(http.StatusCreated, models.SuccessResponse{Data: child})
}

// GetChild returns a specific child profile
func (h *FamilyHandler) GetChild(c *gin.Context) {
	childID := c.Param("childID")
	orgID, _ := c.Get("org_id")
	userID, _ := c.Get("user_id")

	childUUID, err := uuid.Parse(childID)
	if err != nil {
		c.JSON(http.StatusBadRequest, models.ErrorResponse{
			Code:    "INVALID_ID",
			Message: "Invalid child ID",
		})
		return
	}

	var child models.ChildProfile
	err = h.db.QueryRow(`
		SELECT cp.id, cp.org_id, cp.household_id, cp.first_name, cp.last_name, cp.dob,
		       cp.gender, cp.grade, cp.school, cp.jersey_size, cp.medical_notes,
		       cp.allergies, cp.medications, cp.special_needs,
		       cp.emergency_contact_name, cp.emergency_contact_phone, cp.emergency_contact_relationship,
		       cp.doctor_name, cp.doctor_phone, cp.insurance_provider, cp.insurance_policy_number,
		       cp.avatar_url, cp.is_active, cp.created_at, cp.updated_at
		FROM child_profiles cp
		INNER JOIN child_guardians cg ON cp.id = cg.child_id
		WHERE cp.id = $1 AND cp.org_id = $2 AND cg.user_id = $3
	`, childUUID, orgID, userID).Scan(
		&child.ID, &child.OrgID, &child.HouseholdID, &child.FirstName, &child.LastName, &child.DOB,
		&child.Gender, &child.Grade, &child.School, &child.JerseySize, &child.MedicalNotes,
		&child.Allergies, &child.Medications, &child.SpecialNeeds,
		&child.EmergencyContactName, &child.EmergencyContactPhone, &child.EmergencyContactRelationship,
		&child.DoctorName, &child.DoctorPhone, &child.InsuranceProvider, &child.InsurancePolicyNumber,
		&child.AvatarURL, &child.IsActive, &child.CreatedAt, &child.UpdatedAt,
	)

	if err == sql.ErrNoRows {
		c.JSON(http.StatusNotFound, models.ErrorResponse{
			Code:    "CHILD_NOT_FOUND",
			Message: "Child not found",
		})
		return
	}

	if err != nil {
		h.logger.Error("failed to get child", zap.Error(err))
		c.JSON(http.StatusInternalServerError, models.ErrorResponse{
			Code:    "INTERNAL_ERROR",
			Message: "Failed to retrieve child",
		})
		return
	}

	c.JSON(http.StatusOK, models.SuccessResponse{Data: child})
}

// UpdateChild updates a child profile
func (h *FamilyHandler) UpdateChild(c *gin.Context) {
	childID := c.Param("childID")
	orgID, _ := c.Get("org_id")
	userID, _ := c.Get("user_id")

	childUUID, err := uuid.Parse(childID)
	if err != nil {
		c.JSON(http.StatusBadRequest, models.ErrorResponse{
			Code:    "INVALID_ID",
			Message: "Invalid child ID",
		})
		return
	}

	var req UpdateChildRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, models.ErrorResponse{
			Code:    "INVALID_INPUT",
			Message: err.Error(),
		})
		return
	}

	// Verify ownership
	var exists bool
	err = h.db.QueryRow(`
		SELECT EXISTS(
			SELECT 1 FROM child_profiles cp
			INNER JOIN child_guardians cg ON cp.id = cg.child_id
			WHERE cp.id = $1 AND cp.org_id = $2 AND cg.user_id = $3 AND cg.can_register = true
		)
	`, childUUID, orgID, userID).Scan(&exists)

	if err != nil || !exists {
		c.JSON(http.StatusForbidden, models.ErrorResponse{
			Code:    "UNAUTHORIZED",
			Message: "You don't have permission to update this child",
		})
		return
	}

	// Build dynamic UPDATE query
	query := "UPDATE child_profiles SET updated_at = $1"
	args := []interface{}{time.Now()}
	argPos := 2

	if req.FirstName != nil {
		query += ", first_name = $" + string(rune(argPos+'0'))
		args = append(args, *req.FirstName)
		argPos++
	}
	if req.LastName != nil {
		query += ", last_name = $" + string(rune(argPos+'0'))
		args = append(args, *req.LastName)
		argPos++
	}
	if req.DOB != nil {
		dob, err := time.Parse("2006-01-02", *req.DOB)
		if err == nil {
			query += ", dob = $" + string(rune(argPos+'0'))
			args = append(args, dob)
			argPos++
		}
	}
	// Add other fields as needed...

	query += " WHERE id = $" + string(rune(argPos+'0')) + " AND org_id = $" + string(rune(argPos+1+'0'))
	args = append(args, childUUID, orgID)

	_, err = h.db.Exec(query, args...)
	if err != nil {
		h.logger.Error("failed to update child", zap.Error(err))
		c.JSON(http.StatusInternalServerError, models.ErrorResponse{
			Code:    "INTERNAL_ERROR",
			Message: "Failed to update child",
		})
		return
	}

	c.JSON(http.StatusOK, models.SuccessResponse{Message: "Child updated successfully"})
}

// DeleteChild soft-deletes a child profile
func (h *FamilyHandler) DeleteChild(c *gin.Context) {
	childID := c.Param("childID")
	orgID, _ := c.Get("org_id")
	userID, _ := c.Get("user_id")

	childUUID, err := uuid.Parse(childID)
	if err != nil {
		c.JSON(http.StatusBadRequest, models.ErrorResponse{
			Code:    "INVALID_ID",
			Message: "Invalid child ID",
		})
		return
	}

	// Soft delete by setting is_active = false
	result, err := h.db.Exec(`
		UPDATE child_profiles cp
		SET is_active = false, updated_at = $1
		FROM child_guardians cg
		WHERE cp.id = cg.child_id
		  AND cp.id = $2
		  AND cp.org_id = $3
		  AND cg.user_id = $4
	`, time.Now(), childUUID, orgID, userID)

	if err != nil {
		h.logger.Error("failed to delete child", zap.Error(err))
		c.JSON(http.StatusInternalServerError, models.ErrorResponse{
			Code:    "INTERNAL_ERROR",
			Message: "Failed to delete child",
		})
		return
	}

	rowsAffected, _ := result.RowsAffected()
	if rowsAffected == 0 {
		c.JSON(http.StatusNotFound, models.ErrorResponse{
			Code:    "CHILD_NOT_FOUND",
			Message: "Child not found or you don't have permission",
		})
		return
	}

	c.JSON(http.StatusOK, models.SuccessResponse{Message: "Child removed successfully"})
}
