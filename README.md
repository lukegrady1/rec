# Recreation Department Platform

A modern, multi-tenant SaaS platform for municipal Recreation Departments. Built with Go, React, and PostgreSQL.

## Features

- **Multi-tenant SaaS**: Secure tenant isolation with org-scoped data access
- **Program Management**: Create and manage recreational programs, sessions, and schedules
- **Online Registration**: Streamlined registration flow with capacity management and waitlists
- **Payment Processing**: Integrated Stripe payments with support for refunds and discounts
- **Facility Booking**: Manage facilities with conflict detection and calendar views
- **Communications**: Send targeted announcements via email and SMS
- **Comprehensive Reporting**: Export rosters, revenue reports, and participation data
- **Mobile-First Design**: Responsive UI optimized for all devices
- **WCAG 2.1 AA Accessible**: Fully accessible interface

## Tech Stack

### Backend
- Go 1.22+
- Gin (HTTP router)
- sqlc (type-safe SQL)
- PostgreSQL 14+
- golang-migrate (migrations)
- Asynq (background jobs with Redis)
- Zap (structured logging)

### Frontend
- React 18 + TypeScript
- Vite
- TanStack Query (data fetching)
- React Router (routing)
- TailwindCSS + shadcn/ui (styling)
- react-hook-form + zod (forms)

### Infrastructure
- Docker & Docker Compose
- PostgreSQL
- Redis
- MinIO (S3-compatible storage)
- GitHub Actions (CI/CD)

## Quick Start

### Prerequisites

- Docker and Docker Compose
- Go 1.22+ (for local development)
- Node.js 18+ (for local development)

### Run with Docker Compose

1. Clone the repository:
```bash
git clone <repo-url>
cd rec
```

2. Copy environment variables:
```bash
cp .env.example .env
```

3. Start all services:
```bash
docker compose up
```

4. Run migrations:
```bash
docker compose exec api migrate -path /migrations -database "${POSTGRES_DSN}" up
```

5. Seed demo data:
```bash
docker compose exec api /app/seed
```

6. Access the application:
- Frontend: http://localhost:5173
- API: http://localhost:8080
- Demo org: http://sterling.localhost:5173

### Local Development

#### Backend (API)

```bash
cd apps/api

# Install dependencies
go mod download

# Run migrations
make migrate-up

# Run the API
go run cmd/api/main.go
```

#### Frontend (Web)

```bash
cd apps/web

# Install dependencies
npm install

# Run dev server
npm run dev
```

#### Background Jobs

```bash
cd apps/jobs

# Run the worker
go run main.go
```

## Architecture

- **Multi-tenant**: Every request is scoped to an organization via subdomain or header
- **RBAC**: Role-based access control (ADMIN, STAFF, COACH, PARENT, VIEWER)
- **JWT Auth**: Access tokens (15m) + rotating refresh tokens (30d)
- **Audit Logging**: All critical actions logged for compliance
- **Background Jobs**: Email, SMS, and seat promotion handled asynchronously

## Database Migrations

Create a new migration:
```bash
migrate create -ext sql -dir infrastructure/migrations -seq <migration_name>
```

Apply migrations:
```bash
migrate -path infrastructure/migrations -database "${POSTGRES_DSN}" up
```

Rollback:
```bash
migrate -path infrastructure/migrations -database "${POSTGRES_DSN}" down 1
```

## API Documentation

API documentation is available via OpenAPI spec at `/api/v1/docs` when running in development mode.

## Testing

### Backend Tests
```bash
cd apps/api
go test ./...
```

### Frontend Tests
```bash
cd apps/web
npm test
```

### E2E Tests
```bash
cd apps/web
npm run test:e2e
```

## Deployment

See [docs/deployment.md](docs/deployment.md) for production deployment instructions.

## Security

See [docs/security.md](docs/security.md) for security practices and compliance information.

## Contributing

1. Create a feature branch
2. Make your changes
3. Run tests
4. Submit a pull request

## License

Copyright © 2025. All rights reserved.

## Support

For issues and questions, please open a GitHub issue.
