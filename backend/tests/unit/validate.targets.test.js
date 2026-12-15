const Joi = require('joi');
const { validate } = require('../../src/middleware/validate');

function createMockRes() {
  const res = {};
  res.status = jest.fn().mockReturnValue(res);
  res.json = jest.fn().mockReturnValue(res);
  return res;
}

const schema = Joi.object({
  name: Joi.string().min(3).required(),
  age: Joi.number().integer().min(18).required(),
});

describe('validate middleware targets and error details', () => {
  it('throws for an unsupported request property', () => {
    const middleware = validate(schema, 'headers');

    expect(() => middleware({ headers: {} }, createMockRes(), jest.fn())).toThrow('Unsupported validation target.');
  });

  it('validates and replaces req.params without touching body or query', () => {
    const req = { body: { keep: 'body' }, query: { keep: 'query' }, params: { name: 'Alice', age: '30', extra: 'x' } };
    const next = jest.fn();

    validate(schema, 'params')(req, createMockRes(), next);

    expect(next).toHaveBeenCalledTimes(1);
    expect(req.params).toEqual({ name: 'Alice', age: 30 });
    expect(req.body).toEqual({ keep: 'body' });
    expect(req.query).toEqual({ keep: 'query' });
  });

  it('validates and replaces req.query without touching body or params', () => {
    const req = { body: { keep: 'body' }, params: { keep: 'params' }, query: { name: 'Bobby', age: '21', drop: '1' } };
    const next = jest.fn();

    validate(schema, 'query')(req, createMockRes(), next);

    expect(next).toHaveBeenCalledTimes(1);
    expect(req.query).toEqual({ name: 'Bobby', age: 21 });
    expect(req.body).toEqual({ keep: 'body' });
    expect(req.params).toEqual({ keep: 'params' });
  });

  it('uses the body by default and strips unknown fields', () => {
    const req = { body: { name: 'Carol', age: 40, isAdmin: true } };
    const next = jest.fn();

    validate(schema)(req, createMockRes(), next);

    expect(next).toHaveBeenCalledTimes(1);
    expect(req.body).toEqual({ name: 'Carol', age: 40 });
  });

  it('reports every validation error message, not only the first one', () => {
    const res = createMockRes();
    const next = jest.fn();

    validate(schema)({ body: { name: 'A', age: 5 } }, res, next);

    expect(next).not.toHaveBeenCalled();
    expect(res.status).toHaveBeenCalledWith(400);
    const payload = res.json.mock.calls[0][0];
    expect(payload.error).toBe('Validation failed.');
    expect(payload.details).toHaveLength(2);
    payload.details.forEach((message) => expect(typeof message).toBe('string'));
    expect(payload.details.join(' ')).toContain('"name"');
    expect(payload.details.join(' ')).toContain('"age"');
  });
});
