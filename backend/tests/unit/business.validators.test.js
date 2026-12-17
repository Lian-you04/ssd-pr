const {
  updateRoleSchema,
  updateOrderStatusSchema,
  uuidParamSchema,
} = require('../../src/validators/admin.validator');
const {
  addCartItemSchema,
  updateCartItemSchema,
  cartItemParamSchema,
} = require('../../src/validators/cart.validator');
const { createOrderSchema, orderIdParamSchema } = require('../../src/validators/order.validator');

const VALID_UUID = '3f2504e0-4f89-41d3-9a0c-0305e82c3301';
const INVALID_IDS = ['1', '1 OR 1=1', "' OR '1'='1", 'not-a-uuid', ''];

function check(schema, value) {
  return schema.validate(value, { abortEarly: false });
}

describe('admin validators', () => {
  describe('updateRoleSchema', () => {
    it.each(['customer', 'admin'])('accepts the %s role', (role) => {
      const { error, value } = check(updateRoleSchema, { role });

      expect(error).toBeUndefined();
      expect(value).toEqual({ role });
    });

    it.each(['superadmin', 'Admin', 'root', '', 42])('rejects the role %p', (role) => {
      expect(check(updateRoleSchema, { role }).error).toBeDefined();
    });

    it('requires a role', () => {
      expect(check(updateRoleSchema, {}).error).toBeDefined();
    });

    it('rejects extra fields such as isAdmin', () => {
      expect(check(updateRoleSchema, { role: 'customer', isAdmin: true }).error).toBeDefined();
    });
  });

  describe('updateOrderStatusSchema', () => {
    it.each(['pending', 'processing', 'shipped', 'delivered', 'cancelled'])('accepts the %s status', (status) => {
      const { error, value } = check(updateOrderStatusSchema, { status });

      expect(error).toBeUndefined();
      expect(value).toEqual({ status });
    });

    it.each(['refunded', 'PAID', 'Shipped', '', null])('rejects the status %p', (status) => {
      expect(check(updateOrderStatusSchema, { status }).error).toBeDefined();
    });

    it('requires a status', () => {
      expect(check(updateOrderStatusSchema, {}).error).toBeDefined();
    });
  });

  describe('uuidParamSchema', () => {
    it('accepts a UUID', () => {
      expect(check(uuidParamSchema, { id: VALID_UUID }).error).toBeUndefined();
    });

    it.each(INVALID_IDS)('rejects the id %p', (id) => {
      expect(check(uuidParamSchema, { id }).error).toBeDefined();
    });

    it('requires an id', () => {
      expect(check(uuidParamSchema, {}).error).toBeDefined();
    });
  });
});

describe('cart validators', () => {
  describe('addCartItemSchema', () => {
    it('accepts a valid item', () => {
      const { error, value } = check(addCartItemSchema, { productId: VALID_UUID, quantity: 2 });

      expect(error).toBeUndefined();
      expect(value).toEqual({ productId: VALID_UUID, quantity: 2 });
    });

    it.each([1, 99])('accepts the boundary quantity %i', (quantity) => {
      expect(check(addCartItemSchema, { productId: VALID_UUID, quantity }).error).toBeUndefined();
    });

    it.each([0, -1, 100, 1.5])('rejects the quantity %p', (quantity) => {
      expect(check(addCartItemSchema, { productId: VALID_UUID, quantity }).error).toBeDefined();
    });

    it.each(INVALID_IDS)('rejects the product id %p', (productId) => {
      expect(check(addCartItemSchema, { productId, quantity: 1 }).error).toBeDefined();
    });

    it('requires both productId and quantity', () => {
      const { error } = check(addCartItemSchema, {});

      expect(error.details).toHaveLength(2);
    });

    it('rejects a client-supplied price', () => {
      expect(check(addCartItemSchema, { productId: VALID_UUID, quantity: 1, price: 0.01 }).error).toBeDefined();
    });
  });

  describe('updateCartItemSchema', () => {
    it.each([1, 99])('accepts the boundary quantity %i', (quantity) => {
      const { error, value } = check(updateCartItemSchema, { quantity });

      expect(error).toBeUndefined();
      expect(value).toEqual({ quantity });
    });

    it.each([0, -5, 100, 2.5])('rejects the quantity %p', (quantity) => {
      expect(check(updateCartItemSchema, { quantity }).error).toBeDefined();
    });

    it('requires a quantity', () => {
      expect(check(updateCartItemSchema, {}).error).toBeDefined();
    });
  });

  describe('cartItemParamSchema', () => {
    it('accepts a UUID item id', () => {
      expect(check(cartItemParamSchema, { itemId: VALID_UUID }).error).toBeUndefined();
    });

    it.each(INVALID_IDS)('rejects the item id %p', (itemId) => {
      expect(check(cartItemParamSchema, { itemId }).error).toBeDefined();
    });

    it('requires an item id', () => {
      expect(check(cartItemParamSchema, {}).error).toBeDefined();
    });
  });
});

describe('order validators', () => {
  describe('createOrderSchema', () => {
    it('accepts a valid address and trims it', () => {
      const { error, value } = check(createOrderSchema, { shippingAddress: '  Kraszewskiego 19, Bydgoszcz  ' });

      expect(error).toBeUndefined();
      expect(value.shippingAddress).toBe('Kraszewskiego 19, Bydgoszcz');
    });

    it('accepts boundary lengths of 10 and 500 characters', () => {
      expect(check(createOrderSchema, { shippingAddress: 'a'.repeat(10) }).error).toBeUndefined();
      expect(check(createOrderSchema, { shippingAddress: 'a'.repeat(500) }).error).toBeUndefined();
    });

    it('counts the length after trimming', () => {
      expect(check(createOrderSchema, { shippingAddress: `   ${'a'.repeat(9)}   ` }).error).toBeDefined();
    });

    it.each([
      ['an address shorter than 10 characters', 'a'.repeat(9)],
      ['an address longer than 500 characters', 'a'.repeat(501)],
      ['an empty address', ''],
    ])('rejects %s', (_label, shippingAddress) => {
      expect(check(createOrderSchema, { shippingAddress }).error).toBeDefined();
    });

    it('requires a shipping address', () => {
      expect(check(createOrderSchema, {}).error).toBeDefined();
    });

    it('rejects client-supplied totals or user ids', () => {
      expect(
        check(createOrderSchema, { shippingAddress: 'a'.repeat(20), total: 1, userId: VALID_UUID }).error
      ).toBeDefined();
    });
  });

  describe('orderIdParamSchema', () => {
    it('accepts a UUID', () => {
      expect(check(orderIdParamSchema, { id: VALID_UUID }).error).toBeUndefined();
    });

    it.each(INVALID_IDS)('rejects the order id %p', (id) => {
      expect(check(orderIdParamSchema, { id }).error).toBeDefined();
    });

    it('requires an id', () => {
      expect(check(orderIdParamSchema, {}).error).toBeDefined();
    });
  });
});
