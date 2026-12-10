process.env.JWT_SECRET = process.env.JWT_SECRET || 'unit-test-jwt-secret-key';

const jwt = require('jsonwebtoken');
const { authenticate, authorize } = require('../../src/middleware/auth');
const { registerSchema, loginSchema } = require('../../src/validators/auth.validator');

function createMockRes() {
  const res = {};
  res.status = jest.fn().mockReturnValue(res);
  res.json = jest.fn().mockReturnValue(res);
  return res;
}

describe('Auth Middleware & Validators', () => {
  describe('authenticate middleware', () => {
    it('rejects requests without an accessToken cookie with 401', () => {
      const req = { cookies: {}, ip: '127.0.0.1', path: '/api/orders' };
      const res = createMockRes();
      const next = jest.fn();

      authenticate(req, res, next);

      expect(next).not.toHaveBeenCalled();
      expect(res.status).toHaveBeenCalledWith(401);
      expect(res.json).toHaveBeenCalledWith({ error: 'Authentication required.' });
    });

    it('rejects invalid or tampered JWT tokens with 401', () => {
      const req = {
        cookies: { accessToken: 'invalid.jwt.token' },
        ip: '127.0.0.1',
        path: '/api/orders',
      };
      const res = createMockRes();
      const next = jest.fn();

      authenticate(req, res, next);

      expect(next).not.toHaveBeenCalled();
      expect(res.status).toHaveBeenCalledWith(401);
      expect(res.json).toHaveBeenCalledWith({ error: 'Invalid or expired token.' });
    });

    it('attaches decoded user and calls next for valid JWT cookie', () => {
      const token = jwt.sign(
        { id: 'user-1', email: 'customer@secureshop.local', role: 'customer' },
        process.env.JWT_SECRET,
        { expiresIn: '15m' }
      );
      const req = {
        cookies: { accessToken: token },
        ip: '127.0.0.1',
        path: '/api/orders',
      };
      const res = createMockRes();
      const next = jest.fn();

      authenticate(req, res, next);

      expect(next).toHaveBeenCalledTimes(1);
      expect(req.user).toEqual({
        id: 'user-1',
        email: 'customer@secureshop.local',
        role: 'customer',
      });
    });
  });

  describe('authorize middleware', () => {
    it('denies customer access when admin role is required with 403', () => {
      const req = {
        user: { id: 'user-1', role: 'customer' },
        path: '/api/admin/users',
        ip: '127.0.0.1',
      };
      const res = createMockRes();
      const next = jest.fn();

      authorize('admin')(req, res, next);

      expect(next).not.toHaveBeenCalled();
      expect(res.status).toHaveBeenCalledWith(403);
      expect(res.json).toHaveBeenCalledWith({
        error: 'Access denied. Insufficient permissions.',
      });
    });

    it('allows access when user role matches allowedRoles', () => {
      const req = {
        user: { id: 'admin-1', role: 'admin' },
        path: '/api/admin/users',
        ip: '127.0.0.1',
      };
      const res = createMockRes();
      const next = jest.fn();

      authorize('admin')(req, res, next);

      expect(next).toHaveBeenCalledTimes(1);
    });
  });

  describe('auth Joi schemas', () => {
    it('accepts strong registration data and normalizes email', () => {
      const { error, value } = registerSchema.validate({
        name: '  Yusuf  ',
        email: '  Yusuf@Example.com ',
        password: 'StrongPassword1!',
      });

      expect(error).toBeUndefined();
      expect(value.name).toBe('Yusuf');
      expect(value.email).toBe('yusuf@example.com');
    });

    it('rejects weak passwords in registerSchema', () => {
      const { error } = registerSchema.validate({
        name: 'Yusuf',
        email: 'yusuf@example.com',
        password: 'weak',
      });

      expect(error).toBeDefined();
    });

    it('requires email and password in loginSchema', () => {
      const { error } = loginSchema.validate({
        email: 'not-an-email',
        password: '',
      });

      expect(error).toBeDefined();
    });
  });
});

describe('Auth Controller (Pending Step 4 Implementation)', () => {
  it.todo('POST /api/auth/register should hash password with bcrypt and omit passwordHash');
  it.todo('POST /api/auth/register should reject duplicate email with 409');
  it.todo('POST /api/auth/login should set HttpOnly and SameSite=Strict cookies on success');
  it.todo('POST /api/auth/login should lock account after 5 failed attempts');
  it.todo('POST /api/auth/logout should clear auth cookies');
});
