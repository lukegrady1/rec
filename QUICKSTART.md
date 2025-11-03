# Quick Start Guide

Get the Recreation Department Platform running in 5 minutes.

## Prerequisites

- [Docker Desktop](https://www.docker.com/products/docker-desktop) installed
- [Git](https://git-scm.com/downloads) installed

That's it! Docker handles everything else.

## Step 1: Clone the Repository

```bash
git clone <your-repo-url>
cd rec
```

## Step 2: Set Up Environment

```bash
cp .env.example .env
```

The default `.env` values work for local development. No changes needed!

## Step 3: Start the Application

```bash
docker compose up
```

This will:
- Start PostgreSQL database
- Start Redis cache
- Start MinIO (S3) storage
- Build and run the Go API
- Build and run the React frontend

**First time?** Docker will download images and build containers. This takes 3-5 minutes.

**Subsequent starts?** Much faster, typically under 30 seconds.

## Step 4: Run Database Migrations

In a new terminal:

```bash
# Install golang-migrate (one time only)
go install -tags 'postgres' github.com/golang-migrate/migrate/v4/cmd/migrate@latest

# Run migrations
cd apps/api
make migrate-up
```

## Step 5: Access the Application

Open your browser to:

**Frontend**: [http://localhost:5173](http://localhost:5173)

You should see the Recreation Department Platform home page!

**API Health Check**: [http://localhost:8080/healthz](http://localhost:8080/healthz)

Should return:
```json
{
  "status": "healthy",
  "database": "connected"
}
```

## Step 6: Create Your First Account

1. Click "Get Started" or "Sign In"
2. Click "Sign up"
3. Fill in your details:
   - Email: `admin@example.com`
   - Password: `password123` (minimum 8 characters)
   - First Name: `Admin`
   - Last Name: `User`
4. Click "Create Account"

You're now logged in! 🎉

## What's Next?

### Explore the API

Try making API calls:

```bash
# Register a user
curl -X POST http://localhost:8080/api/v1/auth/register \
  -H "Content-Type: application/json" \
  -d '{
    "email": "test@example.com",
    "password": "securepass123",
    "first_name": "Test",
    "last_name": "User"
  }'

# Login
curl -X POST http://localhost:8080/api/v1/auth/login \
  -H "Content-Type: application/json" \
  -d '{
    "email": "test@example.com",
    "password": "securepass123"
  }'
```

### View the Database

Connect to PostgreSQL:

```bash
docker compose exec postgres psql -U recuser -d rec
```

Useful commands:
```sql
-- List tables
\dt

-- View organizations
SELECT * FROM organizations;

-- View users
SELECT id, email, first_name, last_name FROM users;

-- Exit
\q
```

### Check the Logs

```bash
# API logs
docker compose logs -f api

# Frontend logs
docker compose logs -f web

# All logs
docker compose logs -f
```

### MinIO Storage Console

Access MinIO at: [http://localhost:9001](http://localhost:9001)

- Username: `minio`
- Password: `minio123`

## Troubleshooting

### Port Already in Use

If you see errors about ports 5173, 8080, 5432, 6379, or 9000 being in use:

```bash
# Stop conflicting services or change ports in docker-compose.yml
# For example, to use different ports:
# Edit docker-compose.yml and change:
# ports:
#   - "5174:5173"  # Changed from 5173
```

### Database Connection Failed

```bash
# Ensure PostgreSQL is healthy
docker compose ps

# Restart if needed
docker compose restart postgres

# Check logs
docker compose logs postgres
```

### Can't Access Frontend

```bash
# Rebuild the frontend
docker compose up --build web

# Check if it's running
docker compose ps web
```

### Reset Everything

To start fresh:

```bash
# Stop all services
docker compose down

# Remove volumes (deletes all data)
docker compose down -v

# Start again
docker compose up
```

## Development Mode

### Run Backend Locally (outside Docker)

```bash
cd apps/api

# Install dependencies
go mod download

# Set environment variables
export POSTGRES_DSN="postgres://recuser:recpass@localhost:5432/rec?sslmode=disable"
export REDIS_URL="redis://localhost:6379"
export JWT_SECRET="dev_jwt_secret"
export REFRESH_TOKEN_SECRET="dev_refresh_secret"

# Run the API
go run cmd/api/main.go
```

### Run Frontend Locally (outside Docker)

```bash
cd apps/web

# Install dependencies
npm install

# Start dev server
npm run dev
```

Now you can edit code and see changes instantly!

## Common Tasks

### Create a New Migration

```bash
cd apps/api
make migrate-create name=add_user_preferences
```

### Run Tests

```bash
# Backend tests
cd apps/api
go test ./...

# Frontend tests
cd apps/web
npm test
```

### Build for Production

```bash
# Build API binary
cd apps/api
go build -o bin/api cmd/api/main.go

# Build frontend
cd apps/web
npm run build
```

## Next Steps

1. **Read the docs**: Check out `/docs` folder
   - [Architecture](docs/architecture.md)
   - [API Documentation](docs/api.md)
   - [Security](docs/security.md)

2. **Create seed data**: (Coming soon)
   ```bash
   docker compose exec api /app/seed
   ```

3. **Explore the code**:
   - Backend: `apps/api/internal/handlers/`
   - Frontend: `apps/web/src/features/`
   - Database: `infrastructure/migrations/`

4. **Start building**:
   - Implement program CRUD handlers
   - Build the admin dashboard
   - Add Stripe payments
   - Create email templates

## Getting Help

- **Documentation**: See `/docs` folder
- **API Reference**: [docs/api.md](docs/api.md)
- **Issues**: Open a GitHub issue
- **Questions**: Ask in team chat

## Useful Commands Cheat Sheet

```bash
# Start everything
docker compose up

# Start in background
docker compose up -d

# Stop everything
docker compose down

# View logs
docker compose logs -f [service]

# Rebuild a service
docker compose up --build [service]

# Run a command in a container
docker compose exec [service] [command]

# Remove all data
docker compose down -v

# Run migrations
cd apps/api && make migrate-up

# Run tests
cd apps/api && go test ./...
cd apps/web && npm test
```

Happy coding! 🚀
