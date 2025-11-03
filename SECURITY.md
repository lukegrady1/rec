# Security Notes

## Development Credentials

This repository includes development credentials in `docker-compose.yml` for local development convenience. **These MUST be changed in production!**

### Default Development Credentials (DO NOT USE IN PRODUCTION):

**PostgreSQL:**
- Username: `recuser`
- Password: `recpass`
- Database: `rec`

**Redis:**
- No authentication (development only)

**MinIO (S3):**
- Access Key: `minio`
- Secret Key: `minio123`

**JWT Secrets (in docker-compose.yml):**
- JWT_SECRET: `dev_jwt_secret_change_in_production`
- REFRESH_TOKEN_SECRET: `dev_refresh_secret_change_in_production`

**PgAdmin:**
- Email: `admin@example.com`
- Password: `admin`

## Production Deployment

For production deployment:

1. **Never commit `.env` files** - Use environment variables or secrets management
2. **Use strong, unique passwords** for all services
3. **Use secure JWT secrets** - Generate with: `openssl rand -base64 32`
4. **Enable SSL/TLS** for all services (PostgreSQL, Redis, S3)
5. **Use managed services** when possible (RDS, ElastiCache, S3)
6. **Implement proper network segmentation**
7. **Enable audit logging**
8. **Regular security updates**

## Environment Variables

Create a `.env` file based on `.env.example` and configure:

```bash
# NEVER commit .env files to Git
# .env is in .gitignore for safety
```

## Secret Management

For production, use:
- AWS Secrets Manager
- Azure Key Vault
- HashiCorp Vault
- Kubernetes Secrets
- Docker Secrets

## Additional Security Measures

1. **Rate Limiting**: Implemented via Redis
2. **CORS**: Configured in API
3. **SQL Injection**: Protected via parameterized queries
4. **XSS**: React escapes by default
5. **CSRF**: Token validation on state-changing operations
6. **Auth**: JWT with refresh token rotation
7. **RBAC**: Role-based access control enforced server-side

## Reporting Security Issues

If you discover a security vulnerability, please email security@yourcompany.com (update this with your actual contact).
