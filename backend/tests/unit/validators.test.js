const { registerSchema, loginSchema } = require('../../src/validators/auth.validator');
const {
  createProductSchema,
  updateProductSchema,
  productIdSchema,
} = require('../../src/validators/product.validator');

const validPassword = 'Secure!Pass1';

function check(schema, value) {
  return schema.validate(value, { abortEarly: false });
}

describe('registerSchema', () => {
  const base = { name: 'Alice', email: 'alice@example.com', password: validPassword };

  it('accepts a valid registration and normalises name and email', () => {
    const { error, value } = check(registerSchema, { ...base, name: '  Al  ', email: '  ALICE@Example.COM ' });

    expect(error).toBeUndefined();
    expect(value.name).toBe('Al');
    expect(value.email).toBe('alice@example.com');
  });

  it.each([
    ['a one-letter name', { name: 'A' }],
    ['a name longer than 100 characters', { name: 'a'.repeat(101) }],
    ['a password shorter than 8 characters', { password: 'Aa1!aaa' }],
    ['a password longer than 128 characters', { password: `Aa1!${'a'.repeat(125)}` }],
    ['a password without lowercase letters', { password: 'ABCDEF1!' }],
    ['a password without uppercase letters', { password: 'abcdef1!' }],
    ['a password without digits', { password: 'Abcdefg!' }],
    ['a password without special characters', { password: 'Abcdefg1' }],
  ])('rejects %s', (_label, override) => {
    expect(check(registerSchema, { ...base, ...override }).error).toBeDefined();
  });

  it('accepts boundary lengths for name and password', () => {
    expect(check(registerSchema, { ...base, name: 'Al' }).error).toBeUndefined();
    expect(check(registerSchema, { ...base, name: 'a'.repeat(100) }).error).toBeUndefined();
    expect(check(registerSchema, { ...base, password: 'Aa1!aaaa' }).error).toBeUndefined();
    expect(check(registerSchema, { ...base, password: `Aa1!${'a'.repeat(124)}` }).error).toBeUndefined();
  });

  it('accepts a password whose only lowercase letter is the first character', () => {
    expect(check(registerSchema, { ...base, password: 'aBCD1!EF' }).error).toBeUndefined();
  });

  it('returns a clear message for weak passwords', () => {
    const { error } = check(registerSchema, { ...base, password: 'abcdefgh' });

    expect(error.details.map((d) => d.message)).toContain(
      'Password must include uppercase, lowercase, number, and special character.'
    );
  });
});

describe('loginSchema', () => {
  it('accepts valid credentials and normalises the email', () => {
    const { error, value } = check(loginSchema, { email: '  USER@Example.COM ', password: 'x' });

    expect(error).toBeUndefined();
    expect(value.email).toBe('user@example.com');
  });

  it('rejects a missing password and an invalid email', () => {
    const { error } = check(loginSchema, { email: 'not-an-email' });

    expect(error.details).toHaveLength(2);
  });
});

describe('createProductSchema', () => {
  const product = {
    name: 'Laptop',
    description: 'A fast laptop',
    price: 999.99,
    stock: 10,
    category: 'Electronics',
    imageUrl: 'https://cdn.secureshop.local/laptop.png',
  };

  it('accepts a valid product and trims text fields', () => {
    const { error, value } = check(createProductSchema, {
      ...product,
      name: '  Laptop  ',
      description: '  A fast laptop  ',
      category: '  Electronics  ',
    });

    expect(error).toBeUndefined();
    expect(value.name).toBe('Laptop');
    expect(value.description).toBe('A fast laptop');
    expect(value.category).toBe('Electronics');
  });

  it('rounds prices to two decimals', () => {
    expect(check(createProductSchema, { ...product, price: 10.555 }).value.price).toBe(10.56);
  });

  it('accepts boundary values', () => {
    expect(
      check(createProductSchema, {
        ...product,
        name: 'TV',
        description: 'd'.repeat(2000),
        price: 999999.99,
        stock: 0,
        category: 'c'.repeat(100),
        imageUrl: `https://a.io/${'p'.repeat(486)}`,
      }).error
    ).toBeUndefined();
    expect(check(createProductSchema, { ...product, stock: 999999, name: 'n'.repeat(200) }).error).toBeUndefined();
  });

  it.each([
    ['a one-letter name', { name: 'A' }],
    ['a name longer than 200 characters', { name: 'n'.repeat(201) }],
    ['a description longer than 2000 characters', { description: 'd'.repeat(2001) }],
    ['a zero price', { price: 0 }],
    ['a negative price', { price: -5 }],
    ['a price above the maximum', { price: 1000000 }],
    ['a negative stock', { stock: -1 }],
    ['a stock above the maximum', { stock: 1000000 }],
    ['a decimal stock', { stock: 1.5 }],
    ['a category longer than 100 characters', { category: 'c'.repeat(101) }],
    ['an image URL that is not a URI', { imageUrl: 'not a url' }],
    ['an image URL longer than 500 characters', { imageUrl: `https://a.io/${'p'.repeat(488)}` }],
  ])('rejects %s', (_label, override) => {
    expect(check(createProductSchema, { ...product, ...override }).error).toBeDefined();
  });

  it.each(['name', 'description', 'price', 'stock', 'category'])('requires %s', (field) => {
    const copy = { ...product };
    delete copy[field];

    expect(check(createProductSchema, copy).error).toBeDefined();
  });

  it('allows the image URL to be omitted', () => {
    const copy = { ...product };
    delete copy.imageUrl;

    expect(check(createProductSchema, copy).error).toBeUndefined();
  });
});

describe('updateProductSchema', () => {
  it('rejects an empty update', () => {
    expect(check(updateProductSchema, {}).error).toBeDefined();
  });

  it('accepts a partial update and trims text fields', () => {
    const { error, value } = check(updateProductSchema, {
      name: '  Phone  ',
      description: '  New  ',
      category: '  Mobile  ',
    });

    expect(error).toBeUndefined();
    expect(value).toEqual({ name: 'Phone', description: 'New', category: 'Mobile' });
  });

  it('rounds prices to two decimals', () => {
    expect(check(updateProductSchema, { price: 5.555 }).value.price).toBe(5.56);
  });

  it('accepts boundary values', () => {
    expect(
      check(updateProductSchema, {
        name: 'TV',
        description: 'd'.repeat(2000),
        price: 999999.99,
        stock: 0,
        category: 'c'.repeat(100),
        imageUrl: `https://a.io/${'p'.repeat(486)}`,
      }).error
    ).toBeUndefined();
    expect(check(updateProductSchema, { stock: 999999, name: 'n'.repeat(200) }).error).toBeUndefined();
  });

  it.each([
    ['a one-letter name', { name: 'A' }],
    ['a name longer than 200 characters', { name: 'n'.repeat(201) }],
    ['a description longer than 2000 characters', { description: 'd'.repeat(2001) }],
    ['a zero price', { price: 0 }],
    ['a price above the maximum', { price: 1000000 }],
    ['a negative stock', { stock: -1 }],
    ['a stock above the maximum', { stock: 1000000 }],
    ['a decimal stock', { stock: 2.5 }],
    ['a category longer than 100 characters', { category: 'c'.repeat(101) }],
    ['an image URL that is not a URI', { imageUrl: 'nope' }],
    ['an image URL longer than 500 characters', { imageUrl: `https://a.io/${'p'.repeat(488)}` }],
    ['an unknown field', { isAdmin: true }],
  ])('rejects %s', (_label, value) => {
    expect(check(updateProductSchema, value).error).toBeDefined();
  });
});

describe('productIdSchema', () => {
  it('accepts a UUID', () => {
    expect(check(productIdSchema, { id: '3f2504e0-4f89-41d3-9a0c-0305e82c3301' }).error).toBeUndefined();
  });

  it.each(['1', '1 OR 1=1', "' OR '1'='1", ''])('rejects %p', (id) => {
    expect(check(productIdSchema, { id }).error).toBeDefined();
  });

  it('requires an id', () => {
    expect(check(productIdSchema, {}).error).toBeDefined();
  });
});
