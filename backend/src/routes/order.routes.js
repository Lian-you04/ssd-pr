// ============================================
// Order Routes
// ============================================
const express = require('express');
const router = express.Router();
const orderController = require('../controllers/order.controller');
const { authenticate } = require('../middleware/auth');
const { validate } = require('../middleware/validate');
const { createOrderSchema, orderIdParamSchema } = require('../validators/order.validator');

// All order routes require authentication
router.use(authenticate);

// POST /api/orders — place an order (checkout)
router.post('/', validate(createOrderSchema), orderController.createOrder);

// GET /api/orders — get user's order history
router.get('/', orderController.getUserOrders);

// GET /api/orders/:id — get order details
router.get('/:id', validate(orderIdParamSchema, 'params'), orderController.getOrderById);

module.exports = router;