# SecureShop — Secure E-Commerce Platform

> **Secure Software Development Course Project**
> An e-commerce platform built with security engineered into every phase of the SDLC.

## 🎯 Project Overview

SecureShop is a full-stack e-commerce platform designed with security as a first-class engineering concern. The project demonstrates security requirements analysis, threat modelling, secure architecture, secure implementation, security testing, supply-chain management, and secure CI/CD practices.

## 👥 Team & Work Division

To avoid waiting on each other and prevent file conflicts, the 11 project steps are split across 4 members. Each member works in their own folders and handles their own steps. For the full file-by-file and function-by-function guide, see [docs/TEAM_IMPLEMENTATION_GUIDE.md](docs/TEAM_IMPLEMENTATION_GUIDE.md).

| Member             | Assigned Steps                            | Owned Folders & Tasks                                                                                                                                                                                                                                                                                                                         | PR Review Pair                        |
| ------------------ | ----------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------- |
| **Seyfi** (Member 1) | Steps 3, 4, 5                             | **Backend & Database:** Set up `.env`, PostgreSQL, Prisma migrate & seed (`backend/prisma/`), auth controller (`register`, `login`, `logout`, `refreshToken`, 5-attempt lockout), and all business controllers (`product`, `cart`, `order`, `admin`)                                                                | Reviews 2 PRs from **Dahir** |
| **Abel** (Member 2) | Steps 2, 11 (Report)                      | **Security Docs & Final Report:** Complete Deliverables 1–3 (`docs/deliverables/project-proposal.md`, `docs/security-requirements/`, `docs/threat-model/` with DFD, `docs/architecture/`) and compile the final 15–25 page Assurance Report                                                                                   | Reviews 2 PRs from **Yusuf** |
| **Yusuf** (Member 3) | Steps 6, 7, 9 (SAST/DAST)                 | **Frontend, Tests & Security Scans:** Build `frontend/` pages (`public/index.html`, Login, Register, Products, Cart, Orders, Admin, route guards), write unit & negative security tests (`backend/tests/`), run ESLint Security & OWASP ZAP, and document at least 1 vulnerability fix (`docs/testing/`, `docs/remediation/`) | Reviews 2 PRs from **Abel** |
| **Dahir** (Member 4) | Steps 1, 9 (Secret Scan), 10, 11 (Slides) | **DevSecOps, Supply-Chain & Presentation:** Commit `package-lock.json` files, add Gitleaks secret scanning and critical-failure gates to `.github/workflows/ci.yml`, generate CycloneDX SBOM (`security/sbom/`), document `npm audit` decisions (`docs/supply-chain/`), and prepare the 15–20 min presentation slides        | Reviews 2 PRs from **Seyfi** |

### 🤝 How We Work Together

- **No waiting:** **Seyfi** (backend/DB), **Abel** (docs), **Yusuf** (frontend/tests using existing API contracts), and **Dahir** (CI/CD & SBOM) can all start right away.
- **Branch & PR rule:** Everyone develops on their own branch, pushes with their own GitHub account, and opens a Pull Request.
- **Code reviews (Step 8):** Every member completes 2 security-focused PR reviews using the fixed pairs above.
- **Oral defense (Step 11):** Each member presents and defends their own assigned steps.

## 🏗️ Tech Stack

| Layer              | Technology                                  |
| ------------------ | ------------------------------------------- |
| **Frontend** | React 18, React Router, Axios               |
| **Backend**  | Node.js, Express.js                         |
| **Database** | PostgreSQL                                  |
| **Auth**     | JWT + bcrypt, HTTP-only cookies             |
| **ORM**      | Prisma                                      |
| **Testing**  | Jest, Supertest, OWASP ZAP, ESLint Security |
| **CI/CD**    | GitHub Actions                              |
| **SBOM**     | CycloneDX                                   |

## 🔐 User Roles

- **Customer** — Browse products, manage cart, place orders, view order history
- **Admin** — Manage products, view all orders, manage users, access admin dashboard

## 📁 Project Structure

```
ssd-pr/
├── backend/                    # Express.js API server
│   ├── src/
│   │   ├── config/             # DB, env, security configs
│   │   ├── controllers/        # Route handlers
│   │   ├── middleware/         # Auth, validation, rate-limit, error handler
│   │   ├── models/             # Prisma schema & DB models
│   │   ├── routes/             # API route definitions
│   │   ├── services/           # Business logic layer
│   │   ├── utils/              # Helpers, logger, crypto
│   │   └── validators/         # Joi allowlist schemas (auth, product, cart, order, admin)
│   ├── tests/
│   │   ├── unit/               # Unit tests (auth, lockout, cookies)
│   │   ├── integration/        # Integration tests (health, API)
│   │   └── security/           # Negative security tests (RBAC, IDOR, SQLi, XSS)
│   ├── prisma/                 # Prisma schema, migrations & seed.js
│   ├── package.json
│   └── .env.example
├── frontend/                   # React SPA
│   ├── src/
│   │   ├── components/         # UI components (auth, products, cart, admin)
│   │   ├── pages/              # Page-level components
│   │   ├── hooks/              # Custom React hooks
│   │   ├── services/           # API client & interceptors
│   │   ├── utils/              # Frontend utilities
│   │   └── context/            # React context (auth, cart)
│   ├── public/
│   └── package.json
├── docs/                       # Security documentation & guides
│   ├── TEAM_IMPLEMENTATION_GUIDE.md  # Step-by-step file & function ownership guide
│   ├── SecureShop-Project-Guide-EN.pdf # Technical roadmap & chronological guide
│   ├── SecureShop_Status_Report.pdf  # Interim progress report
│   ├── security-requirements/  # Deliverable 2 (Abel)
│   ├── threat-model/           # Deliverable 3 (Abel)
│   ├── architecture/           # Architecture diagrams & decisions (Abel)
│   ├── testing/                # Deliverable 5 — test plans & results (Yusuf)
│   ├── supply-chain/           # Deliverable 6 — SBOM, SCA (Dahir)
│   ├── remediation/            # Vulnerability fix records (Yusuf)
│   └── deliverables/           # Proposal, final report (Abel) & slides (Dahir)
├── security/                   # Security tool configurations
│   ├── sast/                   # Static analysis configs
│   ├── dast/                   # Dynamic analysis configs
│   ├── sca/                    # Software composition analysis
│   └── sbom/                   # Generated SBOMs
├── .github/workflows/          # CI/CD pipeline
├── .gitignore
├── .env.example
└── README.md
```

## 🚀 Getting Started

### Prerequisites

- Node.js ≥ 18
- PostgreSQL ≥ 14
- npm or yarn

### Installation

```bash
# Clone the repository
git clone <repo-url>
cd ssd-pr

# Install backend dependencies
cd backend && npm install

# Install frontend dependencies
cd ../frontend && npm install

# Set up environment variables
cp backend/.env.example backend/.env
# Edit .env with your database credentials

# Run database migrations & seed initial data
cd backend && npx prisma migrate dev && npm run prisma:seed

# Start development servers
# Terminal 1: Backend
cd backend && npm run dev

# Terminal 2: Frontend
cd frontend && npm start
```

## 📋 Deliverables & Owners

1. **Project Proposal** — Scope, team, schedule (**Abel**)
2. **Security Requirements Specification** — 12 testable requirements & traceability matrix (**Abel**)
3. **Threat Model & Secure Design Review** — DFD, STRIDE, risk assessment (**Abel**)
4. **Secure Implementation** — Backend API & DB (**Seyfi**), React SPA & route guards (**Yusuf**)
5. **Security Testing Portfolio** — Unit/negative tests, SAST, DAST, remediation proof (**Yusuf**)
6. **Supply-Chain & CI/CD Evidence** — Lockfiles, Gitleaks, CycloneDX SBOM, SCA, fail gates (**Dahir**)
7. **Final Security Assurance Report** — 15–25 page comprehensive report (**Abel**)
8. **Final Demonstration & Oral Defense** — 15–20 min slides (**Dahir** coordinates; all 4 members present their own steps)

## 📄 License

This project is for educational purposes only.
