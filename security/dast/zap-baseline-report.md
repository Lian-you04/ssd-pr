# Baseline Dynamic Verification & DAST Readiness Report

> **Target:** Express API (`backend/src/app.js`) | **Responsible:** Yusuf (Member 3)

## 1. Current Dynamic Checks Verified

Dynamic HTTP requests executed via Supertest against the Express application (`backend/tests/security/authorization.test.js` and `backend/tests/integration/health.test.js`) verified the following runtime controls:

| Check | Endpoint / Input | Observed Status & Result |
|-------|-----------------|--------------------------|
| Health & Security Headers | `GET /api/health` | `200 OK`; `x-content-type-options: nosniff`, `x-frame-options: SAMEORIGIN` present |
| Unauthenticated Access | `GET /api/cart`, `GET /api/orders`, `GET /api/admin/dashboard`, `GET /api/auth/me` | `401 Authentication required.` |
| Vertical Privilege Escalation | `GET /api/admin/users`, `POST /api/products` with `customer` JWT | `403 Access denied. Insufficient permissions.` |
| Expired / Forged JWT | `GET /api/cart`, `GET /api/admin/users` with expired or wrong-secret JWT | `401 Invalid or expired token.` |
| SQLi-Style Path Parameter | `GET /api/products/1%20OR%201=1` | `400 Validation failed.` |
| Weak Registration Input | `POST /api/auth/register` with weak password & invalid email | `400 Validation failed.` |
| Oversized Request Body | `POST /api/auth/login` with `>10kb` JSON payload | `413 Payload Too Large` |
| API Rate Limiting | Rapid requests exceeding `RATE_LIMIT_MAX` | `429 Too many requests, please try again later.` |

## 2. Pending Full OWASP ZAP Active Scan

Full authenticated OWASP ZAP spidering and active scanning against live database-backed endpoints (`login`, `register`, `products`, `cart`, `orders`, `admin`) will be executed once Seyfi merges Steps 3–5 (PostgreSQL migrations and controller implementations) and the frontend is connected.
