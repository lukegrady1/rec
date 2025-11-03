package models

import (
	"time"

	"github.com/google/uuid"
)

// Organization represents a tenant
type Organization struct {
	ID           uuid.UUID  `json:"id"`
	Name         string     `json:"name"`
	Slug         string     `json:"slug"`
	Timezone     string     `json:"timezone"`
	LogoURL      *string    `json:"logo_url,omitempty"`
	PrimaryColor *string    `json:"primary_color,omitempty"`
	CreatedAt    time.Time  `json:"created_at"`
	UpdatedAt    time.Time  `json:"updated_at"`
}

// User represents a platform account
type User struct {
	ID            uuid.UUID  `json:"id"`
	Email         string     `json:"email"`
	PasswordHash  string     `json:"-"`
	FirstName     *string    `json:"first_name,omitempty"`
	LastName      *string    `json:"last_name,omitempty"`
	Phone         *string    `json:"phone,omitempty"`
	IsSuperAdmin  bool       `json:"is_superadmin"`
	EmailVerified bool       `json:"email_verified"`
	CreatedAt     time.Time  `json:"created_at"`
	UpdatedAt     time.Time  `json:"updated_at"`
	LastLoginAt   *time.Time `json:"last_login_at,omitempty"`
}

// Role represents user roles within an organization
type Role string

const (
	RoleAdmin  Role = "ADMIN"
	RoleStaff  Role = "STAFF"
	RoleCoach  Role = "COACH"
	RoleParent Role = "PARENT"
	RoleViewer Role = "VIEWER"
)

// OrgMembership represents a user's membership in an organization
type OrgMembership struct {
	ID        uuid.UUID `json:"id"`
	OrgID     uuid.UUID `json:"org_id"`
	UserID    uuid.UUID `json:"user_id"`
	Role      Role      `json:"role"`
	CreatedAt time.Time `json:"created_at"`
	UpdatedAt time.Time `json:"updated_at"`
}

// Participant represents someone participating in programs
type Participant struct {
	ID                     uuid.UUID  `json:"id"`
	OrgID                  uuid.UUID  `json:"org_id"`
	GuardianUserID         *uuid.UUID `json:"guardian_user_id,omitempty"`
	FirstName              string     `json:"first_name"`
	LastName               string     `json:"last_name"`
	DOB                    *time.Time `json:"dob,omitempty"`
	Gender                 *string    `json:"gender,omitempty"`
	MedicalNotes           *string    `json:"medical_notes,omitempty"`
	EmergencyContactName   *string    `json:"emergency_contact_name,omitempty"`
	EmergencyContactPhone  *string    `json:"emergency_contact_phone,omitempty"`
	CreatedAt              time.Time  `json:"created_at"`
	UpdatedAt              time.Time  `json:"updated_at"`
}

// Program represents a recreational program
type Program struct {
	ID                  uuid.UUID  `json:"id"`
	OrgID               uuid.UUID  `json:"org_id"`
	Title               string     `json:"title"`
	Description         *string    `json:"description,omitempty"`
	Season              *string    `json:"season,omitempty"`
	SportType           *string    `json:"sport_type,omitempty"`
	MinAge              *int       `json:"min_age,omitempty"`
	MaxAge              *int       `json:"max_age,omitempty"`
	Capacity            *int       `json:"capacity,omitempty"`
	PriceCents          int        `json:"price_cents"`
	RegistrationOpens   *time.Time `json:"registration_opens,omitempty"`
	RegistrationCloses  *time.Time `json:"registration_closes,omitempty"`
	StartDate           *time.Time `json:"start_date,omitempty"`
	EndDate             *time.Time `json:"end_date,omitempty"`
	WaitlistEnabled     bool       `json:"waitlist_enabled"`
	Active              bool       `json:"active"`
	CreatedAt           time.Time  `json:"created_at"`
	UpdatedAt           time.Time  `json:"updated_at"`
}

// RegistrationStatus represents the status of a registration
type RegistrationStatus string

const (
	RegistrationActive   RegistrationStatus = "ACTIVE"
	RegistrationWaitlist RegistrationStatus = "WAITLIST"
	RegistrationCancelled RegistrationStatus = "CANCELLED"
	RegistrationRefunded RegistrationStatus = "REFUNDED"
)

// Registration represents a participant's registration in a program
type Registration struct {
	ID            uuid.UUID          `json:"id"`
	OrgID         uuid.UUID          `json:"org_id"`
	ProgramID     uuid.UUID          `json:"program_id"`
	ParticipantID uuid.UUID          `json:"participant_id"`
	Status        RegistrationStatus `json:"status"`
	RegisteredAt  time.Time          `json:"registered_at"`
	CancelledAt   *time.Time         `json:"cancelled_at,omitempty"`
	Notes         *string            `json:"notes,omitempty"`
	CreatedAt     time.Time          `json:"created_at"`
	UpdatedAt     time.Time          `json:"updated_at"`
}

// Facility represents a physical location
type Facility struct {
	ID           uuid.UUID `json:"id"`
	OrgID        uuid.UUID `json:"org_id"`
	Name         string    `json:"name"`
	FacilityType *string   `json:"facility_type,omitempty"`
	Address      *string   `json:"address,omitempty"`
	GeoLat       *float64  `json:"geo_lat,omitempty"`
	GeoLng       *float64  `json:"geo_lng,omitempty"`
	Capacity     *int      `json:"capacity,omitempty"`
	Amenities    []string  `json:"amenities,omitempty"`
	Notes        *string   `json:"notes,omitempty"`
	Active       bool      `json:"active"`
	CreatedAt    time.Time `json:"created_at"`
	UpdatedAt    time.Time `json:"updated_at"`
}

// BookingStatus represents the status of a booking
type BookingStatus string

const (
	BookingPending   BookingStatus = "PENDING"
	BookingConfirmed BookingStatus = "CONFIRMED"
	BookingCancelled BookingStatus = "CANCELLED"
)

// Booking represents a facility reservation
type Booking struct {
	ID          uuid.UUID     `json:"id"`
	OrgID       uuid.UUID     `json:"org_id"`
	FacilityID  uuid.UUID     `json:"facility_id"`
	ProgramID   *uuid.UUID    `json:"program_id,omitempty"`
	Title       string        `json:"title"`
	Description *string       `json:"description,omitempty"`
	StartsAt    time.Time     `json:"starts_at"`
	EndsAt      time.Time     `json:"ends_at"`
	Status      BookingStatus `json:"status"`
	CreatedBy   *uuid.UUID    `json:"created_by,omitempty"`
	CreatedAt   time.Time     `json:"created_at"`
	UpdatedAt   time.Time     `json:"updated_at"`
}

// PaymentStatus represents the status of a payment
type PaymentStatus string

const (
	PaymentRequiresPayment PaymentStatus = "REQUIRES_PAYMENT"
	PaymentProcessing      PaymentStatus = "PROCESSING"
	PaymentSucceeded       PaymentStatus = "SUCCEEDED"
	PaymentRefunded        PaymentStatus = "REFUNDED"
	PaymentFailed          PaymentStatus = "FAILED"
	PaymentCancelled       PaymentStatus = "CANCELLED"
)

// Payment represents a payment transaction
type Payment struct {
	ID                    uuid.UUID     `json:"id"`
	OrgID                 uuid.UUID     `json:"org_id"`
	RegistrationID        *uuid.UUID    `json:"registration_id,omitempty"`
	UserID                *uuid.UUID    `json:"user_id,omitempty"`
	StripePaymentIntent   *string       `json:"stripe_payment_intent,omitempty"`
	StripeChargeID        *string       `json:"stripe_charge_id,omitempty"`
	AmountCents           int           `json:"amount_cents"`
	Currency              string        `json:"currency"`
	Status                PaymentStatus `json:"status"`
	PaymentMethod         *string       `json:"payment_method,omitempty"`
	Description           *string       `json:"description,omitempty"`
	Metadata              interface{}   `json:"metadata,omitempty"`
	CreatedAt             time.Time     `json:"created_at"`
	UpdatedAt             time.Time     `json:"updated_at"`
}

// Announcement represents a message to users
type Announcement struct {
	ID        uuid.UUID   `json:"id"`
	OrgID     uuid.UUID   `json:"org_id"`
	Title     string      `json:"title"`
	Body      string      `json:"body"`
	Audience  interface{} `json:"audience"`
	SendEmail bool        `json:"send_email"`
	SendSMS   bool        `json:"send_sms"`
	CreatedBy *uuid.UUID  `json:"created_by,omitempty"`
	SentAt    *time.Time  `json:"sent_at,omitempty"`
	CreatedAt time.Time   `json:"created_at"`
	UpdatedAt time.Time   `json:"updated_at"`
}

// HouseholdMemberRole represents the role of a user in a household
type HouseholdMemberRole string

const (
	HouseholdRolePrimary          HouseholdMemberRole = "PRIMARY"
	HouseholdRoleGuardian         HouseholdMemberRole = "GUARDIAN"
	HouseholdRoleEmergencyContact HouseholdMemberRole = "EMERGENCY_CONTACT"
)

// Household represents a family unit
type Household struct {
	ID                   uuid.UUID  `json:"id"`
	OrgID                uuid.UUID  `json:"org_id"`
	Name                 string     `json:"name"`
	PrimaryContactUserID *uuid.UUID `json:"primary_contact_user_id,omitempty"`
	AddressLine1         *string    `json:"address_line1,omitempty"`
	AddressLine2         *string    `json:"address_line2,omitempty"`
	City                 *string    `json:"city,omitempty"`
	State                *string    `json:"state,omitempty"`
	Zip                  *string    `json:"zip,omitempty"`
	CreatedAt            time.Time  `json:"created_at"`
	UpdatedAt            time.Time  `json:"updated_at"`
}

// HouseholdMember represents a user's membership in a household
type HouseholdMember struct {
	ID          uuid.UUID           `json:"id"`
	HouseholdID uuid.UUID           `json:"household_id"`
	UserID      uuid.UUID           `json:"user_id"`
	Role        HouseholdMemberRole `json:"role"`
	CreatedAt   time.Time           `json:"created_at"`
}

// ChildGender represents gender options for child profiles
type ChildGender string

const (
	GenderMale             ChildGender = "MALE"
	GenderFemale           ChildGender = "FEMALE"
	GenderOther            ChildGender = "OTHER"
	GenderPreferNotToSay   ChildGender = "PREFER_NOT_TO_SAY"
)

// ChildProfile represents a child in a household
type ChildProfile struct {
	ID                           uuid.UUID    `json:"id"`
	OrgID                        uuid.UUID    `json:"org_id"`
	HouseholdID                  uuid.UUID    `json:"household_id"`
	FirstName                    string       `json:"first_name"`
	LastName                     string       `json:"last_name"`
	DOB                          time.Time    `json:"dob"`
	Gender                       *ChildGender `json:"gender,omitempty"`
	Grade                        *string      `json:"grade,omitempty"`
	School                       *string      `json:"school,omitempty"`
	JerseySize                   *string      `json:"jersey_size,omitempty"`
	MedicalNotes                 *string      `json:"medical_notes,omitempty"`
	Allergies                    *string      `json:"allergies,omitempty"`
	Medications                  *string      `json:"medications,omitempty"`
	SpecialNeeds                 *string      `json:"special_needs,omitempty"`
	EmergencyContactName         *string      `json:"emergency_contact_name,omitempty"`
	EmergencyContactPhone        *string      `json:"emergency_contact_phone,omitempty"`
	EmergencyContactRelationship *string      `json:"emergency_contact_relationship,omitempty"`
	DoctorName                   *string      `json:"doctor_name,omitempty"`
	DoctorPhone                  *string      `json:"doctor_phone,omitempty"`
	InsuranceProvider            *string      `json:"insurance_provider,omitempty"`
	InsurancePolicyNumber        *string      `json:"insurance_policy_number,omitempty"`
	AvatarURL                    *string      `json:"avatar_url,omitempty"`
	IsActive                     bool         `json:"is_active"`
	CreatedAt                    time.Time    `json:"created_at"`
	UpdatedAt                    time.Time    `json:"updated_at"`
}

// ChildGuardian represents the relationship between a child and their guardian
type ChildGuardian struct {
	ID           uuid.UUID `json:"id"`
	ChildID      uuid.UUID `json:"child_id"`
	UserID       uuid.UUID `json:"user_id"`
	Relationship string    `json:"relationship"` // 'PARENT', 'GRANDPARENT', 'GUARDIAN', etc.
	CanRegister  bool      `json:"can_register"`
	CanPickup    bool      `json:"can_pickup"`
	CreatedAt    time.Time `json:"created_at"`
}

// ErrorResponse represents an API error response
type ErrorResponse struct {
	Code        string                 `json:"code"`
	Message     string                 `json:"message"`
	FieldErrors map[string]string      `json:"field_errors,omitempty"`
	Meta        map[string]interface{} `json:"meta,omitempty"`
}

// SuccessResponse represents a successful API response
type SuccessResponse struct {
	Data    interface{} `json:"data,omitempty"`
	Message string      `json:"message,omitempty"`
	Meta    interface{} `json:"meta,omitempty"`
}

// PaginationMeta represents pagination metadata
type PaginationMeta struct {
	Page       int   `json:"page"`
	Limit      int   `json:"limit"`
	TotalItems int64 `json:"total_items"`
	TotalPages int   `json:"total_pages"`
}
