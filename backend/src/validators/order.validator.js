const Joi = require('joi');

const createOrderSchema = Joi.object({
  shippingAddress: Joi.string().trim().min(10).max(500).required(),
});

const orderIdParamSchema = Joi.object({
  id: Joi.string().uuid().required(),
});

module.exports = {
  createOrderSchema,
  orderIdParamSchema,
};