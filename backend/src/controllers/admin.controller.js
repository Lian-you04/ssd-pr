const prisma = require('../config/database');
const { logSecurityEvent } = require('../utils/logger');

async function getAllUsers(req, res, next) {
  try {
    const users = await prisma.user.findMany({
      orderBy: { createdAt: 'desc' },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        failedAttempts: true,
        lockedUntil: true,
        createdAt: true,
        updatedAt: true,
      },
    });

    return res.status(200).json({ users });
  } catch (err) {
    return next(err);
  }
}

async function updateUserRole(req, res, next) {
  try {
    const { id } = req.params;
    const { role } = req.body;

    if (req.user.id === id && role !== 'admin') {
      return res.status(400).json({ error: 'Admins cannot demote their own account.' });
    }

    const existing = await prisma.user.findUnique({
      where: { id },
      select: { id: true, role: true },
    });

    if (!existing) {
      return res.status(404).json({ error: 'User not found.' });
    }

    const user = await prisma.user.update({
      where: { id },
      data: { role },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        updatedAt: true,
      },
    });

    await prisma.auditLog.create({
      data: {
        userId: req.user.id,
        event: 'ADMIN_ROLE_CHANGE',
        details: `Changed role of user ${user.id} (${user.email}) from ${existing.role} to ${role}`,
        ipAddress: req.ip,
      },
    });

    logSecurityEvent('ADMIN_ROLE_CHANGE', {
      adminId: req.user.id,
      targetUserId: user.id,
      newRole: role,
      ip: req.ip,
    });

    return res.status(200).json({ user });
  } catch (err) {
    return next(err);
  }
}

async function getAllOrders(req, res, next) {
  try {
    const orders = await prisma.order.findMany({
      orderBy: { createdAt: 'desc' },
      include: {
        user: {
          select: {
            id: true,
            name: true,
            email: true,
          },
        },
        items: {
          include: {
            product: {
              select: {
                id: true,
                name: true,
                category: true,
              },
            },
          },
        },
      },
    });

    return res.status(200).json({ orders });
  } catch (err) {
    return next(err);
  }
}

async function updateOrderStatus(req, res, next) {
  try {
    const { id } = req.params;
    const { status } = req.body;

    const existing = await prisma.order.findUnique({
      where: { id },
      select: { id: true, status: true },
    });

    if (!existing) {
      return res.status(404).json({ error: 'Order not found.' });
    }

    const order = await prisma.order.update({
      where: { id },
      data: { status },
      include: {
        user: {
          select: {
            id: true,
            email: true,
          },
        },
      },
    });

    await prisma.auditLog.create({
      data: {
        userId: req.user.id,
        event: 'ADMIN_ORDER_STATUS_CHANGE',
        details: `Order ${order.id} status changed from ${existing.status} to ${status}`,
        ipAddress: req.ip,
      },
    });

    logSecurityEvent('ADMIN_ORDER_STATUS_CHANGE', {
      adminId: req.user.id,
      orderId: order.id,
      newStatus: status,
      ip: req.ip,
    });

    return res.status(200).json({ order });
  } catch (err) {
    return next(err);
  }
}

async function getDashboardStats(req, res, next) {
  try {
    const [totalUsers, totalOrders, revenueAgg, lowStockProducts] = await Promise.all([
      prisma.user.count(),
      prisma.order.count(),
      prisma.order.aggregate({
        _sum: {
          totalAmount: true,
        },
        where: {
          status: {
            not: 'cancelled',
          },
        },
      }),
      prisma.product.count({
        where: {
          isActive: true,
          stock: {
            lte: 5,
          },
        },
      }),
    ]);

    const totalRevenue = Number(revenueAgg._sum.totalAmount || 0).toFixed(2);

    return res.status(200).json({
      stats: {
        totalUsers,
        totalOrders,
        totalRevenue,
        lowStockProducts,
      },
    });
  } catch (err) {
    return next(err);
  }
}

module.exports = {
  getAllUsers,
  updateUserRole,
  getAllOrders,
  updateOrderStatus,
  getDashboardStats,
};