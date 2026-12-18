# Final Security Assurance Report — SecureShop

> **Deliverable 7** | **Project:** SecureShop E-Commerce Platform | **Date:** 2026-12-18

---

## 1. Executive Summary & Project Scope

**SecureShop** is a full-stack e-commerce web application built for the Secure Software Development course. Rather than adding security controls at the end of development, security engineering was embedded into every phase of the Software Development Lifecycle (SDLC): requirements specification, STRIDE threat modeling, layered architecture, secure implementation, automated testing (unit, negative security, mutation, and browser E2E), static/dynamic analysis, and supply-chain governance.

### 1.1 Team Roles & Responsibilities

| Member | Role | Primary Deliverables |
|--------|------|----------------------|
| **Seyfi** (Member 1) | Backend & Database Lead | PostgreSQL/Prisma schema, migrations, `seed.js`, authentication & business controllers |
| **Abel** (Member 2) | Security Design & Documentation Lead | Project proposal, security requirements (`SR-01..12`), STRIDE threat model, C4/DFD architecture |
| **Yusuf** (Member 3) | Frontend & Security-Testing Lead | React 18 SPA, route guards, unit & negative security tests, SAST remediation (`REM-01`), DAST baseline |
| **Dahir** (Member 4) | DevSecOps & Supply-Chain Lead | Lockfiles, GitHub Actions CI/CD fail gates, Gitleaks, CycloneDX SBOMs, SCA, Stryker mutation & Playwright E2E, presentation |

### 1.2 Critical Assets Protected

| Asset ID | Asset | Sensitivity | Protection Mechanism |
|----------|-------|-------------|----------------------|
| `A-01` | User credentials | Critical | `bcrypt` hashing (cost ≥ 12), Joi password policy, 5-attempt lockout |
| `A-02` | Personal data | High | Authenticated profile/order access, sanitized logs |
| `A-03` | Order & cart data | High | Server-side ownership checks, `prisma.$transaction` |
| `A-05` | Product catalog & prices | Medium/High | Admin-only RBAC for writes, server-side price lookup at checkout |
| `A-06` | Session tokens | Critical | Signed JWTs in `HttpOnly`, `SameSite=Strict` cookies |
| `A-07` | Admin privileges | Critical | Server-side `authorize('admin')` middleware |
| `A-08` | Audit logs | High | Winston `security.log` + PostgreSQL `AuditLog` table |

---

## 2. Security Requirements & Traceability

All 12 testable security requirements (`SR-01` through `SR-12`) defined in `docs/security-requirements/security-requirements.md` are mapped to threats, code locations, and verification evidence:

| Req ID | Requirement Summary | Threat | Implementation Location | Verification Evidence |
|--------|---------------------|--------|-------------------------|-----------------------|
| `SR-01` | Passwords hashed with `bcrypt` (cost ≥ 12) | `T-01` | `backend/src/controllers/auth.controller.js` | `backend/tests/unit/auth.test.js` (`$2a$/$2b$` hash check) |
| `SR-02` | JWT in `HttpOnly`, `Secure`, `SameSite=Strict` cookies | `T-02` | `auth.controller.js`, `backend/src/middleware/auth.js` | `auth.test.js` (`Set-Cookie` header assertions) |
| `SR-03` | Server-side RBAC on every protected/admin route | `T-03` | `auth.js`, `admin.routes.js`, `product.routes.js` | `authorization.test.js` (`403` on customer→admin) |
| `SR-04` | Server-side allowlist input validation & parameterized ORM | `T-04` | `validate.js`, `validators/*.validator.js`, Prisma | `validate.test.js`, `validators.test.js`, `authorization.test.js` |
| `SR-05` | Account lockout after 5 failed login attempts | `T-05` | `auth.controller.js` (`failedAttempts`, `lockedUntil`) | `auth.test.js` (`423` lock test) |
| `SR-06` | Sanitized error responses (no stack traces in production) | `T-06` | `backend/src/middleware/errorHandler.js` | `errorHandler.test.js` (100% mutation score) |
| `SR-07` | Security event logging with timestamp, IP, user, event | `T-07` | `backend/src/utils/logger.js`, `AuditLog` model | `auth.test.js`, `authorization.test.js` (`IDOR_ATTEMPT` logs) |
| `SR-08` | HTTPS enforcement & secure headers | `T-08` | `app.js` (`helmet()`), reverse proxy design | `authorization.test.js` (`nosniff`, `SAMEORIGIN`), `zap-baseline-report.md` |
| `SR-09` | Horizontal ownership enforcement on orders & cart | `T-09` | `order.controller.js`, `cart.controller.js` | `authorization.test.js` (`IDOR` tests) |
| `SR-10` | Rate limiting & payload size caps | `T-10` | `app.js` (`express-rate-limit`, `10kb` JSON limit) | `authorization.test.js` (`429` & `413` tests) |
| `SR-11` | No secrets committed to Git | `T-11` | `.gitignore`, `.env.example`, `security/.gitleaks.toml` | `security/sca/reports/gitleaks-report.json` (`0` leaks) |
| `SR-12` | Dependency auditing & SBOM governance | `T-12` | `package-lock.json`, `ci.yml`, `security/sbom/` | `npm audit` reports & CycloneDX SBOMs |

---

## 3. Threat Model & Secure Architecture

### 3.1 Trust Boundaries & Data Flow

The system is structured across four trust boundaries documented in `docs/threat-model/threat-model.md` and `docs/architecture/architecture.md`:
- **TB-1:** User device and public network (untrusted browser / React SPA).
- **TB-2:** Application entry / reverse proxy to Express REST API.
- **TB-3:** Express REST API to PostgreSQL database via Prisma ORM.
- **TB-4:** Customer privilege boundary vs. Administrator privilege boundary.

### 3.2 STRIDE Threat Register

| Threat ID | Category | Description | Affected Asset | Existing Controls | Risk Level | Planned Mitigation | Status |
|-----------|----------|-------------|----------------|-------------------|------------|--------------------|--------|
| `T-01` | Spoofing | Credential stuffing attack | Auth endpoint | Rate limiting | Critical | Account lockout + validation | Mitigated in code |
| `T-02` | Tampering | JWT token manipulation | Session tokens | JWT signature verification | High | Strong secret, short expiry (`15m`) | Mitigated in code |
| `T-03` | Elevation | Vertical privilege escalation | Admin endpoints | Server-side role check | High | `authorize('admin')` middleware | Mitigated in code |
| `T-04` | Injection | SQL injection via search | Product search | Prisma ORM (parameterized) | High | Joi validation + Prisma ORM | Mitigated in code |
| `T-05` | Spoofing | Brute-force login | User accounts | Rate limiting | Critical | 5-attempt 15m account lockout | Mitigated in code |
| `T-06` | Info Disclosure | Stack trace in error response | Error handler | Custom error handler | Medium | Sanitized `500` responses | Mitigated in code |
| `T-07` | Repudiation | Unlogged admin actions | Audit trail | Winston logger | High | `AuditLog` table + `security.log` | Mitigated in code |
| `T-08` | Tampering | Man-in-the-middle attack | Data in transit | HTTPS enforcement | Medium | HSTS, TLS 1.2+ in deployment | Deployment control |
| `T-09` | Elevation | Horizontal privilege escalation | Orders & cart | Ownership check | High | `userId === req.user.id` check | Mitigated in code |
| `T-10` | DoS | API flooding | API availability | `express-rate-limit` | High | `100 req / 15m` + `10kb` limit | Mitigated in code |
| `T-11` | Info Disclosure | Secrets in source code | Credentials, keys | `.gitignore`, `.env` | High | Gitleaks secret scanning in CI | Mitigated in CI |
| `T-12` | Tampering | Vulnerable dependency exploit | App integrity | `npm audit` | High | Lockfiles, SCA fail gate, SBOM | Mitigated in CI |

### 3.3 Abuse & Misuse Cases Verified

- **AC-01 (Brute-Force Login):** Repeated wrong passwords trigger `express-rate-limit` (`429`) and 5-attempt account lockout (`423`) with `AUTH_FAILURE` logging.
- **AC-02 (Admin Area Access):** Customer JWT calling `/api/admin/*` or `POST /api/products` is rejected with `403 Access denied. Insufficient permissions.`
- **AC-03 (Horizontal Order/Cart Access):** User A requesting User B's order or cart item is denied (`403`/`404`) and logged as `IDOR_ATTEMPT`.
- **AC-04 (SQL Injection):** Malicious IDs (`1 OR 1=1`) are rejected by Joi UUID validation (`400`) and parameterized Prisma queries.
- **AC-05 (Stored XSS in Reviews):** React JSX auto-escaping renders review text safely as plain text without script execution.

### 3.4 Defense-in-Depth Request Pipeline

Every HTTP request entering `backend/src/app.js` traverses a layered security perimeter before reaching any business controller:
1. **HTTP Security Headers (`helmet`):** Sets `X-Content-Type-Options: nosniff`, `X-Frame-Options: SAMEORIGIN`, and standard browser protections.
2. **Origin & Parameter Protections (`cors`, `hpp`):** Restricts cross-origin credentialed requests to `CORS_ORIGIN` (`http://localhost:3000`) and blocks HTTP parameter pollution.
3. **Payload & Rate Controls:** Enforces `10kb` max JSON/URL-encoded body size (`413 Payload Too Large`) and `/api/` rate limiting (`100` requests per `15` minutes, returning `429 Too Many Requests`).
4. **Authentication & RBAC (`authenticate`, `authorize`):** Extracts JWT from `req.cookies.accessToken`, verifies signature/expiry, attaches `req.user`, and enforces deny-by-default role checks.
5. **Allowlist Validation (`validate`):** Validates `body`, `params`, or `query` against Joi schemas with `stripUnknown: true`, removing unexpected fields (e.g., injected `role: 'admin'`).
6. **Centralized Error Handling & Logging (`errorHandler`, `winston`):** Hides stack traces from clients on `500` errors while recording `401`/`403` and `IDOR_ATTEMPT` events to `security.log` and `AuditLog`.

---

## 4. Secure Implementation Evidence

### 4.1 Backend Controls
- **Authentication & Lockout (`backend/src/controllers/auth.controller.js`):** Passwords are hashed with `bcrypt` (cost `12`). Successful login issues short-lived `accessToken` (`15m`) and `refreshToken` (`7d`) in `HttpOnly`, `SameSite=Strict` cookies. Five consecutive failed logins lock the account for 15 minutes (`423 Locked`).
- **Server-Side Integrity (`order.controller.js`, `cart.controller.js`):** Checkout runs inside `prisma.$transaction`, reading product prices directly from PostgreSQL rather than trusting client-submitted totals, verifying stock, decrementing inventory, and clearing the cart atomically.
- **Horizontal Access Control (IDOR):** Both `getOrderById` and cart item `updateItem`/`removeItem` verify `userId === req.user.id` (or `admin` for orders), log `IDOR_ATTEMPT` to `AuditLog` and Winston, and deny unauthorized access.

### 4.2 Frontend Controls (`frontend/src/`)
- **Session Hygiene:** Axios (`services/api.js`) uses `withCredentials: true` for HTTP-only cookies; zero authentication tokens are stored in `localStorage` or `sessionStorage`.
- **Route Guards:** `ProtectedRoute.js` and `AdminRoute.js` redirect unauthenticated or non-admin users away from `/cart`, `/checkout`, `/orders`, `/profile`, and `/admin/*`.
- **XSS & URL Safety:** React JSX auto-escaping prevents script execution in product descriptions and customer reviews (`AC-05`); `utils/security.js` enforces an `http:`/`https:` protocol allowlist (`isSafeImageUrl`) before rendering product images; `ErrorBoundary.js` prevents raw component crashes from leaking internals.

---

## 5. Security Testing & Verification Portfolio

| Test Layer | Tool | Scope | Result |
|------------|------|-------|--------|
| Backend Unit & Middleware | Jest | Validators, `auth.js`, `validate.js`, `errorHandler.js`, `auth.controller.js` | **Passing** |
| Backend Integration | Jest + Supertest | `/api/health` endpoint | **Passing** |
| Negative Security Tests | Jest + Supertest | `401` unauth, `403` RBAC, expired/forged JWT, SQLi/XSS `400`, `413` body limit, `429` rate limit, IDOR | **Passing** |
| Frontend Component Tests | React Testing Library | Navbar, `/privacy`, `/cart` & `/admin` unauthenticated redirects | **4/4 Passing** |
| Mutation Testing | Stryker 10 | `src/middleware/**` & `src/validators/**` (`188` mutants) | **97.83% score** (CI break threshold: `80%`) |
| End-to-End Browser Tests | Playwright | `public-pages`, `access-control`, `input-security`, `shopping-flow` (`18` tests) | **18/18 Passing in CI** |

### 5.1 Stryker Mutation Testing Results

| File | Score Before | Score After | Status |
|------|-------------|-------------|--------|
| `middleware/auth.js` | 67.65% | **100%** | Exceeds 80% gate |
| `middleware/errorHandler.js` | 11.90% | **100%** | Exceeds 80% gate |
| `middleware/validate.js` | 80.65% | **90.32%** | Exceeds 80% gate |
| `validators/auth.validator.js` | 52.00% | **96.00%** | Exceeds 80% gate |
| `validators/product.validator.js` | 11.11% | **100%** | Exceeds 80% gate |
| `validators/admin.validator.js` | — | **100%** | Exceeds 80% gate |
| `validators/cart.validator.js` | — | **100%** | Exceeds 80% gate |
| `validators/order.validator.js` | — | **100%** | Exceeds 80% gate |
| **Overall (`188` mutants)** | **43.40%** | **97.83%** | **CI Passing** |

### 5.2 Playwright End-to-End (E2E) Browser Suite

| Spec File | Focus Area | Tests |
|-----------|-----------|-------|
| `frontend/e2e/public-pages.spec.js` | Home, Products, Privacy, Terms, dark mode, 404 | 4 |
| `frontend/e2e/access-control.spec.js` | Unauthenticated redirects (`/cart`, `/orders`, `/profile`, `/admin`), customer→admin block | 5 |
| `frontend/e2e/input-security.spec.js` | Password policy, XSS review escaping, `javascript:` URL block, `DELETE` confirm | 5 |
| `frontend/e2e/shopping-flow.spec.js` | Login, add to cart, checkout, order history, cancel pending order | 4 |

Full backend Jest suite (`npm test`): **9/9 suites passed, 178 tests passed, 0 `todo`**.

---

## 6. SAST, DAST & Vulnerability Remediation

### 6.1 Static Analysis (SAST) & `REM-01`
Running `npm run lint:security` (`eslint-plugin-security`) initially flagged `backend/src/middleware/validate.js` with `security/detect-object-injection` on dynamic `req[property]` bracket access (`2` warnings + `1` unused import) and later flagged `backend/src/controllers/product.controller.js` line 140 (`data[field] = req.body[field]`, `2` warnings).
- **Remediation:** `validate.js` was refactored to use explicit allowlisted `switch` helpers (`getRequestTarget`, `setRequestTarget` for `'body' | 'params' | 'query'`), and `product.controller.js` was updated to use explicit field assignments.
- **Verification:** Re-running `npm run lint:security` across `backend/src/` now reports **0 errors and 0 warnings**, backed by regression tests in `backend/tests/unit/validate.test.js` and documented in `docs/remediation/REM-01-validate-object-injection.md`.

### 6.2 Dynamic Verification (DAST Baseline)
Runtime HTTP checks documented in `security/dast/zap-baseline-report.md` confirmed Helmet security headers (`x-content-type-options: nosniff`, `x-frame-options: SAMEORIGIN`) and runtime rejection codes (`401`, `403`, `400`, `413`, `429`). Full authenticated OWASP ZAP active scanning against a live PostgreSQL instance remains queued for live deployment.

---

## 7. Supply-Chain & CI/CD Security

- **Deterministic Lockfiles:** `backend/package-lock.json` (**685** pinned packages) and `frontend/package-lock.json` (**1,517** pinned packages) enforce `npm ci` in CI.
- **CycloneDX SBOMs:** Generated at `security/sbom/backend-sbom.json` and `security/sbom/frontend-sbom.json`.
- **SCA (`npm audit`):** Reports archived in `security/sca/reports/`; critical vulnerabilities act as CI fail gates, and transitive `react-scripts` dev-only advisories are documented with risk-acceptance rationale in `docs/supply-chain/supply-chain.md`.
- **Secret Scanning:** Gitleaks (`security/.gitleaks.toml`) verified **0 leaked secrets** across Git history (`security/sca/reports/gitleaks-report.json`).
- **CI/CD Hardening (`.github/workflows/ci.yml`):** Uses least-privilege `permissions: contents: read` and automated jobs for `build-and-test`, `sast`, `secret-scan`, `sca`, `sbom`, `mutation`, and `e2e`.

---

## 8. Residual Risks, Limitations & Conclusion

| Risk / Limitation | Current Mitigation | Planned Future Action |
|-------------------|--------------------|-----------------------|
| Distributed DoS / IP spoofing | `express-rate-limit` & `10kb` payload cap | Add `app.set('trust proxy', 1)` and WAF/CDN rate limiting in cloud deployment |
| Cross-origin cookies in separate-domain hosting | `SameSite=Strict`, `HttpOnly` | Configure `SameSite=None; Secure` if frontend/backend are hosted on separate domains |
| Live PostgreSQL & full ZAP active scan | Mocked Prisma unit/security tests + Playwright E2E | Run full OWASP ZAP active scan against deployed staging environment |
| Optional course extras | Lockout & RBAC active | Add 2FA/MFA and admin maintenance switch if required for production launch |

### Conclusion
SecureShop demonstrates security engineered across every SDLC stage: formal requirements and STRIDE threat modeling, defense-in-depth middleware, parameterized ORM transactions, **178/178** passing backend tests, **97.83%** mutation score, **18/18** Playwright E2E tests, **0-warning** SAST, Gitleaks secret scanning, and CycloneDX SBOMs.
