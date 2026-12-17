const Joi = require('joi');

const addCartItemSchema = Joi.object({
  productId: Joi.string().uuid().required(),
  quantity: Joi.number().integer().min(1).max(99).required(),
});

const updateCartItemSchema = Joi.object({
  quantity: Joi.number().integer().min(1).max(99).required(),
});

const cartItemParamSchema = Joi.object({
  itemId: Joi.string().uuid().required(),
});

module.exports = {
  addCartItemSchema,
  updateCartItemSchema,
  cartItemParamSchema,
};