# SecureShop — Final Demonstration & Oral Defense

> **Deliverable 8** | 15–20 minutes | 16 slides | Coordinator: Dahir (Member 4)

| Part | Slides | Presenter | Time |
|------|--------|-----------|------|
| Opening | 0 | Dahir | 0.5 min |
| Requirements & threat model | 1–3 | Abel | 4 min |
| Secure implementation & live demo | 4–7 | Seyfi | 5 min |
| Frontend, testing & remediation | 8–11 | Yusuf | 4 min |
| Supply chain & CI/CD | 12–15 | Dahir | 4 min |
| Q&A | – | All | 2–3 min |

---

## Slide 0 — Title

**SecureShop: A Secure E-Commerce Platform**

* Secure Software Development course project
* Team: Seyfi (Backend & DB), Abel (Security design & report), Yusuf (Frontend & testing), Dahir (DevSecOps & supply chain)
* Stack: React 18 · Node.js/Express · Prisma · PostgreSQL · GitHub Actions

**Speaker notes:** One sentence on the goal: security engineered into every SDLC phase, not added at the end.

---

## Slide 1 — Scope & Critical Assets (Abel)

* Customer: browse, cart, checkout, order history. Admin: products, orders, users
* Critical assets: credentials (A-01), personal data, orders & cart (A-03), product prices, JWT sessions (A-06), admin functions (A-07), audit logs (A-08)
* Out of scope: real payment processing, multi-tenant hosting

**Source:** `docs/deliverables/project-proposal.md`

---

## Slide 2 — Security Requirements SR-01..SR-12 (Abel)

| Area | Requirements |
|------|--------------|
| Authentication | SR-01 bcrypt (cost ≥ 12), SR-02 JWT in HTTP-only/Secure/SameSite cookies, SR-05 lockout after 5 failures, SR-10 rate limiting |
| Authorization | SR-03 server-side role checks, SR-09 no cross-user access (IDOR) |
| Input & errors | SR-04 allowlist validation, SR-06 no stack traces |
| Operations | SR-07 security logging, SR-08 HTTPS |
| Supply chain | SR-11 no secrets in code, SR-12 dependency auditing |

**Source:** `docs/security-requirements/security-requirements.md` (traceability matrix)

---

## Slide 3 — STRIDE Threat Model & DFD (Abel)

* DFD with trust boundaries: Browser ↔ API ↔ PostgreSQL, Admin zone
* 12 threats T-01..T-12, e.g. credential stuffing (T-01), JWT tampering (T-02), privilege escalation (T-03, T-09), injection (T-04), secrets in Git (T-11), vulnerable dependencies (T-12)
* Each threat mapped to a requirement and a test

**Visual:** DFD from `docs/architecture/SecureShop_Diagrams.drawio`

---

## Slide 4 — Secure Architecture (Seyfi)

* Middleware chain: Helmet → CORS allowlist → HPP → 10 kB body limit → cookie-parser → rate limiter → routes → central error handler
* Layers: routes → validators (Joi) → controllers → Prisma
* Secrets only from `.env` (never committed)

---

## Slide 5 — Data Layer with Prisma (Seyfi)

* Prisma schema with UUID primary keys (no guessable IDs)
* Parameterised queries only → SQL injection mitigated (T-04)
* Migrations and seed data under `backend/prisma/`

---

## Slide 6 — Authentication: JWT, Cookies & Lockout (Seyfi)

* bcrypt hashing (SR-01), short-lived access token + refresh token
* Tokens in HTTP-only, Secure, SameSite cookies (SR-02)
* 5 failed logins → account lockout (SR-05); auth endpoints rate-limited (SR-10)

---

## Slide 7 — RBAC, IDOR & Price Tampering + Live Demo (Seyfi)

* Server-side role check on every admin route (SR-03)
* Ownership check on cart and orders (SR-09)
* Prices always read from the database, never from the client
* **Live demo:** customer login → cart → checkout; customer tries `/api/admin/users` → 403

---

## Slide 8 — React Protections (Yusuf)

* `ProtectedRoute` / `AdminRoute` guards; unauthenticated users redirected to `/login`
* No `dangerouslySetInnerHTML`; React auto-escaping against XSS
* Axios with `withCredentials`, no tokens in `localStorage`

---

## Slide 9 — Unit & Negative Security Tests (Yusuf)

* Backend: 23 passing Jest tests (unit, integration, security) + 7 planned
* Negative cases: missing/expired/forged JWT → 401, customer on admin API → 403, SQLi-style path → 400, oversized body → 413, rate limit → 429
* Frontend: 4 tests for navigation and route guards

---

## Slide 10 — SAST & DAST Findings (Yusuf)

* SAST: ESLint + `eslint-plugin-security` → `security/detect-object-injection` in `validate.js`
* DAST: Supertest-based dynamic checks; OWASP ZAP baseline readiness (`security/dast/zap-baseline-report.md`)

---

## Slide 11 — Remediation REM-01: Before / After (Yusuf)

* Before: dynamic `req[property]` access in validation middleware
* After: fixed allowlist of `body`, `params`, `query`
* Regression test in `backend/tests/unit/validate.test.js`; residual risk Low

**Source:** `docs/remediation/REM-01-validate-object-injection.md`

---

## Slide 12 — Hardened CI/CD Pipeline & Fail Gates (Dahir)

```
build-and-test ──► sast ──► (fails on ESLint security errors)
               ├─► sca  ──► (fails on critical, or high in production deps)
               └─► sbom ──► CycloneDX artifacts
secret-scan (parallel) ──► (fails on any secret)
```

* `permissions: contents: read` on workflow and every job
* Actions pinned to commit SHAs, `persist-credentials: false`
* `npm ci` with lockfiles, `--ignore-scripts` where possible
* Reports uploaded as artifacts (30 days), SBOM 90 days

**Speaker notes:** Before: `npm install`, `|| true`, and `echo` placeholders meant the pipeline could never fail on a security issue. Now every security stage is a real gate.

---

## Slide 13 — Secret Scanning with Gitleaks (Dahir)

* Gitleaks 8.21.2, checksum-verified, ~200 default rules
* Full history: 14 commits scanned → **0 leaks**; working tree → **0 leaks**
* Allowlist limited to dummy test JWT secrets and `.env.example` placeholders, each justified
* Covers SR-11 / T-11

**Evidence:** `security/.gitleaks.toml`, `security/sca/reports/gitleaks-report.json`

---

## Slide 14 — CycloneDX SBOM & SCA Results (Dahir)

| | Backend | Frontend |
|--|---------|----------|
| SBOM components | 468 | 1,130 |
| Prod vulns before | 1 C / 2 H / 3 M | 1 C / 17 H / 46 M / 4 L |
| Prod vulns after | **0** | **0** |
| Full-tree critical after | 0 | 0 |

* CycloneDX 1.7 JSON with purl, licenses, SHA-512 hashes and dependency graph
* License review: all runtime deps MIT / ISC / BSD / Apache-2.0, no GPL/AGPL

**Evidence:** `security/sbom/`, `security/sca/reports/`, `docs/supply-chain/supply-chain.md`

---

## Slide 15 — Risk Decisions & Residual Risks (Dahir)

| Decision | Example |
|----------|---------|
| Upgrade | `bcrypt` 5 → 6 removes critical `tar` path traversal; `react-router-dom` 6 → 7 fixes open redirect; `uuid` 9 → 11 |
| Override | `websocket-driver` 0.8.3, `nth-check` 2.1.1 inside `react-scripts` |
| Accept / Defer | 13 high + 47 moderate in the `react-scripts` dev toolchain (not shipped); Jest/ESLint dev chains |

**Residual risks**

* CRA (`react-scripts`) is unmaintained → planned migration to Vite
* Distributed DoS beyond per-IP rate limiting
* CSRF relies on SameSite cookies; no CSRF token yet
* Full authenticated ZAP active scan pending until controllers are complete

**Closing line:** Every security claim in this presentation is backed by a test, a scan report or a CI gate in the repository.
