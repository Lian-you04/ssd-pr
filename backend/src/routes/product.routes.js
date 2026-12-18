// ============================================
// Product Routes
// ============================================
const express = require('express');
const router = express.Router();
const productController = require('../controllers/product.controller');
const { authenticate, authorize } = require('../middleware/auth');
const { validate } = require('../middleware/validate');
const { createProductSchema, updateProductSchema, productIdSchema, createReviewSchema } = require('../validators/product.validator');

// Public routes
router.get('/', productController.getAllProducts);
router.get('/:id', validate(productIdSchema, 'params'), productController.getProductById);

// Authenticated customer review route
router.post('/:id/reviews', authenticate, validate(productIdSchema, 'params'), validate(createReviewSchema), productController.createReview);

// Admin-only routes
router.post('/', authenticate, authorize('admin'), validate(createProductSchema), productController.createProduct);
router.put('/:id', authenticate, authorize('admin'), validate(productIdSchema, 'params'), validate(updateProductSchema), productController.updateProduct);
router.delete('/:id', authenticate, authorize('admin'), validate(productIdSchema, 'params'), productController.deleteProduct);

module.exports = router;
