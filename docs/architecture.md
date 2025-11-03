# Architecture

## Overview

The Recreation Department Platform is a multi-tenant SaaS application built with a modern microservices-inspired architecture. The system is designed for scalability, security, and ease of maintenance.

## System Architecture

```
┌─────────────────────────────────────────────────────────────┐
│                         Clients                              │
│  (Web Browser, Mobile PWA, Third-party Integrations)        │
└──────────────────┬──────────────────────────────────────────┘
                   │
                   ├─────────┐
                   │         │
┌──────────────────▼─┐   ┌──▼──────────────┐
│   React Frontend   │   │  External APIs   │
│  (Vite + TypeScript)   │  (Stripe, Email) │
└──────────────────┬─┘   └────────┬─────────┘
                   │              │
                   │              │
┌──────────────────▼──────────────▼─────────────────────┐
│                  Go API Server                         │
│            (Gin + JWT + Middleware)                    │
│                                                         │
│  ┌─────────────────────────────────────────────────┐  │
│  │              Business Logic                      │  │
│  │  Programs │ Registrations │ Facilities │ etc.   │  │
│  └─────────────────────────────────────────────────┘  │
└──────────────────┬─────────────┬──────────────────────┘
                   │             │
        ┌──────────┘             └──────────┐
        │                                    │
┌───────▼─────────┐                 ┌───────▼────────┐
│   PostgreSQL    │                 │     Redis      │
│  (Primary Data) │                 │   (Sessions,   │
│                 │                 │   Queue, Cache)│
└─────────────────┘                 └────────────────┘
        │
        │
┌───────▼─────────┐
│  Asynq Workers  │
│  (Background    │
│   Jobs)         │
└─────────────────┘
```

## Components

### 1. Frontend (React + TypeScript)

**Tech Stack:**
- React 18
- TypeScript
- Vite (build tool)
- TanStack Query (data fetching)
- React Router (routing)
- TailwindCSS + shadcn/ui (styling)
- react-hook-form + zod (forms)

**Key Features:**
- Mobile-first, responsive design
- Optimistic updates
- Client-side caching
- Automatic token refresh
- WCAG 2.1 AA accessible

### 2. Backend API (Go + Gin)

**Tech Stack:**
- Go 1.22+
- Gin (HTTP framework)
- sqlc (type-safe SQL)
- golang-jwt (JWT authentication)
- Zap (structured logging)

**Key Features:**
- RESTful API design
- JWT-based authentication
- Multi-tenant isolation
- Role-based access control (RBAC)
- Comprehensive audit logging
- Rate limiting
- Structured error responses

### 3. Database (PostgreSQL 14+)

**Design Principles:**
- Multi-tenant with org_id scoping
- Row-level security via queries
- ACID compliance
- Optimized indexes
- Exclusion constraints for conflict prevention

**Key Tables:**
- `organizations` - Tenant data
- `users` - Platform accounts
- `org_memberships` - Tenant-user relationships with roles
- `programs` - Recreational programs
- `participants` - Program participants
- `registrations` - Program enrollments
- `facilities` - Physical locations
- `bookings` - Facility reservations
- `payments` - Payment transactions
- `announcements` - Communications

### 4. Background Jobs (Asynq + Redis)

**Tasks:**
- Email dispatch
- SMS notifications
- Waitlist seat promotion
- Report generation
- Calendar synchronization

### 5. Object Storage (S3-compatible)

**Uses:**
- User uploads (waivers, photos)
- Generated reports
- Exported data
- Document storage

## Security Architecture

### Authentication Flow

1. User logs in with email/password
2. Server validates credentials
3. Server generates:
   - Short-lived JWT access token (15 minutes)
   - Long-lived refresh token (30 days, stored in HttpOnly cookie)
4. Client stores access token in localStorage
5. Client includes access token in Authorization header for API calls
6. When access token expires, client uses refresh token to get new access token
7. Refresh tokens are rotated on use

### Authorization (RBAC)

**Roles:**
- **ADMIN**: Full org access, billing, user management
- **STAFF**: Manage programs, facilities, registrations
- **COACH**: View rosters, schedules, attendance
- **PARENT**: Register family, view own data
- **VIEWER**: Read-only access

**Enforcement:**
- Middleware checks JWT claims
- Org membership verified per request
- Role checked against required permissions
- All queries scoped to `org_id`

### Tenant Isolation

- Every resource tied to `org_id`
- Composite indexes: `(org_id, ...)`
- Middleware extracts org from subdomain or header
- Queries ALWAYS include `WHERE org_id = $1`
- No cross-org joins allowed

## Data Flow

### Example: Create Registration

1. Parent logs in (JWT token issued)
2. Parent navigates to program page (org extracted from subdomain)
3. Parent clicks "Register"
4. Frontend validates participant age, sends POST to `/api/v1/orgs/:slug/registrations`
5. API middleware:
   - Validates JWT
   - Loads org by slug
   - Checks user membership in org
6. Handler validates:
   - Program exists and belongs to org
   - Participant belongs to user/org
   - Capacity check (atomic transaction)
7. If full:
   - Registration created with `status='WAITLIST'`
8. Else:
   - Registration created with `status='ACTIVE'`
   - Payment intent created with Stripe
9. Response includes payment client secret
10. Frontend redirects to payment page
11. On payment success:
    - Webhook updates payment status
    - Email job queued
12. Parent receives confirmation email

## Scalability Considerations

### Current Design (Phase 1)
- Monolithic API (single service)
- Postgres single instance with replicas
- Redis single instance
- Suitable for 100-1000 organizations

### Future Enhancements (Phase 2+)
- Horizontal API scaling (stateless)
- Database read replicas
- Redis cluster
- CDN for static assets
- Microservices extraction (payments, notifications)

## Deployment Architecture

### Development
- Docker Compose
- Hot reload for both API and frontend

### Staging/Production
- Kubernetes or Docker Swarm
- PostgreSQL managed service (AWS RDS, GCP Cloud SQL)
- Redis managed service
- S3 or equivalent for storage
- Load balancer with SSL termination
- Horizontal pod autoscaling

## Monitoring & Observability

### Metrics
- Request rate, latency (p50, p95, p99)
- Error rates by endpoint
- Database query performance
- Background job queue depth

### Logging
- Structured JSON logs (Zap)
- Correlation via request_id
- Log levels: debug, info, warn, error

### Tracing
- OpenTelemetry (optional)
- Distributed tracing across services

### Alerts
- High error rate
- Slow API responses
- Database connection issues
- Payment failures
- Failed background jobs

## Technology Choices

### Why Go for Backend?
- Excellent performance
- Strong typing
- Great concurrency model (goroutines)
- Small binary size
- Fast compilation

### Why React for Frontend?
- Component reusability
- Large ecosystem
- Strong TypeScript support
- Excellent developer experience

### Why PostgreSQL?
- ACID compliance critical for payments
- Robust constraint system
- Excellent JSON support
- Proven at scale

### Why Redis?
- Fast in-memory operations
- Built-in pub/sub
- Asynq integration
- Session storage

## Future Architecture Evolution

### Phase 2: Enhanced Features
- Real-time updates (WebSockets)
- Mobile native apps (React Native)
- GraphQL API option

### Phase 3: Advanced Analytics
- Data warehouse (Snowflake, BigQuery)
- BI dashboards
- Machine learning for demand forecasting

### Phase 4: Platform Expansion
- Public API for third-party integrations
- Webhook system
- Plugin architecture
