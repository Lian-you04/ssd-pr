# Threat Model — SecureShop

> **Deliverable 3** — Threat Model & Secure Design Review

## 1. System Model

### 1.1 Context
SecureShop is a client-server web application. The React SPA communicates with an Express.js REST API over HTTPS. The API connects to a PostgreSQL database through Prisma ORM. The deployment design places the application behind a reverse proxy.

### 1.2 Trust Boundaries
- **TB-1**: Internet / user browser ↔ application entry point (untrusted input enters).
- **TB-2**: Application entry point / reverse proxy ↔ Express API.
- **TB-3**: Express API ↔ PostgreSQL database.
- **TB-4**: Customer role ↔ Admin role (privilege boundary).

### 1.3 Data Flow Diagram

```mermaid
flowchart LR
    U[Customer / Administrator]
    B[Web Browser]
    F[React SPA]
    P[Reverse Proxy]
    API[Express REST API]
    DB[(PostgreSQL)]
    U --> B
    B --> F
    F -->|HTTPS| P
    P --> API
    API -->|Prisma ORM| DB
    subgraph TB1[TB-1: User device and public network]
      U
      B
    end
    subgraph TB2[TB-2: Application entry boundary]
      F
      P
    end
    subgraph TB3[TB-3: Data boundary]
      API
      DB
    end
```

The DFD is a logical view. The customer/admin role boundary (TB-4) is enforced by backend authorization and is not a separate network connection.

## 2. Threat Identification (STRIDE)

The original twelve threats and identifiers are retained. Mitigations describe the intended treatment; status and residual risk must be updated using implementation and test evidence.

| Threat ID | Category | Description | Affected Asset/Component | Attack Scenario | Existing / Design Controls | Likelihood | Impact | Risk Level | Planned Mitigation | Responsible | Status | Residual Risk |
|-----------|----------|-------------|--------------------------|-----------------|--------------------------|------------|--------|------------|-------------------|-------------|--------|---------------|
| T-01 | Spoofing | Credential stuffing attack | Auth endpoint | Automated login with leaked credentials | Rate limiting | High | High | Critical | Account lockout after 5 failures; generic errors | Seyfi | To verify | To assess |
| T-02 | Tampering | JWT token manipulation | Session tokens | Modify JWT payload | JWT signature verification | Medium | Critical | High | Strong secret, short expiry and strict verification | Seyfi | To verify | To assess |
| T-03 | Elevation | Vertical privilege escalation | Admin endpoints | Customer accesses admin API | Server-side role check | Medium | Critical | High | Authentication and role middleware on every admin route | Seyfi | To verify | To assess |
| T-04 | Injection | SQL injection via search | Product search | Malicious query parameters | Prisma ORM safe query methods | Medium | Critical | High | Server-side input validation and parameterized queries | Seyfi (tested by Yusuf) | To verify | To assess |
| T-05 | Spoofing | Brute-force login | User accounts | Rapid password guessing | Rate limiting | High | High | Critical | Account lockout and suitable rate limits | Seyfi | To verify | To assess |
| T-06 | Information Disclosure | Stack trace in error response | Error handler | Trigger 500 error | Custom error handler | Medium | Medium | Medium | Generic production responses; diagnostic details only in protected logs | Seyfi | Partial / verify | To assess |
| T-07 | Repudiation | Unlogged admin actions | Audit trail | Admin deletes product without trace | Winston logger; AuditLog model | Medium | High | High | Record actor, timestamp, action and target for privileged changes | Seyfi | To verify | To assess |
| T-08 | Information Disclosure | Man-in-the-middle attack | Data in transit | Intercept unprotected HTTP traffic | HTTPS design requirement | Low | Critical | Medium | Enforce HTTPS, HSTS and TLS 1.2+ in deployment | Dahir | To verify | To assess |
| T-09 | Elevation | Horizontal privilege escalation | User data (orders, cart) | Access other user's resources via ID guessing | Ownership-check design | Medium | High | High | Check resource ownership on every read and update | Seyfi (tested by Yusuf) | To verify | To assess |
| T-10 | Denial of Service | API flooding | API availability | Automated mass requests | Express rate-limit | High | Medium | High | Endpoint-specific rate limits and request-size limits | Dahir | Partial / verify | To assess |
| T-11 | Information Disclosure | Secrets in source code | Credentials, API keys | Scan Git history | `.gitignore`, `.env` handling | Medium | Critical | High | Secret scanning in CI; rotate exposed secrets | Dahir | To verify | To assess |
| T-12 | Tampering | Vulnerable dependency exploit | Application integrity | Exploit known CVE in dependency | `npm audit` planned | Medium | High | High | SCA, dependency updates and documented risk decisions | Dahir | To verify | To assess |

## 3. Risk Assessment

Risk priority is based on the likelihood and impact values in the threat register. The matrix is qualitative and should be reviewed when test results or deployment conditions change.

| Likelihood \ Impact | Low | Medium | High | Critical |
|----------------------|-----|--------|------|----------|
| **High** | Medium | High | Critical | Critical |
| **Medium** | Low | Medium | High | Critical |
| **Low** | Low | Low | Medium | High |

### 3.1 Mitigation Priority
1. **Critical:** T-01 and T-05 (credential attacks) — implement and test lockout and rate limiting.
2. **High:** T-02 and T-03 (session and admin access) — verify token handling and server-side role checks.
3. **High:** T-04 and T-09 (injection and IDOR) — validate inputs and test cross-user access.
4. **High:** T-08 and T-11 (transport and secret exposure) — verify production TLS and secret scanning.
5. **Medium / High:** T-06, T-07, T-10 and T-12 — verify safe errors, audit coverage, resource limits and dependency scanning.

## 4. Design Decisions

| Decision | Rationale |
|----------|-----------|
| HTTP-only cookies for JWTs instead of browser `localStorage` | Prevents ordinary frontend JavaScript from reading the token. Cookie-based authentication also needs appropriate SameSite settings and CSRF protection for state-changing requests. |
| Prisma ORM safe query methods instead of SQL string concatenation | Helps keep user input separate from query structure and reduces SQL injection risk. |
| Server-side role checks | Users must not gain administrator access by changing frontend state or calling an API endpoint directly. |
| Server-side resource ownership checks | Prevents one customer from reading or changing another customer's cart or order by guessing an identifier. |
| Server-side order total calculation | Prevents the client from changing product prices or order totals in a request. |
| Central error handling and security logging | Keeps internal details out of production responses and supports investigation of security events. |
| Dependency and secret scanning in CI | Helps detect vulnerable dependencies and accidentally committed credentials before release. |

## 5. Threat Model Evolution

| Version | Change | Reason |
|---------|--------|--------|
| 1.0 | Initial assets, trust boundaries and STRIDE threats T-01 to T-12 documented. | Establish the initial security baseline. |
| 1.1 | DFD, risk matrix and mitigation priorities added. | Make system data flows and risk treatment easier to review. |
| 1.2 | Design decisions and requirement links added. | Connect threats to architecture and security requirements. |
| 1.3 | Reassessment planned after cart/order validators, authentication lockout, security tests and SAST/DAST remediation are completed. | Keep the model aligned with implementation and test evidence. |

The evolution table records documentation changes; it does not claim that planned implementation or testing work is complete.
