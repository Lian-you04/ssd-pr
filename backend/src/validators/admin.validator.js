const Joi = require('joi');

const updateRoleSchema = Joi.object({
  role: Joi.string().valid('customer', 'admin').required(),
});

const updateOrderStatusSchema = Joi.object({
  status: Joi.string().valid('pending', 'processing', 'shipped', 'delivered', 'cancelled').required(),
});

const uuidParamSchema = Joi.object({
  id: Joi.string().uuid().required(),
});

module.exports = {
  updateRoleSchema,
  updateOrderStatusSchema,
  uuidParamSchema,
};