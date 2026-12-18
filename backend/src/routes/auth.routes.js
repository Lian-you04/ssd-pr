// ============================================
// Auth Routes
// ============================================
const express = require('express');
const router = express.Router();
const authController = require('../controllers/auth.controller');
const { validate } = require('../middleware/validate');
const { registerSchema, loginSchema, updateProfileSchema, updatePasswordSchema } = require('../validators/auth.validator');
const { authenticate } = require('../middleware/auth');

// POST /api/auth/register
router.post('/register', validate(registerSchema), authController.register);

// POST /api/auth/login
router.post('/login', validate(loginSchema), authController.login);

// POST /api/auth/logout
router.post('/logout', authenticate, authController.logout);

// POST /api/auth/refresh-token
router.post('/refresh-token', authController.refreshToken);

// GET /api/auth/me — get current user profile
router.get('/me', authenticate, authController.getProfile);

// PUT /api/auth/me — update current user profile
router.put('/me', authenticate, validate(updateProfileSchema), authController.updateProfile);

// PUT /api/auth/password — change current user password
router.put('/password', authenticate, validate(updatePasswordSchema), authController.updatePassword);

// DELETE /api/auth/me — delete current user account
router.delete('/me', authenticate, authController.deleteAccount);

module.exports = router;
