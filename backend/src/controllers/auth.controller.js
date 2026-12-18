const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const prisma = require('../config/database');
const { logSecurityEvent } = require('../utils/logger');

const MAX_FAILED_ATTEMPTS = 5;
const LOCK_DURATION_MS = 15 * 60 * 1000;

function getSaltRounds() {
  const rounds = Number.parseInt(process.env.BCRYPT_SALT_ROUNDS || '12', 10);
  return Number.isNaN(rounds) ? 12 : rounds;
}

function generateTokens(user) {
  const payload = {
    id: user.id,
    email: user.email,
    role: user.role,
  };

  const accessToken = jwt.sign(payload, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRY || '15m',
  });

  const refreshToken = jwt.sign(payload, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_REFRESH_EXPIRY || '7d',
  });

  return { accessToken, refreshToken };
}

function getCookieOptions(maxAgeMs) {
  return {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'strict',
    ...(maxAgeMs ? { maxAge: maxAgeMs } : {}),
  };
}

function setAuthCookies(res, accessToken, refreshToken) {
  res.cookie('accessToken', accessToken, getCookieOptions(15 * 60 * 1000));
  res.cookie('refreshToken', refreshToken, getCookieOptions(7 * 24 * 60 * 60 * 1000));
}

async function register(req, res, next) {
  try {
    const { name, email, password } = req.body;
    const normalizedEmail = email.trim().toLowerCase();

    const existing = await prisma.user.findUnique({
      where: { email: normalizedEmail },
      select: { id: true },
    });

    if (existing) {
      return res.status(409).json({ error: 'Email is already registered.' });
    }

    const passwordHash = await bcrypt.hash(password, getSaltRounds());

    const user = await prisma.user.create({
      data: {
        name: name.trim(),
        email: normalizedEmail,
        passwordHash,
        role: 'customer',
        cart: {
          create: {},
        },
      },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        createdAt: true,
      },
    });

    await prisma.auditLog.create({
      data: {
        userId: user.id,
        event: 'USER_REGISTERED',
        details: `Registered user ${user.email}`,
        ipAddress: req.ip,
      },
    });

    logSecurityEvent('USER_REGISTERED', {
      userId: user.id,
      email: user.email,
      ip: req.ip,
    });

    return res.status(201).json({ user });
  } catch (err) {
    return next(err);
  }
}

async function login(req, res, next) {
  try {
    const { email, password } = req.body;
    const normalizedEmail = email.trim().toLowerCase();

    const user = await prisma.user.findUnique({
      where: { email: normalizedEmail },
    });

    if (!user) {
      logSecurityEvent('AUTH_FAILURE', {
        email: normalizedEmail,
        reason: 'USER_NOT_FOUND',
        ip: req.ip,
      });
      return res.status(401).json({ error: 'Invalid email or password.' });
    }

    const now = new Date();
    if (user.lockedUntil && user.lockedUntil > now) {
      await prisma.auditLog.create({
        data: {
          userId: user.id,
          event: 'ACCOUNT_LOCKED_ATTEMPT',
          details: 'Login attempted while account is locked',
          ipAddress: req.ip,
        },
      });

      logSecurityEvent('ACCOUNT_LOCKED_ATTEMPT', {
        userId: user.id,
        ip: req.ip,
      });

      return res.status(423).json({
        error: 'Account temporarily locked due to too many failed login attempts.',
      });
    }

    const isMatch = await bcrypt.compare(password, user.passwordHash);
    if (!isMatch) {
      const nextAttempts = user.failedAttempts + 1;
      const shouldLock = nextAttempts >= MAX_FAILED_ATTEMPTS;
      const lockedUntil = shouldLock ? new Date(Date.now() + LOCK_DURATION_MS) : null;

      await prisma.user.update({
        where: { id: user.id },
        data: {
          failedAttempts: nextAttempts,
          lockedUntil,
        },
      });

      await prisma.auditLog.create({
        data: {
          userId: user.id,
          event: 'AUTH_FAILURE',
          details: shouldLock
            ? `Failed login #${nextAttempts}; account locked for 15 minutes`
            : `Failed login attempt #${nextAttempts}`,
          ipAddress: req.ip,
        },
      });

      logSecurityEvent('AUTH_FAILURE', {
        userId: user.id,
        failedAttempts: nextAttempts,
        locked: shouldLock,
        ip: req.ip,
      });

      if (shouldLock) {
        return res.status(423).json({
          error: 'Account locked for 15 minutes after 5 failed login attempts.',
        });
      }

      return res.status(401).json({ error: 'Invalid email or password.' });
    }

    await prisma.user.update({
      where: { id: user.id },
      data: {
        failedAttempts: 0,
        lockedUntil: null,
      },
    });

    const { accessToken, refreshToken } = generateTokens(user);
    setAuthCookies(res, accessToken, refreshToken);

    await prisma.auditLog.create({
      data: {
        userId: user.id,
        event: 'USER_LOGIN',
        details: 'User logged in successfully',
        ipAddress: req.ip,
      },
    });

    logSecurityEvent('USER_LOGIN', {
      userId: user.id,
      role: user.role,
      ip: req.ip,
    });

    return res.status(200).json({
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
      },
    });
  } catch (err) {
    return next(err);
  }
}

async function logout(req, res, next) {
  try {
    const clearOpts = getCookieOptions();
    res.clearCookie('accessToken', clearOpts);
    res.clearCookie('refreshToken', clearOpts);

    if (req.user?.id) {
      await prisma.auditLog.create({
        data: {
          userId: req.user.id,
          event: 'USER_LOGOUT',
          details: 'User logged out',
          ipAddress: req.ip,
        },
      });

      logSecurityEvent('USER_LOGOUT', {
        userId: req.user.id,
        ip: req.ip,
      });
    }

    return res.status(200).json({ message: 'Logged out successfully.' });
  } catch (err) {
    return next(err);
  }
}

async function refreshToken(req, res, next) {
  try {
    const token = req.cookies?.refreshToken;

    if (!token) {
      logSecurityEvent('AUTH_NO_REFRESH_TOKEN', { ip: req.ip, path: req.path });
      return res.status(401).json({ error: 'Refresh token required.' });
    }

    let decoded;
    try {
      decoded = jwt.verify(token, process.env.JWT_SECRET);
    } catch (err) {
      logSecurityEvent('AUTH_INVALID_REFRESH_TOKEN', {
        ip: req.ip,
        path: req.path,
        reason: err.message,
      });
      return res.status(401).json({ error: 'Invalid or expired refresh token.' });
    }

    const user = await prisma.user.findUnique({
      where: { id: decoded.id },
      select: {
        id: true,
        email: true,
        role: true,
      },
    });

    if (!user) {
      return res.status(401).json({ error: 'User not found.' });
    }

    const newAccessToken = jwt.sign(
      { id: user.id, email: user.email, role: user.role },
      process.env.JWT_SECRET,
      { expiresIn: process.env.JWT_EXPIRY || '15m' }
    );

    res.cookie('accessToken', newAccessToken, getCookieOptions(15 * 60 * 1000));

    return res.status(200).json({ message: 'Token refreshed.' });
  } catch (err) {
    return next(err);
  }
}

async function getProfile(req, res, next) {
  try {
    const user = await prisma.user.findUnique({
      where: { id: req.user.id },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        createdAt: true,
      },
    });

    if (!user) {
      return res.status(404).json({ error: 'User not found.' });
    }

    return res.status(200).json({ user });
  } catch (err) {
    return next(err);
  }
}

async function updateProfile(req, res, next) {
  try {
    const { name } = req.body;

    const user = await prisma.user.update({
      where: { id: req.user.id },
      data: { name },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        createdAt: true,
      },
    });

    await prisma.auditLog.create({
      data: {
        userId: req.user.id,
        event: 'PROFILE_UPDATED',
        details: `Updated profile for ${user.email}`,
        ipAddress: req.ip,
      },
    });

    logSecurityEvent('PROFILE_UPDATED', {
      userId: req.user.id,
      ip: req.ip,
    });

    return res.status(200).json({ user });
  } catch (err) {
    return next(err);
  }
}

async function updatePassword(req, res, next) {
  try {
    const { currentPassword, newPassword } = req.body;

    const user = await prisma.user.findUnique({
      where: { id: req.user.id },
      select: { id: true, passwordHash: true },
    });

    if (!user) {
      return res.status(404).json({ error: 'User not found.' });
    }

    const isMatch = await bcrypt.compare(currentPassword, user.passwordHash);
    if (!isMatch) {
      await prisma.auditLog.create({
        data: {
          userId: req.user.id,
          event: 'PASSWORD_CHANGE_FAILED',
          details: 'Incorrect current password provided',
          ipAddress: req.ip,
        },
      });

      return res.status(401).json({ error: 'Current password is incorrect.' });
    }

    const rounds = Number.parseInt(process.env.BCRYPT_SALT_ROUNDS || '12', 10);
    const passwordHash = await bcrypt.hash(newPassword, Number.isNaN(rounds) ? 12 : rounds);

    await prisma.user.update({
      where: { id: req.user.id },
      data: { passwordHash },
    });

    await prisma.auditLog.create({
      data: {
        userId: req.user.id,
        event: 'PASSWORD_CHANGED',
        details: 'User password updated successfully',
        ipAddress: req.ip,
      },
    });

    logSecurityEvent('PASSWORD_CHANGED', {
      userId: req.user.id,
      ip: req.ip,
    });

    return res.status(200).json({ message: 'Password updated successfully.' });
  } catch (err) {
    return next(err);
  }
}

async function deleteAccount(req, res, next) {
  try {
    const userId = req.user.id;

    await prisma.$transaction(async (tx) => {
      await tx.review.deleteMany({ where: { userId } });
      await tx.cart.deleteMany({ where: { userId } });
      await tx.order.deleteMany({ where: { userId } });
      await tx.user.delete({ where: { id: userId } });
      await tx.auditLog.create({
        data: {
          userId,
          event: 'ACCOUNT_DELETED',
          details: 'User deleted their own account',
          ipAddress: req.ip,
        },
      });
    });

    logSecurityEvent('ACCOUNT_DELETED', {
      userId,
      ip: req.ip,
    });

    res.clearCookie('accessToken', getCookieOptions(0));
    res.clearCookie('refreshToken', getCookieOptions(0));

    return res.status(200).json({ message: 'Account deleted successfully.' });
  } catch (err) {
    return next(err);
  }
}

module.exports = {
  register,
  login,
  logout,
  refreshToken,
  getProfile,
  updateProfile,
  updatePassword,
  deleteAccount,
};