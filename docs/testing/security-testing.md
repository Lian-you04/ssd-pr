# Security Testing Portfolio

> **Deliverable 5** — Test plans, tools, results, and findings

## 1. Test Plan

| Test Type | Tool | Target | Responsible |
|-----------|------|--------|-------------|
| Security Unit Tests | Jest + Supertest | Backend API & Middleware | Yusuf |
| Negative Auth Tests | Jest + Supertest | Auth & authz endpoints | Yusuf |
| SAST | ESLint Security (`eslint-plugin-security`) | Source code | Yusuf |
| DAST | OWASP ZAP + Supertest HTTP checks | Running application | Yusuf |
| SCA | `npm audit` + OWASP Dep-Check | Dependencies | Dahir |
| Secret Scanning | Gitleaks | Git history | Dahir |
| Manual Code Review | Peer review (2 PRs each) | Security-critical code | Fixed Pairs (Seyfi↔Dahir, Abel↔Yusuf) |
| Fuzzing / Boundary Tests | Jest boundary & oversized payload tests | Input validation | Yusuf |

## 2. Manual & Automated Negative Test Cases

| Test ID | Scenario | Target | Expected Result | Current Status |
|---------|----------|--------|-----------------|----------------|
| `TC-01` | Access `/api/cart`, `/api/orders`, `/api/admin/dashboard`, `/api/auth/me` without cookie | Auth middleware | `401 Authentication required.` | Passing (`authorization.test.js`) |
| `TC-02` | Customer JWT accesses `GET /api/admin/users` and `POST /api/products` | RBAC middleware | `403 Access denied. Insufficient permissions.` | Passing (`authorization.test.js`) |
| `TC-03` | Expired or forged-signature JWT in `accessToken` cookie | JWT verification | `401 Invalid or expired token.` | Passing (`authorization.test.js`) |
| `TC-04` | SQLi-style parameter (`1 OR 1=1`) on `GET /api/products/:id` | Joi UUID validation | `400 Validation failed.` | Passing (`authorization.test.js`) |
| `TC-05` | Weak password / invalid email on `POST /api/auth/register` | Joi auth schema | `400 Validation failed.` | Passing (`authorization.test.js`) |
| `TC-06` | Negative price on `POST /api/products` | Joi product schema | `400 Validation failed.` | Passing (`authorization.test.js`) |
| `TC-07` | Oversized JSON body (`>10kb`) on `POST /api/auth/login` | Express body limit | `413 Payload Too Large` | Passing (`authorization.test.js`) |
| `TC-08` | Rapid requests exceeding rate-limit threshold | `express-rate-limit` | `429 Too many requests` | Passing (`authorization.test.js`) |
| `TC-09` | Unsupported validation target (`__proto__`, `constructor`) | `validate.js` | Throws `Unsupported validation target.` | Passing (`validate.test.js`) |
| `TC-10` | 5-attempt login lockout & horizontal IDOR (`orders`/`cart`) | Business controllers | `423`/`403` | `it.todo` (pending Step 4–5 controllers) |

## 3. Automated Scan Results

- **Backend Jest Suite (`npm test`):** `4 passed suites`, `23 passed tests`, `7 todo` (controller-dependent tests pending Steps 4–5). Middleware statement coverage: `94.11%`.
- **SAST (`npm run lint:security`):**
  - Before fix (`security/sast/reports/eslint-before.json`): `0 errors, 26 warnings` (including 2 `security/detect-object-injection` warnings and 1 `no-unused-vars` in `validate.js`).
  - After fix (`security/sast/reports/eslint-after.json`): `0 errors, 23 warnings` (`0` warnings in `validate.js`; remaining 23 are unused `next` parameters in untouched stub controllers).
- **Dynamic Baseline (`security/dast/zap-baseline-report.md`):** Helmet headers (`nosniff`, `SAMEORIGIN`) and `401`/`403`/`400`/`413`/`429` runtime controls verified; full OWASP ZAP active scan pending live DB controllers.

## 4. Findings Register

| Finding ID | Source | Description | Component | Reproduction | Impact | Likelihood | Severity | Root Cause | Remediation | Fix Reference | Retest Result | Status |
|------------|--------|-------------|-----------|--------------|--------|------------|----------|------------|-------------|---------------|---------------|--------|
| `F-01` | SAST (`eslint-plugin-security`) | Dynamic `req[property]` bracket access flagged as object injection sink | `backend/src/middleware/validate.js` | Run `npm run lint:security` | Medium | Low | Medium | Unconstrained bracket property lookup/assignment on `req` | Replaced with explicit allowlist `switch` helpers (`getRequestTarget` / `setRequestTarget`) | `docs/remediation/REM-01-validate-object-injection.md` | `0` errors / `0` warnings in `validate.js` (`eslint-after.json`) | Closed |

## 5. Remediation Evidence

Detailed 6-part remediation evidence for `F-01` is documented in [`docs/remediation/REM-01-validate-object-injection.md`](../remediation/REM-01-validate-object-injection.md), supported by:
- Before scan: `security/sast/reports/eslint-before.json`
- After scan: `security/sast/reports/eslint-after.json`
- Regression test: `backend/tests/unit/validate.test.js`
