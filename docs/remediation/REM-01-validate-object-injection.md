# Remediation Record — REM-01: Dynamic Object Injection in Validation Middleware

> **Finding ID:** `F-01` | **Component:** `backend/src/middleware/validate.js` | **Status:** Resolved

## 1. Evidence That the Vulnerability / Warning Existed

Running ESLint with `eslint-plugin-security` (`.eslintrc.security.js`) against `backend/src/` prior to remediation produced 3 warnings in `backend/src/middleware/validate.js` (saved in `security/sast/reports/eslint-before.json`):

- Line 4: `no-unused-vars` — `'Joi' is assigned a value but never used`
- Line 12: `security/detect-object-injection` — `Function Call Object Injection Sink` on `req[property]`
- Line 25: `security/detect-object-injection` — `Generic Object Injection Sink` on `req[property] = value`

## 2. Root-Cause Technical Explanation

The middleware factory `validate(schema, property = 'body')` accessed and mutated the Express request object using dynamic bracket notation (`req[property]`). Although current routes only passed `'body'` or `'params'`, dynamic bracket indexing allows prototype-chain or unexpected property access (e.g., `__proto__`, `constructor`, or internal request properties) if a caller ever passes an unvalidated `property` argument.

## 3. Implemented Remediation

Replaced dynamic `req[property]` bracket access with explicit allowlisted `switch` helpers (`getRequestTarget` and `setRequestTarget`) supporting only `'body'`, `'params'`, and `'query'`, and throwing an error for any unsupported target. Removed the unused `Joi` import.

- Modified file: `backend/src/middleware/validate.js`

## 4. Verification / Retest Proving Resolution

Re-running ESLint Security after the fix (saved in `security/sast/reports/eslint-after.json`) confirmed **0 errors and 0 warnings** in `backend/src/middleware/validate.js` (total `backend/src/` warnings dropped from `26` to `23`, with zero `security/*` warnings remaining).

## 5. Regression Test Preventing Recurrence

Added `backend/tests/unit/validate.test.js` covering:
- Validating `req.body`, `req.params`, and `req.query`
- Stripping unknown properties (`stripUnknown: true`)
- Returning `400 Validation failed.` on invalid inputs
- Explicitly throwing `Unsupported validation target.` for prototype-related keys (`__proto__`, `constructor`)

Command: `npm test` in `backend/` → **4 passed suites, 23 passed tests** (`validate.js` statement coverage: `95.65%`).

## 6. Residual Risk Assessment

**Residual Risk:** Low. Only the three standard Express request input containers (`body`, `params`, `query`) can be read or written by the validation middleware.
