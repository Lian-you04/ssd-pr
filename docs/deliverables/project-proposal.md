# Project Proposal

> **Deliverable 1** — SecureShop E-Commerce Platform

## 1. Project Title
**SecureShop** — Secure E-Commerce Platform

## 2. Team Members & Responsibilities

| Member | Primary Role | Assigned Steps & Responsibilities | PR Review Partner |
|--------|-------------|-----------------------------------|-------------------|
| **Seyfi** (Member 1) | Backend & Database Lead | **Steps 3, 4, 5:** `.env`, PostgreSQL + Prisma migrations & `seed.js`, `auth.controller.js` (bcrypt, HTTP-only JWT cookies, 5-attempt lockout), missing Joi validators (`cart`, `order`, `admin`), and all business controllers (`product`, `cart`, `order`, `admin` with RBAC/IDOR checks) | Reviews 2 PRs from **Dahir** |
| **Abel** (Member 2) | Security Documentation & Assurance Lead | **Steps 2, 11 (Report):** Complete Deliverables 1–3 (`project-proposal.md`, `security-requirements.md` traceability matrix, `threat-model.md` DFD & risk matrix, `architecture.md` C4 diagrams) and compile the 15–25 page Final Security Assurance Report | Reviews 2 PRs from **Yusuf** |
| **Yusuf** (Member 3) | Frontend & Security-Testing Lead | **Steps 6, 7, 9 (SAST/DAST):** Build React SPA (`public/index.html`, 10 pages, `CartContext`, `ProtectedRoute`, `AdminRoute`), implement unit & negative security tests (`auth.test.js`, `authorization.test.js`), run ESLint Security & OWASP ZAP, and document remediation evidence (`validate.js` fix) | Reviews 2 PRs from **Abel** |
| **Dahir** (Member 4) | DevSecOps & Supply-Chain Lead | **Steps 1, 9 (Secret Scan), 10, 11 (Slides):** Commit `package-lock.json` lockfiles, harden `.github/workflows/ci.yml` (`npm ci`, Gitleaks secret scan, critical fail gates), generate CycloneDX SBOMs, document `npm audit` SCA risk decisions, and prepare the 15–20 min presentation slides | Reviews 2 PRs from **Seyfi** |

## 3. Problem Statement
Build a secure e-commerce platform that demonstrates security engineering across the entire software development lifecycle. The platform allows customers to browse products while administrators manage the product catalog and orders.

## 4. Target Users
- **Customers**: General users who register, browse products, and place orders.
- **Administrators**: Staff members who manage products, orders, and user accounts.

## 5. Application Scope
- User registration and authentication (JWT, bcrypt).
- Product catalog management (CRUD — admin only).
- Shopping cart management.
- Order placement and tracking.
- Admin dashboard with order/user management.
- Security logging and audit trail.

## 6. Principal Assets
User credentials, personal data, order data, session tokens, admin privileges, product catalog, and audit logs.

## 7. Technology Stack
- **Frontend**: React 18, React Router, Axios.
- **Backend**: Node.js, Express.js.
- **Database**: PostgreSQL with Prisma ORM.
- **Authentication**: JWT + bcrypt, HTTP-only cookies.
- **Security Testing**: Jest, OWASP ZAP, ESLint Security, Gitleaks.
- **CI/CD**: GitHub Actions.
- **SBOM**: CycloneDX

## 8. Preliminary Security Concerns
- Credential storage and password policy.
- Session management and token security.
- Input validation and injection prevention.
- Authorization enforcement (RBAC).
- Rate limiting and DoS prevention.
- Supply-chain security (dependency management).
- Secret management in CI/CD.
- Secure error handling and logging.

## 9. Planned Deliverables & Owners
1. Project Proposal (**Abel**).
2. Security Requirements Specification (**Abel**).
3. Threat Model & Secure Design Review (**Abel**).
4. Secure Implementation (**Seyfi** — Backend & DB; **Yusuf** — Frontend).
5. Security Testing Portfolio (**Yusuf**).
6. Supply-Chain & CI/CD Evidence (**Dahir**).
7. Final Security Assurance Report (**Abel**).
8. Final Demonstration & Oral Defense (**Dahir** — Slides; all members present their assigned steps).

## 10. Project Schedule

| Week | Milestone | Deliverable |
|------|-----------|-------------|
| 2 | Project approval | Proposal |
| 3 | Requirements baseline | Security requirements spec |
| 4 | Threat-model review | Threat model |
| 5 | Architecture review | Architecture docs |
| 7 | First secure prototype | Auth, session mgmt, core workflow |
| 8 | Authorization review | RBAC implementation + negative tests |
| 10 | Code-review checkpoint | Peer reviews, SAST, secret scanning |
| 11 | Security-testing checkpoint | DAST, fuzzing, remediation records |
| 12 | Supply-chain checkpoint | SBOM, SCA, dependency decisions |
| 13 | CI/CD checkpoint | Automated security pipeline |
| 14 | Release candidate | Retesting, residual risks, draft report |
| 15 | Final submission | All deliverables + demo |
