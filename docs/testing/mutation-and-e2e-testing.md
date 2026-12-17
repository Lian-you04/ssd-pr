# Mutation Testing & End-to-End Testing

> **Owner:** Dahir (Member 4) | **Evidence date:** 2026-12-15, updated 2026-12-17

This document adds two test layers to the existing unit, integration and negative security tests in `docs/testing/security-testing.md`:

* **Mutation testing** measures how good our backend tests really are.
* **End-to-end (E2E) testing** checks the security behaviour of the React app in a real browser.

Both run automatically in CI (`.github/workflows/ci.yml`, jobs `mutation` and `e2e`).

## 1. Test Pyramid Overview

| Layer | Tool | Location | Tests | Runs in CI job |
|-------|------|----------|-------|----------------|
| Unit | Jest | `backend/tests/unit/` | 160 (+5 todo) | `build-and-test` |
| Integration | Jest + Supertest | `backend/tests/integration/` | 1 | `build-and-test` |
| Negative security | Jest + Supertest | `backend/tests/security/` | 10 (+2 todo) | `build-and-test` |
| Frontend component | React Testing Library | `frontend/src/App.test.js` | 4 | `build-and-test` |
| Mutation | Stryker 10 | `backend/stryker.config.json` | 188 mutants | `mutation` |
| End-to-end | Playwright | `frontend/e2e/` | 18 | `e2e` |

Backend total: **171 passing tests** (7 more marked as `todo`).

## 2. Mutation Testing

### 2.1 What it is

A mutation tool makes small changes ("mutants") to the source code, for example `===` becomes `!==`, `401` becomes `0`, or a `return` is removed. Then it runs the tests again.

* If a test fails, the mutant is **killed**. Good: the tests noticed the bug.
* If all tests still pass, the mutant **survived**. Bad: a real bug like this would not be caught.

The **mutation score** is the percentage of killed mutants. Code coverage only shows that a line was executed. The mutation score shows that the tests actually check the result.

### 2.2 Scope and configuration

| Setting | Value |
|---------|-------|
| Tool | `@stryker-mutator/core` 10.1.1 with `@stryker-mutator/jest-runner` |
| Mutated files | `src/middleware/**/*.js` (auth, validate, errorHandler) and `src/validators/**/*.js` |
| Why this scope | These files contain the security controls (JWT check, RBAC, input allowlist, safe errors). Controllers are still stubs owned by Seyfi and will be added later. |
| Coverage analysis | `perTest` |
| Thresholds | high 90, low 80, **break 80** (CI fails below 80%) |
| Command | `cd backend && npm run test:mutation` |
| Reports | `backend/reports/mutation/mutation-report.html` and `.json` (CI artifact `mutation-report`) |

### 2.3 Results

| File | Score before | Score after |
|------|-------------|-------------|
| `middleware/auth.js` | 67.65% | **100%** |
| `middleware/errorHandler.js` | 11.90% | **100%** |
| `middleware/validate.js` | 80.65% | **90.32%** |
| `validators/auth.validator.js` | 52.00% | **96.00%** |
| `validators/product.validator.js` | 11.11% | **100%** |
| `validators/admin.validator.js` | not present yet | **100%** |
| `validators/cart.validator.js` | not present yet | **100%** |
| `validators/order.validator.js` | not present yet | **100%** |
| **All files** | **43.40%** | **97.83%** |

Mutants after the improvement: 177 killed, 3 timeout, 2 survived, 2 without coverage, 4 runtime errors (invalid code, not counted).

**Update 2026-12-17:** after Seyfi's PR #6 added the `admin`, `cart` and `order` validators without tests, the score dropped to **84.24%** (still above the 80% gate). The new test file `backend/tests/unit/business.validators.test.js` brought every validator back to 100% and the total score to **97.83%**.

### 2.4 What the first run found

The first run showed real gaps in the test suite:

* **errorHandler.js (11.9%)** had almost no tests. A mutant that always sent the internal error message to the client survived. That would break SR-06 (no internal details in errors).
* **Security logging** was never checked. Mutants that removed `AUTH_NO_TOKEN`, `AUTH_INVALID_TOKEN` and `ACCESS_DENIED` events survived. That would break SR-07 (security events must be logged).
* **Validators** were only checked with one valid and one invalid example. Mutants that changed `max(100)` to `min(100)`, removed `.trim()`, or broke the password regex survived. That would weaken SR-04 (allowlist validation).
* **validate.js** did not check that all errors are reported (`abortEarly: false`) or that `params` and `query` are replaced correctly.

### 2.5 New tests written to kill the mutants

| File | What it checks |
|------|----------------|
| `backend/tests/unit/errorHandler.test.js` | Generic 500 message, no secrets or stack in production, `detail` only in development, 401/403 security logging with user id or `anonymous`, default message |
| `backend/tests/unit/auth.middleware.test.js` | Missing `cookies` object, exact security log events and fields, `authorize()` without a user, several allowed roles |
| `backend/tests/unit/validate.targets.test.js` | Unsupported target throws, `params` and `query` replaced without touching other targets, unknown fields stripped, all error messages returned |
| `backend/tests/unit/validators.test.js` | Boundary values (min/max) for every field, trimming, lowercase email, price rounding, each password rule on its own, UUID-only product ids including SQL injection strings |
| `backend/tests/unit/business.validators.test.js` | Allowed roles and order statuses only, cart quantity limits 1 to 99, UUID-only ids for cart items, orders and admin routes, shipping address length after trimming, and rejection of client-supplied fields such as `price`, `total`, `userId` and `isAdmin` |

The existing tests from Yusuf and Seyfi's source code were not changed.

### 2.6 Surviving mutants (equivalent mutants)

| File | Mutant | Why it is not a real gap |
|------|--------|--------------------------|
| `auth.validator.js:12` | Removes `^` from the password regex | All parts of the regex are look-aheads that start with `.*`. They give the same result with or without `^`, so no test can tell the difference. |
| `validate.js:9` | Changes the `default` branch of `getRequestTarget` | An unsupported target still throws the same error later in `setRequestTarget`, so the behaviour does not change. |

The two "no coverage" mutants are in the `default` branch of `setRequestTarget`, which cannot be reached because `getRequestTarget` already throws.

## 3. End-to-End Testing

### 3.1 Setup

| Setting | Value |
|---------|-------|
| Tool | `@playwright/test` 1.66.0, Chromium |
| Tests | `frontend/e2e/*.spec.js` (18 tests in 4 files) |
| Config | `frontend/playwright.config.js` |
| App under test | React dev server started by Playwright (`npm start`) |
| Backend | Not started. `REACT_APP_API_URL` points to a closed port, so the app uses its built-in demo data (`demoFallback.js`). This keeps the tests stable while the backend controllers are not finished. |
| Command | `cd frontend && npm run test:e2e` |
| Reports | `frontend/playwright-report/` (CI artifact `playwright-report`, with traces and screenshots on failure) |

### 3.2 Test cases

| Spec file | Test | Requirement |
|-----------|------|-------------|
| `access-control.spec.js` | Guest opening `/cart`, `/checkout`, `/orders`, `/profile`, `/admin` is redirected to `/login` (5 tests) | SR-03 |
| | Guest clicking "Add to Cart" is sent to login with a message | SR-03 |
| | Customer cannot see or open the Admin Dashboard | SR-03 |
| | Admin can open the Admin Dashboard | SR-03 |
| | Sign out removes the cart link and access to protected pages | SR-02 |
| `shopping-flow.spec.js` | Customer adds a product, sees `Cart (1)`, gets an error for a too-short address, places an order and lands on My Orders with `Cart (0)` | SR-04, SR-09 |
| `input-security.spec.js` | Empty login is rejected on the client | SR-04 |
| | Password field is masked | SR-02 |
| | Mismatched passwords are rejected on registration | SR-04 |
| | An `<img onerror>` payload in the user name is shown as plain text and never runs | XSS defence |
| `public-pages.spec.js` | Home page, product catalog with prices, product detail page, safe 404 page | Functional baseline |

### 3.3 Results

All **18 tests pass** in about 20 seconds.

To make sure the tests really detect problems, the `ProtectedRoute` guard was broken on purpose (it returned the page instead of redirecting). Four access-control tests failed immediately. After the change was reverted, all 18 tests passed again.

## 4. Supply-Chain Impact

The new tools are development dependencies only. After adding them:

* `npm audit --omit=dev` still reports **0** vulnerabilities for backend and frontend.
* No critical vulnerability exists in either full dependency tree.
* A moderate `qs` advisory inside Stryker's `typed-rest-client` was fixed with a scoped npm override (decision D-07 in `docs/supply-chain/supply-chain.md`).
* SBOMs and audit reports in `security/` were regenerated.

## 5. Limitations and Next Steps

* Mutation testing covers the security middleware and validators only. Controllers will be added to the `mutate` list when Seyfi's implementation is merged.
* E2E tests run against the demo data, not a real database. When the backend is ready, a second Playwright project can start the API and PostgreSQL and repeat the same flows.
* E2E tests run in Chromium only. Firefox and WebKit can be added in `playwright.config.js`.
