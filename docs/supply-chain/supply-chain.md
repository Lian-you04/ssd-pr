# Supply-Chain & CI/CD Evidence

> **Deliverable 6** | **Owner:** Dahir (Member 4) | **Evidence date:** 2026-12-14

| Evidence | Location |
|----------|----------|
| Lockfiles | `backend/package-lock.json`, `frontend/package-lock.json` (lockfileVersion 3) |
| CycloneDX SBOMs | `security/sbom/backend-sbom.json`, `security/sbom/frontend-sbom.json` |
| SCA reports | `security/sca/reports/backend-npm-audit.json`, `security/sca/reports/frontend-npm-audit.json` |
| Secret scan report | `security/sca/reports/gitleaks-report.json` |
| Gitleaks configuration | `security/.gitleaks.toml` |
| CI/CD pipeline | `.github/workflows/ci.yml` (reports are also uploaded as workflow artifacts) |

`security/sca/reports/` was removed from `.gitignore` so the SCA and secret-scan evidence is versioned in the repository. SAST and DAST raw reports stay ignored locally and are published as CI artifacts.

## 1. Dependency Inventory

Lockfiles were generated with `npm install` (Node.js 22, npm 10.9) and are now the single source of truth for CI (`npm ci`). They pin **685** backend and **1,517** frontend package entries (direct + transitive) with `integrity` (SHA-512) hashes.

### 1.1 Backend (`backend/package.json`)

| Package | Locked version | Scope | Purpose | License |
|---------|----------------|-------|---------|---------|
| `@prisma/client` | 5.22.0 | runtime | Type-safe ORM client (parameterised queries, SR-04) | Apache-2.0 |
| `bcrypt` | 6.0.0 | runtime | Password hashing, cost ≥ 12 (SR-01) | MIT |
| `cookie-parser` | 1.4.7 | runtime | Reads HTTP-only JWT cookies (SR-02) | MIT |
| `cors` | 2.8.6 | runtime | Origin allowlist for the SPA | MIT |
| `dotenv` | 16.6.1 | runtime | Loads secrets from `.env` (never committed, SR-11) | BSD-2-Clause |
| `express` | 4.22.3 | runtime | HTTP framework | MIT |
| `express-rate-limit` | 7.5.1 | runtime | Rate limiting (SR-10) | MIT |
| `express-validator` | 7.3.2 | runtime | Request validation helpers (SR-04) | MIT |
| `helmet` | 7.2.0 | runtime | Security headers | MIT |
| `hpp` | 0.2.3 | runtime | HTTP parameter pollution protection | ISC |
| `joi` | 17.13.9 | runtime | Allowlist validation schemas (SR-04) | BSD-3-Clause |
| `jsonwebtoken` | 9.0.3 | runtime | JWT signing / verification (SR-02) | MIT |
| `morgan` | 1.12.1 | runtime | HTTP access logging (SR-07) | MIT |
| `uuid` | 11.1.1 | runtime | UUID helper (reserved for controllers) | MIT |
| `winston` | 3.19.0 | runtime | Structured security logging (SR-07) | MIT |
| `eslint` | 8.57.1 | dev | Linting / SAST engine | MIT |
| `eslint-plugin-security` | 1.7.1 | dev | Security lint rules (SAST) | Apache-2.0 |
| `jest` | 29.7.0 | dev | Unit, integration and security tests | MIT |
| `nodemon` | 3.1.14 | dev | Local auto-reload | MIT |
| `prisma` | 5.22.0 | dev | Prisma CLI (migrate / generate) | Apache-2.0 |
| `supertest` | 6.3.4 | dev | HTTP-level negative tests | MIT |
| `@stryker-mutator/core` | 10.1.1 | dev | Mutation testing engine | Apache-2.0 |
| `@stryker-mutator/jest-runner` | 10.1.1 | dev | Runs Jest tests for each mutant | Apache-2.0 |

### 1.2 Frontend (`frontend/package.json`)

| Package | Locked version | Scope | Purpose | License |
|---------|----------------|-------|---------|---------|
| `axios` | 1.22.0 | runtime | API client (`withCredentials` cookies) | MIT |
| `react` | 18.3.1 | runtime | UI library (auto-escaping, XSS defence) | MIT |
| `react-dom` | 18.3.1 | runtime | DOM renderer | MIT |
| `react-router-dom` | 7.18.7 | runtime | Client routing, protected routes | MIT |
| `react-scripts` | 5.0.1 | dev | Build / dev server / Jest toolchain (moved from `dependencies`) | MIT |
| `@testing-library/react` | 14.3.1 | dev | Component tests | MIT |
| `@testing-library/jest-dom` | 5.17.0 | dev | DOM assertions | MIT |
| `@testing-library/user-event` | 14.6.15 | dev | User interaction simulation | MIT |
| `eslint-plugin-security` | 1.7.1 | dev | Security lint rules | Apache-2.0 |
| `@playwright/test` | 1.66.0 | dev | End-to-end browser tests | Apache-2.0 |

`react-scripts` only builds the static bundle and is not shipped to the browser, so it now lives in `devDependencies`. This makes `npm audit --omit=dev` an accurate view of what actually runs in production.

## 2. SBOM

| Property | Backend | Frontend |
|----------|---------|----------|
| File | `security/sbom/backend-sbom.json` | `security/sbom/frontend-sbom.json` |
| Format | CycloneDX JSON | CycloneDX JSON |
| Spec version | 1.7 | 1.7 |
| Generator | `@cyclonedx/cyclonedx-npm` 7.0.1 | `@cyclonedx/cyclonedx-npm` 7.0.1 |
| Root component | `secureshop-backend@1.0.0` | `secureshop-frontend@1.0.0` |
| Direct dependencies | 23 (15 runtime + 8 dev) | 10 (4 runtime + 6 dev) |
| Total unique components (direct + transitive) | **539** | **1,133** |

Each component carries a `purl` (`pkg:npm/...`), version, declared license and the SHA-512 hash taken from the lockfile, plus the full dependency graph (`dependencies` section). The SBOMs are regenerated on every pipeline run by the `sbom` job (with `--output-reproducible --validate`) and uploaded as the `cyclonedx-sbom` artifact (90-day retention).

Commands used locally:

```bash
cd backend  && npx @cyclonedx/cyclonedx-npm --output-format JSON --output-file ../security/sbom/backend-sbom.json
cd frontend && npx @cyclonedx/cyclonedx-npm --output-format JSON --output-file ../security/sbom/frontend-sbom.json
```

## 3. SCA Results

Tool: `npm audit` (GitHub Advisory Database). Full JSON output is stored in `security/sca/reports/`.

### 3.1 Initial scan (before remediation)

| Scope | Critical | High | Moderate | Low | Total |
|-------|----------|------|----------|-----|-------|
| Backend – full tree | 1 | 2 | 25 | 0 | 28 |
| Backend – production only | 1 | 2 | 3 | 0 | 6 |
| Frontend – full tree | 1 | 17 | 46 | 4 | 68 |
| Frontend – production only (`react-scripts` still a runtime dependency) | 1 | 17 | 46 | 4 | 68 |

### 3.2 Final scan (after remediation, committed reports)

| Scope | Critical | High | Moderate | Low | Total |
|-------|----------|------|----------|-----|-------|
| Backend – full tree | 0 | 0 | 26 | 0 | 26 |
| Backend – production only | **0** | **0** | **0** | **0** | **0** |
| Frontend – full tree | 0 | 13 | 47 | 4 | 64 |
| Frontend – production only | **0** | **0** | **0** | **0** | **0** |

All remaining findings are in development or build tooling:

* **Backend:** the `jest` 29 chain (`@jest/*`, `babel-plugin-istanbul`, `test-exclude`, `glob`), the `eslint` 8 chain (`file-entry-cache`, `flat-cache`, `rimraf`) and `nodemon` → `minimatch`. All moderate.
* **Frontend:** the `react-scripts` 5.0.1 toolchain: `webpack-dev-server` / `webpack-dev-middleware` (GHSA-9jgg-88mc-972h, GHSA-4v9v-hfq4-rm2v, GHSA-g84c-rxfj-3j2c), `serialize-javascript` (GHSA-5c6j-r48x-rmvq), `postcss` (GHSA-7fh5-64p2-3v2j), `svgo` / `@svgr/*`, `workbox-build`, `rollup-plugin-terser`, `bfj` / `jsonpath` / `underscore`, plus moderate/low items in Jest 27, `jsdom` and `typescript-eslint`.

## 4. Secret Scanning Results

| Item | Result |
|------|--------|
| Tool | Gitleaks 8.21.2 (release tarball verified with SHA-256 `5bc41815…16e3ba`) |
| Configuration | `security/.gitleaks.toml` (`useDefault = true`, ~200 built-in rules) |
| Git history scan | `gitleaks git . --config security/.gitleaks.toml --redact` → **14 commits scanned, no leaks found** |
| Working tree scan | `gitleaks dir .` (with and without the allowlist) → **no leaks found** |
| Report | `security/sca/reports/gitleaks-report.json` (empty array = zero findings) |

Allowlist (only known non-secret values; real secrets are never allowlisted):

| Entry | Reason |
|-------|--------|
| `unit-test-jwt-secret-key`, `security-test-jwt-secret-key`, `wrong-secret-key` | Dummy JWT secrets used only inside Jest tests (`backend/tests/`) when `JWT_SECRET` is not provided |
| `CHANGE_ME…`, `postgresql://user:password@localhost:5432/secureshop` | Placeholders in `.env.example` templates |
| `package-lock.json`, `security/sbom/*.json`, `security/sca/reports/*.json`, `security/sast/reports/*.json` | Generated files containing integrity hashes and advisory text that can look like high-entropy strings |
| `.env.example` files | Templates without real values; real `.env` files are excluded by `.gitignore` |

In CI the `secret-scan` job checks out the full history (`fetch-depth: 0`), runs the same command with `--exit-code 1`, and fails the pipeline on any finding.

## 5. Dependency Risk Decisions

| # | Dependency | Version | CVE / Issue | Decision | Justification |
|---|------------|---------|-------------|----------|---------------|
| D-01 | `bcrypt` → `@mapbox/node-pre-gyp` → `tar` | 5.1.1 → **6.0.0** | `tar` Critical: GHSA-34x7-hfp2-rc4v, GHSA-8qq5-rm4j-mr97, GHSA-83g3-92jg-28cx (path traversal / arbitrary file overwrite on extraction); `node-pre-gyp` High | **Upgrade** | **Exploitability:** a malicious or tampered prebuilt archive extracted during install can write outside the package folder. **Reachability:** install time on developer machines and CI runners, inside a production dependency. **Business impact:** compromise of the build host or CI secrets; bcrypt protects every password (SR-01). **Compatibility:** bcrypt 6 keeps the same `hash` / `compare` API and needs Node ≥ 18; existing hashes stay valid; verified with a hash/compare round trip and all 23 backend tests passing. **Available fix:** 6.0.0 uses `node-gyp-build` and removes `node-pre-gyp`, `tar`, `rimraf` and `glob` from the production tree. |
| D-02 | `uuid` | 9.0.1 → **11.1.1** | GHSA-w5hq-g745-h8pq (Moderate, missing buffer bounds check in v3/v5/v6 with `buf`) | **Upgrade** | **Exploitability:** low, requires calling v3/v5/v6 with a caller-supplied buffer. **Reachability:** not imported anywhere in `backend/src` (IDs are generated by Prisma `@default(uuid())`). **Business impact:** low. **Compatibility:** 11.1.1 still ships CommonJS, the same `v4()` API and needs no code change. **Available fix:** 11.1.1. Upgrading now keeps the production audit at zero before Seyfi's controllers start using it. |
| D-03 | `react-router` / `react-router-dom` | 6.x → **7.18.7** | High: open redirect via backslash in `<Link>` / `useNavigate` (CVE-2025-68470 bypass); SSR `deserializeErrors()` constructor injection | **Upgrade** | **Exploitability:** needs attacker-controlled navigation targets or SSR hydration. **Reachability:** low today: every `navigate()` target in `frontend/src` is a hard-coded path and the SPA does not use SSR, but the package ships in the production bundle. **Business impact:** phishing redirects from the shop domain. **Compatibility:** v7 keeps the v6 API used by the app (`BrowserRouter`, `Routes`, `Route`, `Link`, `NavLink`, `Navigate`, `useNavigate`, `useParams`, `useLocation`); Jest 27 needed a `moduleNameMapper` for `react-router/dom` and a jsdom environment with `TextEncoder` (`frontend/jest-environment.js`). All 4 frontend tests pass and `npm run build` succeeds. **Available fix:** no patched 6.x line exists; 7.18.7 fixes both advisories. |
| D-04 | `react-scripts` → `webpack-dev-server` → `sockjs` → `websocket-driver` | 0.7.x → **0.8.3** (npm `overrides`) | Critical: malformed `Sec-WebSocket-Key1` DoS and message corruption | **Upgrade (override)** | **Exploitability:** network-reachable only while the local dev server runs. **Reachability:** development only, never in the production bundle. **Business impact:** developer DoS. **Compatibility:** 0.8.x is API-compatible with `faye-websocket` 0.11; dev server and tests verified. **Available fix:** 0.8.3 via `overrides`. `nth-check` was also overridden to `^2.1.1` (ReDoS, GHSA-rp65-9cf3-cjxr). |
| D-05 | Remaining `react-scripts` 5.0.1 toolchain (`webpack-dev-server`, `webpack-dev-middleware`, `serialize-javascript`, `postcss`, `svgo`, `workbox-build`, …) | transitive | 13 High / 47 Moderate / 4 Low (dev only) | **Accept + Defer** | **Exploitability:** requires a developer to open a malicious site while `npm start` runs (dev server) or attacker-controlled CSS/SVG/build input. **Reachability:** none in production; `npm audit --omit=dev` reports 0. **Business impact:** limited to developer workstations. **Compatibility:** `npm audit fix --force` suggests `react-scripts@0.0.0` (breaking); CRA is unmaintained. **Available fix:** only by migrating the build to Vite, deferred to after the course deadline. Mitigation: dev server bound to localhost, Chromium browser for development, CI gate on runtime dependencies. |
| D-06 | Backend `jest` 29, `eslint` 8, `nodemon` 3 and `@stryker-mutator` 10 chains | transitive | 26 Moderate (`glob` GHSA-c6wh-w8c3-cv3g, `minimatch` GHSA-g3hv-75wg-m249, GHSA-c859-jr93-m5j4) | **Accept** | **Exploitability:** needs attacker-controlled glob patterns or file paths. **Reachability:** test, lint and local reload tooling only; no CI input is attacker-controlled. **Business impact:** negligible. **Compatibility:** suggested fixes are major versions (`eslint` 10 flat config, which would break `.eslintrc.security.js`). **Available fix:** major upgrades; revisit when ESLint config is migrated. |
| D-07 | `@stryker-mutator/core` → `typed-rest-client` → `qs` | 6.15.1 → **6.16.3** (scoped npm `overrides`) | `qs` Moderate: GHSA-q8mj-m7cp-5q26, GHSA-x5fp-wj9c-mxmx, GHSA-4mjr-xmp4-gh2g, GHSA-6pq8-jhm2-2vcw (DoS) | **Upgrade (override)** | **Exploitability:** needs attacker-controlled query strings. **Reachability:** only inside the Stryker dashboard reporter, which we do not use; dev only. **Business impact:** none for production. **Compatibility:** same minor line; mutation run verified (97.48%). **Available fix:** 6.16.3, already used by Express. The override is scoped to `typed-rest-client` so Express keeps its own resolution. |

## 6. CI/CD Pipeline Security

The pipeline is defined in `.github/workflows/ci.yml` and runs on pushes to `main` / `develop`, on pull requests to `main`, and manually (`workflow_dispatch`).

### 6.1 Jobs

| Job | Depends on | What it does | Fail condition |
|-----|-----------|--------------|----------------|
| `build-and-test` | – | `npm ci` (backend + frontend) with npm cache keyed on both lockfiles, `npx prisma generate`, backend unit / integration / security tests, frontend tests | Any failing test or lockfile mismatch |
| `sast` | build-and-test | ESLint + `eslint-plugin-security` on `backend/src`, JSON report uploaded as `sast-eslint-report` | Any **error-level** finding (no more `|| true`) |
| `secret-scan` | – | Gitleaks 8.21.2 CLI (checksum-verified) over the full git history with `security/.gitleaks.toml` | Any secret found (`--exit-code 1`) |
| `sca` | build-and-test | `npm audit --json` for both projects, reports uploaded as `sca-npm-audit-reports` | Any **critical** advisory in the full tree, or any **high/critical** advisory in production dependencies |
| `sbom` | build-and-test | `npm ci --ignore-scripts`, CycloneDX 7.0.1 with `--validate`, uploaded as `cyclonedx-sbom` | SBOM generation or schema validation failure |
| `mutation` | build-and-test | Stryker 10 (Node 22) mutates `backend/src/middleware` and `backend/src/validators`, report uploaded as `mutation-report` | Mutation score below **80%** |
| `e2e` | build-and-test | Playwright starts the React app and runs 18 browser tests in Chromium, report uploaded as `playwright-report` | Any failing E2E test |

### 6.2 Hardening controls

| Control | Implementation |
|---------|----------------|
| Least privilege | Workflow-level and job-level `permissions: contents: read`; no job can write to the repository, packages or PRs |
| Third-party actions | Only GitHub-maintained actions, pinned to full commit SHAs: `actions/checkout@11d5960…` (v4.4.0), `actions/setup-node@49933ea…` (v4.4.0), `actions/upload-artifact@ea165f8…` (v4.6.2). Gitleaks is installed as a CLI from its official release with SHA-256 verification instead of a third-party action |
| Credential exposure | `persist-credentials: false` on every checkout, so the `GITHUB_TOKEN` is not left in `.git/config` for later steps |
| Deterministic installs | `npm ci` only; the build fails if `package.json` and `package-lock.json` disagree |
| Install-script risk | `npm ci --ignore-scripts` in `sast` and `sbom`, where native builds are not needed |
| Tool pinning | CycloneDX (`7.0.1`) and Gitleaks (`8.21.2`) versions are pinned in workflow `env` |
| Fail gates | SAST errors, any secret, critical SCA findings and high production SCA findings stop the pipeline |
| Evidence retention | Reports uploaded with `if: always()` (30 days); SBOMs kept 90 days |
| Resource limits | `timeout-minutes` on every job and `concurrency` cancelling superseded runs |
| Secret management | No secrets are needed by the pipeline. Runtime secrets (`DATABASE_URL`, `JWT_SECRET`) live only in local `.env` files (ignored by git) or in GitHub Encrypted Secrets / the hosting platform for deployment, never in the workflow file |

### 6.3 Secure deployment procedure

1. Work on a feature branch and open a pull request to `main`; direct pushes to `main` should be blocked with branch protection.
2. The pull request must pass all seven jobs and receive one security-focused review (Step 8 review pairs).
3. After merge, the `main` pipeline re-runs and publishes fresh SBOM, SCA and secret-scan artifacts for the release.
4. Production secrets are injected by the hosting platform from its secret store; HTTPS is enforced (SR-08).
5. Any new dependency must keep `npm audit --omit=dev --audit-level=high` clean or get a documented decision in Section 5.

## 7. License Review

License data comes from the `licenses` field of every SBOM component.

| License | Backend components | Frontend components | Type | Compatible |
|---------|-------------------|---------------------|------|------------|
| MIT | 437 | 962 | Permissive | Yes |
| ISC | 37 | 44 | Permissive | Yes |
| BSD-3-Clause | 23 | 23 | Permissive | Yes |
| Apache-2.0 | 29 | 28 | Permissive (patent grant) | Yes |
| BSD-2-Clause | 8 | 26 | Permissive | Yes |
| CC0-1.0 / `MIT OR CC0-1.0` | 1 | 42 | Public domain / permissive | Yes |
| Unlicense, 0BSD | 1 | 3 | Public domain / permissive | Yes |
| BlueOak-1.0.0 (`graceful-fs`) | 1 | 1 | Permissive | Yes |
| Python-2.0 (`argparse`) | 1 | 0 | Permissive | Yes |
| CC-BY-4.0 (`caniuse-lite`) | 1 | 1 | Attribution (data only, build time) | Yes |
| MPL-2.0 (`axe-core`), `Apache-2.0 OR MPL-1.1` (`harmony-reflect`) | 0 | 2 | Weak file-level copyleft (dev only, unmodified) | Yes |
| `BSD-3-Clause OR GPL-2.0` (`node-forge`) | 0 | 1 | Dual license, BSD-3-Clause elected (dev server only) | Yes |

**Conclusion:** no GPL, AGPL, LGPL or SSPL-only dependency is present. All runtime dependencies are MIT, ISC, BSD or Apache-2.0. The few weak-copyleft or attribution licenses belong to unmodified development tooling that is not distributed in the production bundle, so they are compatible with this educational project and with a future proprietary or open-source release.
