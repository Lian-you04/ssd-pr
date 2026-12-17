process.env.JWT_SECRET = process.env.JWT_SECRET || 'security-test-jwt-secret-key';

const jwt = require('jsonwebtoken');
const request = require('supertest');
const app = require('../../src/app');

function makeToken(payload, options = { expiresIn: '15m' }) {
  return jwt.sign(payload, process.env.JWT_SECRET, options);
}

describe('Security — Authorization, Validation & Middleware Tests', () => {
  describe('Vertical Privilege Escalation', () => {
    it('should deny customer access to admin endpoints with 403', async () => {
      const customerToken = makeToken({
        id: '11111111-1111-4111-8111-111111111111',
        email: 'customer@secureshop.local',
        role: 'customer',
      });

      const adminUsersRes = await request(app)
        .get('/api/admin/users')
        .set('Cookie', [`accessToken=${customerToken}`]);
      expect(adminUsersRes.statusCode).toBe(403);
      expect(adminUsersRes.body).toHaveProperty(
        'error',
        'Access denied. Insufficient permissions.'
      );

      const createProductRes = await request(app)
        .post('/api/products')
        .set('Cookie', [`accessToken=${customerToken}`])
        .send({
          name: 'Blocked Product',
          description: 'Customer should not create this',
          price: 19.99,
          stock: 5,
          category: 'Hardware',
        });
      expect(createProductRes.statusCode).toBe(403);
    });

    it('should deny unauthenticated access to protected routes with 401', async () => {
      const cartRes = await request(app).get('/api/cart');
      expect(cartRes.statusCode).toBe(401);

      const ordersRes = await request(app).get('/api/orders');
      expect(ordersRes.statusCode).toBe(401);

      const adminRes = await request(app).get('/api/admin/dashboard');
      expect(adminRes.statusCode).toBe(401);

      const profileRes = await request(app).get('/api/auth/me');
      expect(profileRes.statusCode).toBe(401);
    });
  });

  describe('Session & Token Validation', () => {
    it('should reject expired JWT tokens with 401', async () => {
      const expiredToken = makeToken(
        {
          id: '11111111-1111-4111-8111-111111111111',
          email: 'customer@secureshop.local',
          role: 'customer',
        },
        { expiresIn: '-10s' }
      );

      const res = await request(app)
        .get('/api/cart')
        .set('Cookie', [`accessToken=${expiredToken}`]);

      expect(res.statusCode).toBe(401);
      expect(res.body).toHaveProperty('error', 'Invalid or expired token.');
    });

    it('should reject JWT tokens signed with wrong secret with 401', async () => {
      const forgedToken = jwt.sign(
        { id: 'attacker', email: 'attacker@evil.local', role: 'admin' },
        'wrong-secret-key',
        { expiresIn: '15m' }
      );

      const res = await request(app)
        .get('/api/admin/users')
        .set('Cookie', [`accessToken=${forgedToken}`]);

      expect(res.statusCode).toBe(401);
      expect(res.body).toHaveProperty('error', 'Invalid or expired token.');
    });
  });

  describe('Input Validation & Payload Limits', () => {
    it('should reject SQL injection style ID parameter on product lookup with 400', async () => {
      const res = await request(app).get('/api/products/1%20OR%201=1');

      expect(res.statusCode).toBe(400);
      expect(res.body).toHaveProperty('error', 'Validation failed.');
    });

    it('should reject weak passwords and invalid emails on registration with 400', async () => {
      const res = await request(app)
        .post('/api/auth/register')
        .send({
          name: 'A',
          email: 'invalid-email',
          password: '123',
        });

      expect(res.statusCode).toBe(400);
      expect(res.body).toHaveProperty('error', 'Validation failed.');
      expect(Array.isArray(res.body.details)).toBe(true);
    });

    it('should reject negative prices on admin product creation with 400', async () => {
      const adminToken = makeToken({
        id: '22222222-2222-4222-8222-222222222222',
        email: 'admin@secureshop.local',
        role: 'admin',
      });

      const res = await request(app)
        .post('/api/products')
        .set('Cookie', [`accessToken=${adminToken}`])
        .send({
          name: 'Invalid Price Product',
          description: 'Negative price must fail',
          price: -10,
          stock: 5,
          category: 'Hardware',
        });

      expect(res.statusCode).toBe(400);
      expect(res.body).toHaveProperty('error', 'Validation failed.');
    });

    it('should reject oversized request bodies larger than 10kb', async () => {
      const largePayload = 'A'.repeat(15000);
      const res = await request(app)
        .post('/api/auth/login')
        .send({ email: 'user@secureshop.local', password: largePayload });

      expect(res.statusCode).toBe(413);
    });
  });

  describe('Security Headers (Helmet)', () => {
    it('should include standard security headers on API responses', async () => {
      const res = await request(app).get('/api/health');

      expect(res.statusCode).toBe(200);
      expect(res.headers['x-content-type-options']).toBe('nosniff');
      expect(res.headers['x-frame-options']).toBe('SAMEORIGIN');
    });
  });

  describe('Rate Limiting', () => {
    it('should enforce 429 Too Many Requests when API rate limit is exceeded', async () => {
      let isolatedApp;
      const previousMax = process.env.RATE_LIMIT_MAX;
      process.env.RATE_LIMIT_MAX = '3';

      jest.isolateModules(() => {
        isolatedApp = require('../../src/app');
      });

      await request(isolatedApp).get('/api/health');
      await request(isolatedApp).get('/api/health');
      await request(isolatedApp).get('/api/health');
      const blockedRes = await request(isolatedApp).get('/api/health');

      if (previousMax === undefined) {
        delete process.env.RATE_LIMIT_MAX;
      } else {
        process.env.RATE_LIMIT_MAX = previousMax;
      }

      expect(blockedRes.statusCode).toBe(429);
      expect(blockedRes.body).toHaveProperty(
        'error',
        'Too many requests, please try again later.'
      );
    });
  });

  describe('Horizontal Privilege Escalation (IDOR)', () => {
    function loadIsolatedApp(mockPrisma) {
      let isolatedApp;
      jest.isolateModules(() => {
        jest.doMock('../../src/config/database', () => mockPrisma);
        isolatedApp = require('../../src/app');
      });
      return isolatedApp;
    }

    it('should prevent user A from viewing user B order via GET /api/orders/:id', async () => {
      const userAToken = makeToken({
        id: '11111111-1111-4111-8111-111111111111',
        email: 'usera@secureshop.local',
        role: 'customer',
      });
      const orderId = '33333333-3333-4333-8333-333333333333';
      const mockPrisma = {
        order: {
          findUnique: jest.fn().mockResolvedValue({
            id: orderId,
            userId: '22222222-2222-4222-8222-222222222222',
            items: [],
          }),
        },
        auditLog: {
          create: jest.fn().mockResolvedValue({}),
        },
      };

      const isolatedApp = loadIsolatedApp(mockPrisma);
      const res = await request(isolatedApp)
        .get(`/api/orders/${orderId}`)
        .set('Cookie', [`accessToken=${userAToken}`]);

      expect([403, 404]).toContain(res.statusCode);
      expect(mockPrisma.auditLog.create).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({ event: 'IDOR_ATTEMPT' }),
        })
      );
    });

    it('should prevent user A from modifying user B cart via PUT /api/cart/items/:itemId', async () => {
      const userAToken = makeToken({
        id: '11111111-1111-4111-8111-111111111111',
        email: 'usera@secureshop.local',
        role: 'customer',
      });
      const itemId = '44444444-4444-4444-8444-444444444444';
      const mockPrisma = {
        cartItem: {
          findUnique: jest.fn().mockResolvedValue({
            id: itemId,
            cart: { userId: '22222222-2222-4222-8222-222222222222' },
            product: { isActive: true, stock: 10 },
          }),
          update: jest.fn(),
        },
        auditLog: {
          create: jest.fn().mockResolvedValue({}),
        },
      };

      const isolatedApp = loadIsolatedApp(mockPrisma);
      const res = await request(isolatedApp)
        .put(`/api/cart/items/${itemId}`)
        .set('Cookie', [`accessToken=${userAToken}`])
        .send({ quantity: 2 });

      expect([403, 404]).toContain(res.statusCode);
      expect(mockPrisma.cartItem.update).not.toHaveBeenCalled();
      expect(mockPrisma.auditLog.create).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({ event: 'IDOR_ATTEMPT' }),
        })
      );
    });
  });
});
