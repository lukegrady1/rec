# Security Documentation

## Overview

This document outlines the security measures implemented in the Recreation Department Platform to protect user data, ensure compliance, and maintain system integrity.

## Authentication & Authorization

### Authentication Mechanism

**JWT-based Authentication:**
- Access tokens: 15-minute lifetime, signed with HS256
- Refresh tokens: 30-day lifetime, opaque tokens stored hashed in database
- Refresh tokens stored in HttpOnly, Secure cookies
- Automatic token rotation on refresh

**Password Security:**
- Bcrypt hashing with cost factor 12
- Minimum 8 characters required
- No password complexity requirements (length > complexity)

**Session Management:**
- Stateless JWT for access tokens
- Refresh tokens tracked in database
- Logout revokes refresh tokens
- All sessions listed per user (future feature)

### Authorization (RBAC)

**Role Hierarchy:**
```
ADMIN > STAFF > COACH > PARENT > VIEWER
```

**Role Permissions:**

| Action | ADMIN | STAFF | COACH | PARENT | VIEWER |
|--------|-------|-------|-------|--------|--------|
| Manage organization | ✓ | - | - | - | - |
| Manage users | ✓ | - | - | - | - |
| Create/edit programs | ✓ | ✓ | - | - | - |
| Manage facilities | ✓ | ✓ | - | - | - |
| View all registrations | ✓ | ✓ | ✓ | - | - |
| Register participants | ✓ | ✓ | - | ✓ | - |
| Send announcements | ✓ | ✓ | - | - | - |
| View reports | ✓ | ✓ | ✓ | - | ✓ |
| Manage payments | ✓ | ✓ | - | - | - |

**Enforcement:**
- Middleware verifies JWT on protected routes
- Role checked before handler execution
- Database queries scope to org_id
- No cross-org data access

## Multi-Tenant Security

### Tenant Isolation

**Database-level:**
- Every tenant-owned table has `org_id` column
- Composite indexes: `(org_id, ...)`
- All queries MUST include `WHERE org_id = $1`
- No joins across organizations without explicit org_id predicate

**Application-level:**
- Middleware extracts org from subdomain or `X-Org-Slug` header
- Validates user membership before processing request
- Context includes org_id for all downstream operations

**Prevention Measures:**
- Code reviews check for missing org_id predicates
- Integration tests verify no cross-org data leakage
- Audit logs track all data access

### Subdomain Routing

- Format: `{org-slug}.example.com`
- Org slug validated against database
- Invalid slugs return 404
- Prevents subdomain takeover via DNS validation

## Data Protection

### Encryption

**In Transit:**
- HTTPS/TLS 1.2+ required for all connections
- Strict-Transport-Security header enforced
- Database connections use TLS in production

**At Rest:**
- Database encryption provided by managed service
- S3 bucket encryption enabled (AES-256)
- Secrets stored in environment variables or secret manager

**Field-level (if needed):**
- Medical notes: encrypt with libsodium/age before storage
- Sensitive PII: evaluate need vs risk

### PII Handling

**Personal Information Stored:**
- Name, email, phone, date of birth
- Emergency contact information
- Medical notes (optional, encrypted if stored)

**Best Practices:**
- Collect only necessary data
- Provide data export for users (GDPR compliance)
- Support data deletion requests
- Mask sensitive data in logs

## Input Validation

### Backend Validation

**Framework:** go-playground/validator

**Rules:**
- Email format validation
- Required fields enforced
- String length limits
- Numeric range checks
- Date format validation

**SQL Injection Prevention:**
- Parameterized queries only (sqlc)
- No string concatenation in SQL
- ORM-level protection (if used)

### Frontend Validation

**Framework:** zod + react-hook-form

**Benefits:**
- Immediate user feedback
- Reduces invalid API calls
- Type-safe validation schemas
- Reusable validation logic

## CORS & CSRF Protection

### CORS Policy

**Allowed Origins:**
- Development: `http://localhost:5173`, `http://localhost:3000`
- Production: Organization's domain only

**Configuration:**
- Credentials: true (for cookies)
- Methods: GET, POST, PUT, PATCH, DELETE, OPTIONS
- Headers: Authorization, Content-Type, X-Org-Slug

### CSRF Protection

**Measures:**
- SameSite=Strict on cookies (where possible)
- CORS restrictions limit cross-origin requests
- JWT in Authorization header (not cookies) for most operations
- Refresh token in HttpOnly cookie (CSRF risk mitigated by strict CORS)

## Rate Limiting

### Implementation

- Redis-backed token bucket algorithm
- Per-user and per-IP limits

### Limits

| Endpoint | Limit |
|----------|-------|
| Auth (login, register) | 5 requests / 5 minutes |
| Password reset | 3 requests / hour |
| General API | 100 requests / minute |
| File uploads | 10 requests / minute |

### Response

- HTTP 429 Too Many Requests
- Retry-After header included
- Exponential backoff recommended

## Audit Logging

### Events Logged

- User authentication (success, failure)
- Resource creation, modification, deletion
- Role changes
- Payment transactions
- Failed authorization attempts
- Administrative actions

### Log Fields

```json
{
  "timestamp": "2025-01-15T10:30:00Z",
  "org_id": "uuid",
  "actor_user_id": "uuid",
  "action": "registration.create",
  "entity": "registration",
  "entity_id": "uuid",
  "ip_address": "192.0.2.1",
  "user_agent": "Mozilla/5.0...",
  "meta": {
    "program_id": "uuid",
    "participant_id": "uuid"
  }
}
```

### Retention

- Logs retained for 90 days (configurable)
- Archived logs stored in S3 for 7 years (compliance)

## Payment Security

### Stripe Integration

- PCI DSS compliance via Stripe
- No card data touches our servers
- Payment Intents API used (SCA-compliant)
- Webhooks authenticated via signature verification

### Payment Flow

1. Backend creates Payment Intent with metadata
2. Frontend loads Stripe.js securely
3. User enters card details (Stripe iframe)
4. Stripe confirms payment
5. Webhook updates payment status in database
6. Email confirmation sent

### Refund Protection

- Refunds require ADMIN/STAFF role
- Audit log created for every refund
- Partial refunds supported
- Refund reason required

## Secrets Management

### Development

- `.env` files (not committed to Git)
- `.env.example` template provided

### Production

- Environment variables
- Kubernetes Secrets
- AWS Secrets Manager / GCP Secret Manager / Azure Key Vault

**Never commit:**
- API keys
- Database passwords
- JWT secrets
- Stripe keys

## Dependency Security

### Practices

- Regular updates via Dependabot
- Automated security scanning (GitHub Advanced Security)
- Pin major versions, allow patch updates
- Review changelogs before updates

### Backend (Go)

- `go mod tidy` to remove unused deps
- `govulncheck` for vulnerability scanning

### Frontend (Node)

- `npm audit` regularly
- Update critical vulnerabilities immediately
- Use `--ignore-scripts` to prevent malicious postinstall hooks

## Compliance & Standards

### WCAG 2.1 AA Accessibility

- Keyboard navigation
- Screen reader support
- Color contrast requirements
- Focus indicators

### GDPR Considerations

- Data export functionality
- Right to erasure support
- Consent management (future)
- Privacy policy linked

### COPPA (Children's Online Privacy Protection Act)

- Parental consent for under-13 participants
- Guardian account required for registration
- Age verification on signup

## Incident Response

### Process

1. **Detection**: Monitoring alerts or user report
2. **Containment**: Isolate affected systems
3. **Investigation**: Review logs, identify root cause
4. **Remediation**: Apply fixes, revoke compromised credentials
5. **Recovery**: Restore services, verify integrity
6. **Post-Mortem**: Document incident, update procedures

### Contacts

- Security lead: [email]
- On-call engineer: [phone/pager]
- Incident channel: #security-incidents

## Security Checklist

**Pre-Deployment:**
- [ ] All secrets in environment variables
- [ ] HTTPS enforced
- [ ] Database connections use TLS
- [ ] Rate limiting enabled
- [ ] Audit logging active
- [ ] CORS configured correctly
- [ ] JWT secrets are strong and unique
- [ ] Stripe webhook signature verification enabled
- [ ] Error messages don't leak sensitive info
- [ ] SQL injection tests passed
- [ ] XSS prevention verified
- [ ] CSRF protection tested

**Post-Deployment:**
- [ ] Monitoring and alerts configured
- [ ] Logs flowing to centralized system
- [ ] Backup and restore tested
- [ ] Incident response plan documented
- [ ] Security contacts updated

## Reporting Security Issues

If you discover a security vulnerability, please email security@example.com. Do not open a public GitHub issue.

**Include:**
- Description of the vulnerability
- Steps to reproduce
- Potential impact
- Suggested fix (if any)

We will respond within 48 hours and work with you to resolve the issue.

## Future Security Enhancements

### Phase 2
- Two-factor authentication (TOTP)
- SSO integration (SAML, OAuth)
- IP allowlisting per organization
- Advanced threat detection

### Phase 3
- Hardware security keys (WebAuthn)
- Biometric authentication
- Zero-trust architecture
- Automated penetration testing

## References

- [OWASP Top 10](https://owasp.org/www-project-top-ten/)
- [CWE Top 25](https://cwe.mitre.org/top25/)
- [NIST Cybersecurity Framework](https://www.nist.gov/cyberframework)
- [Stripe Security](https://stripe.com/docs/security/stripe)
