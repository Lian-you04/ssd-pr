const Joi = require('joi');
const { validate } = require('../../src/middleware/validate');

function createMockRes() {
  const res = {};
  res.status = jest.fn().mockReturnValue(res);
  res.json = jest.fn().mockReturnValue(res);
  return res;
}

describe('Validation Middleware (validate.js)', () => {
  const sampleSchema = Joi.object({
    name: Joi.string().trim().required(),
  });

  it('validates req.body and strips unknown fields', () => {
    const req = {
      body: { name: '  Laptop  ', role: 'admin', extra: true },
    };
    const res = createMockRes();
    const next = jest.fn();

    validate(sampleSchema, 'body')(req, res, next);

    expect(next).toHaveBeenCalledTimes(1);
    expect(req.body).toEqual({ name: 'Laptop' });
    expect(req.body.role).toBeUndefined();
  });

  it('validates req.params and req.query targets', () => {
    const paramsReq = { params: { name: 'abc' } };
    const queryReq = { query: { name: 'search-term' } };
    const nextParams = jest.fn();
    const nextQuery = jest.fn();

    validate(sampleSchema, 'params')(paramsReq, createMockRes(), nextParams);
    validate(sampleSchema, 'query')(queryReq, createMockRes(), nextQuery);

    expect(nextParams).toHaveBeenCalledTimes(1);
    expect(nextQuery).toHaveBeenCalledTimes(1);
    expect(paramsReq.params).toEqual({ name: 'abc' });
    expect(queryReq.query).toEqual({ name: 'search-term' });
  });

  it('returns 400 with details when validation fails', () => {
    const req = { body: {} };
    const res = createMockRes();
    const next = jest.fn();

    validate(sampleSchema, 'body')(req, res, next);

    expect(next).not.toHaveBeenCalled();
    expect(res.status).toHaveBeenCalledWith(400);
    expect(res.json).toHaveBeenCalledWith(
      expect.objectContaining({
        error: 'Validation failed.',
        details: expect.any(Array),
      })
    );
  });

  it('rejects unsupported validation targets such as prototype keys', () => {
    const req = { body: { name: 'ok' } };
    const res = createMockRes();
    const next = jest.fn();

    expect(() => validate(sampleSchema, '__proto__')(req, res, next)).toThrow(
      'Unsupported validation target.'
    );
    expect(() => validate(sampleSchema, 'constructor')(req, res, next)).toThrow(
      'Unsupported validation target.'
    );
    expect(next).not.toHaveBeenCalled();
  });
});
