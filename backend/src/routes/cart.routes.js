// ============================================
// Cart Routes
// ============================================
const express = require('express');
const router = express.Router();
const cartController = require('../controllers/cart.controller');
const { authenticate } = require('../middleware/auth');
const { validate } = require('../middleware/validate');
const {
  addCartItemSchema,
  updateCartItemSchema,
  cartItemParamSchema,
} = require('../validators/cart.validator');

// All cart routes require authentication
router.use(authenticate);

// GET /api/cart — get user's cart
router.get('/', cartController.getCart);

// POST /api/cart/items — add item to cart
router.post('/items', validate(addCartItemSchema), cartController.addItem);

// PUT /api/cart/items/:itemId — update item quantity
router.put(
  '/items/:itemId',
  validate(cartItemParamSchema, 'params'),
  validate(updateCartItemSchema),
  cartController.updateItem
);

// DELETE /api/cart/items/:itemId — remove item from cart
router.delete(
  '/items/:itemId',
  validate(cartItemParamSchema, 'params'),
  cartController.removeItem
);

// DELETE /api/cart — clear cart
router.delete('/', cartController.clearCart);

module.exports = router;