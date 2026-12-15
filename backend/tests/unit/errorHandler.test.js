jest.mock('../../src/utils/logger', () => ({
  logger: { error: jest.fn(), info: jest.fn(), warn: jest.fn() },
  securityLogger: { info: jest.fn(), warn: jest.fn() },
  logSecurityEvent: jest.fn(),
}));

const { logger, logSecurityEvent } = require('../../src/utils/logger');
const errorHandler = require('../../src/middleware/errorHandler');

function createMockRes() {
  const res = {};
  res.status = jest.fn().mockReturnValue(res);
  res.json = jest.fn().mockReturnValue(res);
  return res;
}

function createReq(overrides = {}) {
  return { path: '/api/orders', method: 'GET', ip: '127.0.0.1', ...overrides };
}

function makeError(message, statusCode) {
  const err = new Error(message);
  if (statusCode !== undefined) err.statusCode = statusCode;
  return err;
}

describe('errorHandler middleware', () => {
  const originalEnv = process.env.NODE_ENV;

  afterEach(() => {
    process.env.NODE_ENV = originalEnv;
    jest.clearAllMocks();
  });

  it('returns a generic 500 message and hides internal details outside development', () => {
    process.env.NODE_ENV = 'production';
    const res = createMockRes();
    const err = makeError('db password=secret leaked');

    errorHandler(err, createReq(), res, jest.fn());

    expect(res.status).toHaveBeenCalledWith(500);
    expect(res.json).toHaveBeenCalledWith({ error: { message: 'An internal server error occurred.' } });
    expect(JSON.stringify(res.json.mock.calls[0][0])).not.toContain('secret');
  });

  it('logs the error internally without a stack trace outside development', () => {
    process.env.NODE_ENV = 'production';
    const err = makeError('boom');

    errorHandler(err, createReq(), createMockRes(), jest.fn());

    expect(logger.error).toHaveBeenCalledWith({
      message: 'boom',
      stack: undefined,
      path: '/api/orders',
      method: 'GET',
      ip: '127.0.0.1',
    });
  });

  it('includes the stack in logs and a detail field in development only', () => {
    process.env.NODE_ENV = 'development';
    const res = createMockRes();
    const err = makeError('dev failure');

    errorHandler(err, createReq(), res, jest.fn());

    expect(logger.error.mock.calls[0][0].stack).toBe(err.stack);
    expect(res.json).toHaveBeenCalledWith({
      error: { message: 'An internal server error occurred.', detail: 'dev failure' },
    });
  });

  it('passes through the message of non-500 client errors', () => {
    process.env.NODE_ENV = 'production';
    const res = createMockRes();

    errorHandler(makeError('Product not found.', 404), createReq(), res, jest.fn());

    expect(res.status).toHaveBeenCalledWith(404);
    expect(res.json).toHaveBeenCalledWith({ error: { message: 'Product not found.' } });
  });

  it('falls back to a default message when a client error has no message', () => {
    process.env.NODE_ENV = 'production';
    const res = createMockRes();

    errorHandler(makeError('', 400), createReq(), res, jest.fn());

    expect(res.json).toHaveBeenCalledWith({ error: { message: 'An error occurred.' } });
  });

  it('logs a security event for 401 errors from anonymous users', () => {
    errorHandler(makeError('Unauthorized', 401), createReq(), createMockRes(), jest.fn());

    expect(logSecurityEvent).toHaveBeenCalledTimes(1);
    expect(logSecurityEvent).toHaveBeenCalledWith('ERROR_SECURITY', {
      statusCode: 401,
      path: '/api/orders',
      ip: '127.0.0.1',
      userId: 'anonymous',
    });
  });

  it('logs a security event with the user id for 403 errors', () => {
    const req = createReq({ user: { id: 'user-42' } });

    errorHandler(makeError('Forbidden', 403), req, createMockRes(), jest.fn());

    expect(logSecurityEvent).toHaveBeenCalledWith('ERROR_SECURITY', {
      statusCode: 403,
      path: '/api/orders',
      ip: '127.0.0.1',
      userId: 'user-42',
    });
  });

  it.each([400, 404, 500])('does not log a security event for status %i', (statusCode) => {
    errorHandler(makeError('x', statusCode), createReq(), createMockRes(), jest.fn());

    expect(logSecurityEvent).not.toHaveBeenCalled();
  });
});
