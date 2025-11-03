# API Documentation

## Base URL

```
Development: http://localhost:8080/api/v1
Production: https://api.yourapp.com/api/v1
```

## Authentication

### Register

Create a new user account.

```http
POST /auth/register
Content-Type: application/json

{
  "email": "user@example.com",
  "password": "securepassword",
  "first_name": "John",
  "last_name": "Doe",
  "phone": "+15551234567"
}
```

**Response 201:**
```json
{
  "access_token": "eyJhbGc...",
  "token_type": "Bearer",
  "expires_in": 900,
  "user": {
    "id": "uuid",
    "email": "user@example.com",
    "first_name": "John",
    "last_name": "Doe",
    "is_superadmin": false,
    "created_at": "2025-01-15T10:00:00Z"
  }
}
```

### Login

Authenticate and receive tokens.

```http
POST /auth/login
Content-Type: application/json

{
  "email": "user@example.com",
  "password": "securepassword"
}
```

**Response 200:** Same as register response

### Refresh Token

Get a new access token using refresh token cookie.

```http
POST /auth/refresh
Cookie: refresh_token=<token>
```

**Response 200:**
```json
{
  "access_token": "eyJhbGc...",
  "token_type": "Bearer",
  "expires_in": 900
}
```

### Logout

Revoke refresh token.

```http
POST /auth/logout
Authorization: Bearer <access_token>
Cookie: refresh_token=<token>
```

**Response 200:**
```json
{
  "message": "Logged out successfully"
}
```

### Get Profile

Get current user's profile and organizations.

```http
GET /me
Authorization: Bearer <access_token>
```

**Response 200:**
```json
{
  "user": {
    "id": "uuid",
    "email": "user@example.com",
    "first_name": "John",
    "last_name": "Doe",
    "is_superadmin": false
  },
  "organizations": [
    {
      "id": "uuid",
      "name": "Sterling Parks & Rec",
      "slug": "sterling",
      "role": "PARENT"
    }
  ]
}
```

## Programs

All program endpoints require authentication and org context.

### List Programs

```http
GET /orgs/:orgSlug/programs?page=1&limit=20&season=Fall%202025&active=true
Authorization: Bearer <access_token>
X-Org-Slug: sterling
```

**Query Parameters:**
- `page` (int, default: 1)
- `limit` (int, default: 20, max: 100)
- `season` (string, optional)
- `sport_type` (string, optional)
- `active` (bool, optional)

**Response 200:**
```json
{
  "data": [
    {
      "id": "uuid",
      "org_id": "uuid",
      "title": "U10 Soccer Fall 2025",
      "description": "Youth soccer program for ages 8-10",
      "season": "Fall 2025",
      "sport_type": "Soccer",
      "min_age": 8,
      "max_age": 10,
      "capacity": 24,
      "price_cents": 15000,
      "registration_opens": "2025-08-01T00:00:00Z",
      "registration_closes": "2025-09-15T23:59:59Z",
      "start_date": "2025-09-20",
      "end_date": "2025-11-15",
      "waitlist_enabled": true,
      "active": true,
      "created_at": "2025-01-01T10:00:00Z"
    }
  ],
  "meta": {
    "page": 1,
    "limit": 20,
    "total_items": 42,
    "total_pages": 3
  }
}
```

### Create Program

```http
POST /orgs/:orgSlug/programs
Authorization: Bearer <access_token>
X-Org-Slug: sterling
Content-Type: application/json

{
  "title": "U10 Soccer Fall 2025",
  "description": "Youth soccer program for ages 8-10",
  "season": "Fall 2025",
  "sport_type": "Soccer",
  "min_age": 8,
  "max_age": 10,
  "capacity": 24,
  "price_cents": 15000,
  "registration_opens": "2025-08-01T00:00:00Z",
  "registration_closes": "2025-09-15T23:59:59Z",
  "start_date": "2025-09-20",
  "end_date": "2025-11-15",
  "waitlist_enabled": true
}
```

**Required Roles:** ADMIN, STAFF

**Response 201:** Returns created program object

### Get Program

```http
GET /orgs/:orgSlug/programs/:id
Authorization: Bearer <access_token>
X-Org-Slug: sterling
```

**Response 200:** Returns program object

### Update Program

```http
PATCH /orgs/:orgSlug/programs/:id
Authorization: Bearer <access_token>
X-Org-Slug: sterling
Content-Type: application/json

{
  "capacity": 30,
  "registration_closes": "2025-09-20T23:59:59Z"
}
```

**Required Roles:** ADMIN, STAFF

**Response 200:** Returns updated program object

### Delete Program

```http
DELETE /orgs/:orgSlug/programs/:id
Authorization: Bearer <access_token>
X-Org-Slug: sterling
```

**Required Roles:** ADMIN

**Response 204:** No content

## Participants

### List Participants

```http
GET /orgs/:orgSlug/participants?guardian_user_id=uuid
Authorization: Bearer <access_token>
X-Org-Slug: sterling
```

**Query Parameters:**
- `guardian_user_id` (uuid, optional) - Filter by guardian
- `page`, `limit` - Pagination

**Response 200:** Paginated list of participants

### Create Participant

```http
POST /orgs/:orgSlug/participants
Authorization: Bearer <access_token>
X-Org-Slug: sterling
Content-Type: application/json

{
  "first_name": "Emma",
  "last_name": "Smith",
  "dob": "2015-03-15",
  "gender": "Female",
  "emergency_contact_name": "Jane Smith",
  "emergency_contact_phone": "+15551234567"
}
```

**Response 201:** Returns created participant

## Registrations

### Create Registration

```http
POST /orgs/:orgSlug/registrations
Authorization: Bearer <access_token>
X-Org-Slug: sterling
Content-Type: application/json

{
  "program_id": "uuid",
  "participant_id": "uuid"
}
```

**Business Logic:**
- Validates participant age against program requirements
- Checks capacity; adds to waitlist if full
- Creates payment intent if registration is ACTIVE

**Response 201:**
```json
{
  "registration": {
    "id": "uuid",
    "program_id": "uuid",
    "participant_id": "uuid",
    "status": "ACTIVE",
    "registered_at": "2025-01-15T10:00:00Z"
  },
  "payment": {
    "id": "uuid",
    "amount_cents": 15000,
    "currency": "USD",
    "stripe_client_secret": "pi_xxx_secret_yyy"
  }
}
```

### List Registrations

```http
GET /orgs/:orgSlug/registrations?program_id=uuid&status=ACTIVE
Authorization: Bearer <access_token>
X-Org-Slug: sterling
```

**Query Parameters:**
- `program_id` (uuid, optional)
- `participant_id` (uuid, optional)
- `status` (enum, optional): ACTIVE, WAITLIST, CANCELLED, REFUNDED

**Response 200:** Paginated list of registrations

### Cancel Registration

```http
DELETE /orgs/:orgSlug/registrations/:id
Authorization: Bearer <access_token>
X-Org-Slug: sterling
```

**Required Roles:** ADMIN, STAFF

**Response 200:**
```json
{
  "message": "Registration cancelled successfully"
}
```

## Facilities

### List Facilities

```http
GET /orgs/:orgSlug/facilities?active=true
Authorization: Bearer <access_token>
X-Org-Slug: sterling
```

**Response 200:** Paginated list of facilities

### Create Facility

```http
POST /orgs/:orgSlug/facilities
Authorization: Bearer <access_token>
X-Org-Slug: sterling
Content-Type: application/json

{
  "name": "Field 1",
  "facility_type": "Soccer Field",
  "address": "123 Park Ave, Sterling, VA 20164",
  "geo_lat": 39.0068,
  "geo_lng": -77.4286,
  "capacity": 100,
  "amenities": ["Lights", "Restrooms", "Parking"]
}
```

**Required Roles:** ADMIN, STAFF

**Response 201:** Returns created facility

## Bookings

### List Bookings

```http
GET /orgs/:orgSlug/bookings?facility_id=uuid&start=2025-01-15&end=2025-01-22
Authorization: Bearer <access_token>
X-Org-Slug: sterling
```

**Query Parameters:**
- `facility_id` (uuid, optional)
- `program_id` (uuid, optional)
- `start` (date, optional) - Filter by start date
- `end` (date, optional) - Filter by end date
- `status` (enum, optional): PENDING, CONFIRMED, CANCELLED

**Response 200:** Paginated list of bookings

### Create Booking

```http
POST /orgs/:orgSlug/bookings
Authorization: Bearer <access_token>
X-Org-Slug: sterling
Content-Type: application/json

{
  "facility_id": "uuid",
  "program_id": "uuid",
  "title": "Soccer Practice",
  "starts_at": "2025-01-20T18:00:00Z",
  "ends_at": "2025-01-20T20:00:00Z"
}
```

**Required Roles:** ADMIN, STAFF

**Conflict Detection:** Returns 409 if facility already booked for that time

**Response 201:** Returns created booking

## Error Responses

### Standard Error Format

```json
{
  "code": "ERROR_CODE",
  "message": "Human-readable error message",
  "field_errors": {
    "email": "Invalid email format",
    "password": "Password too short"
  },
  "meta": {
    "request_id": "uuid"
  }
}
```

### Common Error Codes

- `UNAUTHORIZED` (401) - Missing or invalid token
- `FORBIDDEN` (403) - Insufficient permissions
- `NOT_FOUND` (404) - Resource not found
- `CONFLICT` (409) - Resource conflict (e.g., double booking)
- `VALIDATION_ERROR` (422) - Invalid request data
- `RATE_LIMIT_EXCEEDED` (429) - Too many requests

## Rate Limits

| Endpoint Type | Limit |
|---------------|-------|
| Authentication | 5 req / 5 min |
| General API | 100 req / min |
| File Uploads | 10 req / min |

**Headers:**
- `X-RateLimit-Limit`: Maximum requests allowed
- `X-RateLimit-Remaining`: Requests remaining
- `X-RateLimit-Reset`: Unix timestamp when limit resets

## Pagination

All list endpoints support pagination:

**Query Parameters:**
- `page` (int, default: 1)
- `limit` (int, default: 20, max: 100)

**Response Meta:**
```json
{
  "data": [...],
  "meta": {
    "page": 1,
    "limit": 20,
    "total_items": 150,
    "total_pages": 8
  }
}
```

## Webhooks

### Stripe Webhook

```http
POST /webhooks/stripe
Stripe-Signature: <signature>
Content-Type: application/json
```

Handles Stripe events:
- `payment_intent.succeeded`
- `payment_intent.payment_failed`
- `charge.refunded`

## Future Endpoints (Planned)

- `POST /orgs/:orgSlug/announcements` - Send announcements
- `GET /orgs/:orgSlug/reports/revenue` - Revenue reports
- `GET /orgs/:orgSlug/calendar.ics` - iCal feed
- `POST /orgs/:orgSlug/participants/:id/waivers` - Upload waivers
- `GET /orgs/:orgSlug/analytics` - Analytics dashboard data
