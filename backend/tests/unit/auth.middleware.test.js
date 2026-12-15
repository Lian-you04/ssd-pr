process.env.JWT_SECRET = process.env.JWT_SECRET || 'unit-test-jwt-secret-key';

jest.mock('../../src/utils/logger', () => ({
  logger: { error: jest.fn(), info: jest.fn(), warn: jest.fn() },
  securityLogger: { info: jest.fn(), warn: jest.fn() },
  logSecurityEvent: jest.fn(),
}));

const { logSecurityEvent } = require('../../src/utils/logger');
const { authenticate, authorize } = require('../../src/middleware/auth');

function createMockRes() {
  const res = {};
  res.status = jest.fn().mockReturnValue(res);
  res.json = jest.fn().mockReturnValue(res);
  return res;
}

describe('auth middleware security logging and edge cases', () => {
  afterEach(() => jest.clearAllMocks());

  it('treats a request without a cookies object as unauthenticated', () => {
    const req = { ip: '10.0.0.1', path: '/api/cart' };
    const res = createMockRes();
    const next = jest.fn();

    authenticate(req, res, next);

    expect(next).not.toHaveBeenCalled();
    expect(res.status).toHaveBeenCalledWith(401);
    expect(res.json).toHaveBeenCalledWith({ error: 'Authentication required.' });
  });

  it('logs AUTH_NO_TOKEN with ip and path when the cookie is missing', () => {
    authenticate({ cookies: {}, ip: '10.0.0.1', path: '/api/cart' }, createMockRes(), jest.fn());

    expect(logSecurityEvent).toHaveBeenCalledWith('AUTH_NO_TOKEN', { ip: '10.0.0.1', path: '/api/cart' });
  });

  it('logs AUTH_INVALID_TOKEN with a reason when the token is invalid', () => {
    authenticate(
      { cookies: { accessToken: 'not.a.jwt' }, ip: '10.0.0.2', path: '/api/orders' },
      createMockRes(),
      jest.fn()
    );

    expect(logSecurityEvent).toHaveBeenCalledWith('AUTH_INVALID_TOKEN', {
      ip: '10.0.0.2',
      path: '/api/orders',
      reason: expect.any(String),
    });
    expect(logSecurityEvent.mock.calls[0][2]).toBeUndefined();
    expect(logSecurityEvent.mock.calls[0][1].reason.length).toBeGreaterThan(0);
  });

  it('rejects authorize() with 401 when no user is attached to the request', () => {
    const res = createMockRes();
    const next = jest.fn();

    authorize('admin')({ path: '/api/admin/users', ip: '10.0.0.3' }, res, next);

    expect(next).not.toHaveBeenCalled();
    expect(res.status).toHaveBeenCalledWith(401);
    expect(res.json).toHaveBeenCalledWith({ error: 'Authentication required.' });
    expect(logSecurityEvent).not.toHaveBeenCalled();
  });

  it('logs ACCESS_DENIED with user, role, required roles, path and ip', () => {
    const req = { user: { id: 'u-7', role: 'customer' }, path: '/api/admin/users', ip: '10.0.0.4' };
    const res = createMockRes();

    authorize('admin')(req, res, jest.fn());

    expect(res.status).toHaveBeenCalledWith(403);
    expect(logSecurityEvent).toHaveBeenCalledWith('ACCESS_DENIED', {
      userId: 'u-7',
      role: 'customer',
      requiredRoles: ['admin'],
      path: '/api/admin/users',
      ip: '10.0.0.4',
    });
  });

  it('allows any of several permitted roles', () => {
    const next = jest.fn();

    authorize('admin', 'customer')({ user: { id: 'u-8', role: 'customer' } }, createMockRes(), next);

    expect(next).toHaveBeenCalledTimes(1);
    expect(logSecurityEvent).not.toHaveBeenCalled();
  });
});
