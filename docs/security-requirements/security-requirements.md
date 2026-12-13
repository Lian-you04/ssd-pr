# Security Requirements Specification

> **Deliverable 2** — SecureShop E-Commerce Platform

## 1. Functional Overview

SecureShop is a web-based e-commerce platform that allows customers to browse products, manage shopping carts, place orders, and view order history. Admin users can manage products, view all orders, and manage user accounts.

## 2. Asset Inventory

| Asset ID | Asset | Sensitivity | Description |
|----------|-------|-------------|-------------|
| A-01 | User credentials | Critical | Email and password hashes |
| A-02 | Personal data | High | Names and shipping addresses |
| A-03 | Order data | High | Order history and amounts |
| A-04 | Payment info | Critical | Payment method details, if a payment integration is introduced |
| A-05 | Product catalog | Medium | Product data and pricing |
| A-06 | Session tokens | Critical | JWT access & refresh tokens |
| A-07 | Admin privileges | Critical | Admin role capabilities |
| A-08 | Audit logs | High | Security event records |

**Scope note:** The current project scope does not describe a payment-provider integration. Payment information is treated as a potential future asset, not as data confirmed to be processed or stored by the current application.

## 3. User Roles

| Role | Permissions |
|------|------------|
| **Customer** | Register, login, browse products, manage own cart, place orders, view own orders, write reviews |
| **Admin** | All customer permissions + manage products (CRUD), view all orders, change order status, manage users, view dashboard |

## 4. Security Requirements

The original SR identifiers are retained. Status describes the evidence visible in the repository at the time of this documentation review and must be updated after implementation and testing.

| ID | Requirement | Justification | Related Asset/Threat | Priority | Acceptance Criteria | Verification Method | Status |
|----|------------|---------------|---------------------|----------|--------------------|--------------------|--------|
| SR-01 | Passwords MUST be hashed with bcrypt (cost ≥ 12). | Protect credentials at rest. | A-01 / T-01 | Critical | No plaintext passwords in DB or API responses. | Unit test + DB inspection. | Planned / verify |
| SR-02 | Authentication MUST use JWT in HTTP-only, Secure, SameSite cookies. | Reduce exposure of session tokens. | A-06 / T-02 | Critical | Correct cookie attributes; invalid and expired tokens rejected. | Integration test + cookie inspection. | Partial / verify |
| SR-03 | Server-side authorization MUST check role on every protected endpoint. | Prevent privilege escalation. | A-07 / T-03 | Critical | Unauthorized and non-admin requests are rejected by the API. | Negative security tests. | Partial |
| SR-04 | All user input MUST be validated server-side with allowlist rules. | Prevent injection and invalid data. | A-05 / T-04 | Critical | Invalid formats, unexpected fields and malicious payloads are rejected. | Security tests + DAST. | Partial |
| SR-05 | Account lockout MUST activate after 5 failed login attempts. | Prevent brute-force attacks. | A-01 / T-05 | High | Account is locked after the fifth consecutive failure according to policy. | Unit and integration tests. | Planned / verify |
| SR-06 | Error responses MUST NOT expose stack traces or internal details. | Prevent information disclosure. | All / T-06 | High | Production responses contain no stack traces, SQL details or secrets. | Manual review + DAST. | Partial |
| SR-07 | Security events MUST be logged with timestamp, user, IP and event type where available. | Support incident investigation. | A-08 / T-07 | High | Relevant events are recorded; passwords and tokens are excluded. | Unit test + log review. | Partial / verify |
| SR-08 | HTTPS MUST be enforced for all production communications. | Protect data in transit. | A-01, A-02 / T-08 | Critical | Production traffic uses HTTPS and secure cookie settings. | Deployment configuration review. | Planned / verify |
| SR-09 | Users MUST NOT access other users' orders or cart data. | Prevent horizontal privilege escalation. | A-03 / T-09 | Critical | Cross-user access is denied by the API. | IDOR / authorization tests. | Planned / verify |
| SR-10 | Rate limiting MUST be enforced on authentication endpoints. | Reduce brute-force and resource-exhaustion risk. | A-01 / T-10 | High | Excessive login attempts receive HTTP 429 or the defined lockout response. | Integration test. | Partial |
| SR-11 | Secrets MUST NOT be committed to source code. | Prevent credential leakage. | A-06 / T-11 | Critical | Secret scanning reports no unresolved real secrets. | Gitleaks scan. | Planned / verify |
| SR-12 | Dependencies MUST be audited for known vulnerabilities. | Reduce supply-chain risk. | All / T-12 | High | Scan results are reviewed; critical findings are fixed or documented. | SCA / npm audit. | Planned / verify |

## 5. Abuse / Misuse Cases

### AC-01 — Credential guessing
- **Attacker:** External attacker.
- **Goal:** Gain access to a customer account.
- **Precondition:** The login endpoint is publicly reachable.
- **Attack flow:** The attacker submits repeated username/password combinations, possibly using credentials leaked from another service.
- **Expected controls:** Rate limiting, account lockout after five failed attempts, generic login errors and security logging.
- **Expected result:** Attempts are throttled, the account is temporarily locked according to policy, and the event is recorded without logging passwords.
- **Related requirements:** SR-01, SR-05, SR-07 and SR-10.

### AC-02 — Access to the administrator area
- **Attacker:** Authenticated customer.
- **Goal:** Use administrator functions.
- **Precondition:** The attacker has a normal customer account.
- **Attack flow:** The customer directly sends a request to `/api/admin/*` or changes a frontend URL.
- **Expected controls:** Backend authentication and role-based authorization on every administrator endpoint.
- **Expected result:** The API rejects the request with HTTP 403; hiding a frontend link alone is not sufficient.
- **Related requirements:** SR-03.

### AC-03 — Access to another customer's orders
- **Attacker:** Authenticated customer.
- **Goal:** Read or modify another customer's order.
- **Precondition:** The attacker can identify or guess an order identifier.
- **Attack flow:** The attacker changes the order ID in an API request.
- **Expected controls:** The backend checks that the order belongs to the authenticated user, unless the user has an authorized administrator role.
- **Expected result:** The API denies access and records suspicious attempts where appropriate.
- **Related requirements:** SR-03 and SR-09.

### AC-04 — SQL injection through search
- **Attacker:** External user.
- **Goal:** Manipulate a database query or access unintended data.
- **Precondition:** A public endpoint accepts search input.
- **Attack flow:** The attacker submits specially crafted query parameters.
- **Expected controls:** Server-side validation and safe parameterized Prisma operations; avoid constructing SQL by concatenating user input.
- **Expected result:** The input is safely handled or rejected and cannot change query structure.
- **Related requirements:** SR-04.

### AC-05 — Cross-site scripting in product reviews
- **Attacker:** Customer or external user able to submit review content.
- **Goal:** Execute script in another user's browser.
- **Precondition:** User-supplied content is stored and later displayed.
- **Attack flow:** The attacker submits HTML or script content in a review; another user opens the affected page.
- **Expected controls:** Server-side validation and context-appropriate output encoding in the frontend.
- **Expected result:** The content is displayed as text or safely sanitized; script does not execute.
- **Related requirements:** SR-04 and SR-06.

## 6. Traceability Matrix

This matrix connects each requirement to the related threat, planned code location and expected test evidence. File names identify implementation and test areas; they do not prove that every control is complete.

| Requirement | Threat | Implementation area | Test / evidence |
|---|---|---|---|
| SR-01 | T-01 | `backend/src/controllers/auth.controller.js` | `backend/tests/unit/auth.test.js`; database inspection |
| SR-02 | T-02 | `backend/src/controllers/auth.controller.js`, `backend/src/middleware/auth.js` | `backend/tests/unit/auth.test.js`; cookie attributes and token expiry |
| SR-03 | T-03 | `backend/src/middleware/auth.js`, `backend/src/routes/admin.routes.js` | `backend/tests/security/authorization.test.js` |
| SR-04 | T-04 | `backend/src/middleware/validate.js`, `backend/src/validators/` | Validation tests; DAST evidence |
| SR-05 | T-05 | `backend/src/controllers/auth.controller.js` | `backend/tests/unit/auth.test.js`; five-failure lockout test |
| SR-06 | T-06 | `backend/src/middleware/errorHandler.js` | Error-handler tests; production response inspection |
| SR-07 | T-07 | `backend/src/middleware/errorHandler.js`, Winston logger and `AuditLog` usage | Log review; audit-event tests |
| SR-08 | T-08 | Deployment / reverse-proxy and cookie configuration | HTTPS/TLS configuration review |
| SR-09 | T-09 | `backend/src/controllers/order.controller.js`, `backend/src/controllers/cart.controller.js` | `backend/tests/security/authorization.test.js` |
| SR-10 | T-10 | `backend/src/app.js` and authentication route configuration | Rate-limit integration test; HTTP 429 evidence |
| SR-11 | T-11 | `.env` handling and GitHub Actions secret-scan workflow | Gitleaks report |
| SR-12 | T-12 | `backend/package-lock.json`, `frontend/package-lock.json` and CI workflow | `npm audit` / SCA reports and SBOM |

## 7. Verification Summary

A requirement is satisfied only when the relevant implementation is present and supported by test or configuration evidence. Update the status column after the responsible implementation and testing work is complete.
