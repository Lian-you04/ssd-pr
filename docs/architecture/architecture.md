# Architecture — SecureShop

> Security Architecture & Design Decisions

## 1. System Context Diagram (C4 Level 1)

```mermaid
flowchart LR
    C[Customer]
    A[Administrator]
    S[SecureShop E-Commerce Platform]
    C -->|Browses products, manages cart and orders| S
    A -->|Manages products, users and orders| S
```

Customers use SecureShop to browse products, manage their own cart and orders. Administrators use authorized management functions.

## 2. Component Diagram (C4 Level 2)

```mermaid
flowchart TB
    Browser[Web Browser]
    Frontend[React 18 SPA\nReact Router · Axios]
    Backend[Node.js / Express REST API\nAuthentication · RBAC · Validation · Business Logic]
    Database[(PostgreSQL)]
    Browser --> Frontend
    Frontend -->|HTTPS / JSON API| Backend
    Backend -->|Prisma ORM| Database
```

Prisma ORM is a library used by the backend to access PostgreSQL; it is not a separately deployed application container.

## 3. Authentication Flow

```mermaid
sequenceDiagram
    actor User
    participant Browser
    participant API as Express API
    participant Auth as Authentication logic
    participant DB as PostgreSQL
    User->>Browser: Submit email and password
    Browser->>API: POST /api/auth/login over HTTPS
    API->>Auth: Validate request
    Auth->>DB: Find user by email
    DB-->>Auth: User record and password hash
    Auth->>Auth: Compare password with bcrypt
    Auth-->>API: Authentication result
    API-->>Browser: Set HTTP-only authentication cookie
    Browser->>API: Request protected resource with cookie
    API->>Auth: Verify JWT and expiration
    Auth-->>API: User identity and role
    API-->>Browser: Authorized response
```

The sequence describes the intended authentication design. The final implementation must be verified against the authentication controller and tests.

## 4. Deployment Architecture

```text
┌───────────────────────────────────────────────┐
│                  Client Side                   │
│  [React SPA]  ←→  Browser (HTTP-only cookies)  │
└───────────────────────┬───────────────────────┘
                        │ HTTPS (TLS 1.2+)
                        ▼
┌───────────────────────────────────────────────┐
│                 Server Side                    │
│  [Express.js API]                              │
│    ├── Helmet (security headers)               │
│    ├── CORS (approved origins)                 │
│    ├── Rate Limiter                            │
│    ├── JWT Auth Middleware                     │
│    ├── RBAC Authorization Middleware           │
│    ├── Input Validation (Joi)                  │
│    ├── Error Handler (sanitized)               │
│    └── Security Logger (Winston)               │
└───────────────────────┬───────────────────────┘
                        │
                        ▼
┌───────────────────────────────────────────────┐
│                  Data Layer                    │
│  [PostgreSQL]                                 │
│    └── Prisma ORM (safe database operations)  │
└───────────────────────────────────────────────┘
```

The reverse proxy and production network configuration must enforce HTTPS and restrict direct public access to the database.

## 5. Authentication Flow

1. User submits credentials to `POST /api/auth/login`.
2. Server validates the request and verifies the password with bcrypt.
3. Server generates a signed JWT with a defined expiration.
4. The access token is set in an HTTP-only, Secure, SameSite cookie in production.
5. Subsequent browser requests include the cookie automatically.
6. Authentication middleware verifies the token signature and expiration.
7. Invalid or expired tokens are rejected.

If refresh tokens are enabled, they must have a defined expiry and revocation/rotation policy. Token values must never be written to logs.

## 6. Authorization Model (RBAC)

- **Deny by default:** protected routes require explicit authentication and permission.
- **Middleware chain:** authenticate → authorize(role) → controller.
- **Server-side enforcement:** frontend route checks are not a security boundary.
- **Object-level checks:** customers can access only their own cart and orders; administrators may access resources according to their role.
- **Sensitive changes:** administrative actions should be recorded in the audit log.

## 7. Security Controls Summary

| Control | Threat Addressed | Where Enforced | Rationale | Limitations | Residual Risk |
|---------|-----------------|----------------|-----------|-------------|---------------|
| bcrypt hashing | Credential theft | Authentication service | Adaptive hashing protects stored passwords | Work factor must be configured and tested | To assess |
| JWT in HTTP-only cookies | Session token theft | Authentication middleware and cookie configuration | JavaScript cannot directly read HTTP-only cookies | Cookie authentication also requires CSRF protection | To assess |
| Helmet headers | Common web attacks | Express middleware | Adds security-related HTTP headers | Does not replace application-level controls | To assess |
| Joi validation | Invalid and malicious input | Validation middleware | Defines accepted request formats | Does not replace output encoding or safe queries | To assess |
| Rate limiting | Brute-force and DoS | Express middleware | Limits request frequency | Distributed attacks may require additional protection | To assess |
| Prisma ORM | SQL injection | Data layer | Safe ORM operations parameterize values | Unsafe raw queries must be avoided | To assess |

## 8. External Services & Dependencies

| Dependency | Purpose | Trust / Security consideration |
|------------|---------|--------------------------------|
| Express.js | Backend HTTP framework | Keep updated; expose only required routes and middleware. |
| Prisma ORM | Database access | Use safe query methods and review schema migrations. |
| PostgreSQL | Persistent data storage | Restrict network access and use least-privilege credentials. |
| `bcrypt` | Password hashing | Use an appropriate work factor; never log passwords. |
| `jsonwebtoken` | JWT signing and verification | Protect the signing secret and verify signature and expiry. |
| Joi | Request validation | Apply explicit schemas to untrusted request data. |
| Helmet | HTTP security headers | Review header configuration for production. |
| CORS middleware | Cross-origin access policy | Allow only approved frontend origins. |
| `express-rate-limit` | Request throttling | Apply suitable limits, especially to authentication endpoints. |
| Winston / Morgan | Application and request logging | Redact credentials, tokens and sensitive personal data. |
| GitHub Actions | Build and test automation | Restrict workflow permissions and protect repository secrets. |
| Gitleaks / CycloneDX / npm audit | Secret and dependency checks; SBOM generation | Review scan results and retain CI evidence. |

The current project documentation does not define a third-party payment provider. Any future external service must be added to this table and the threat model.

## 9. Logging & Monitoring Architecture

### 9.1 Log Flow
1. Express middleware and controllers identify application and security events.
2. Morgan records HTTP request information and forwards it to the configured Winston logger.
3. Winston writes application logs using the configured transports.
4. Security-relevant administrative events should also be recorded in the `AuditLog` database model.
5. Access to log files and audit records must be restricted to authorized maintainers.

### 9.2 Events to Record
- Successful and failed login attempts.
- Account lockout events.
- Authentication failures and invalid tokens.
- Authorization denials.
- Administrator actions, such as product changes, user-role changes and order-status changes.
- Unexpected application errors.

### 9.3 Sensitive Data and Retention
Logs must not contain passwords, raw JWTs, refresh tokens, session cookies or unnecessary personal information. Log access and retention should follow the deployment policy. The team should verify the actual Winston transports, audit-event coverage, rotation and retention configuration before claiming these controls are complete.
