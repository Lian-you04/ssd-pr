const prisma = require('../config/database');
const { logSecurityEvent } = require('../utils/logger');

async function createOrder(req, res, next) {
  try {
    const { shippingAddress } = req.body;

    const order = await prisma.$transaction(async (tx) => {
      const cart = await tx.cart.findUnique({
        where: { userId: req.user.id },
        include: {
          items: {
            include: {
              product: true,
            },
          },
        },
      });

      if (!cart || cart.items.length === 0) {
        const err = new Error('Cart is empty.');
        err.statusCode = 400;
        throw err;
      }

      let totalAmount = 0;
      const orderItemsData = [];

      for (const item of cart.items) {
        if (!item.product.isActive) {
          const err = new Error(`Product "${item.product.name}" is no longer available.`);
          err.statusCode = 400;
          throw err;
        }

        if (item.product.stock < item.quantity) {
          const err = new Error(`Insufficient stock for "${item.product.name}".`);
          err.statusCode = 400;
          throw err;
        }

        const unitPrice = Number(item.product.price);
        totalAmount += unitPrice * item.quantity;

        orderItemsData.push({
          productId: item.productId,
          quantity: item.quantity,
          unitPrice: item.product.price,
        });

        await tx.product.update({
          where: { id: item.productId },
          data: {
            stock: {
              decrement: item.quantity,
            },
          },
        });
      }

      const createdOrder = await tx.order.create({
        data: {
          userId: req.user.id,
          status: 'pending',
          totalAmount: totalAmount.toFixed(2),
          shippingAddress,
          items: {
            create: orderItemsData,
          },
        },
        include: {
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

      await tx.cartItem.deleteMany({
        where: { cartId: cart.id },
      });

      return createdOrder;
    });

    return res.status(201).json({ order });
  } catch (err) {
    return next(err);
  }
}

async function getUserOrders(req, res, next) {
  try {
    const orders = await prisma.order.findMany({
      where: { userId: req.user.id },
      orderBy: { createdAt: 'desc' },
      include: {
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

async function getOrderById(req, res, next) {
  try {
    const { id } = req.params;

    const order = await prisma.order.findUnique({
      where: { id },
      include: {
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

    if (!order) {
      return res.status(404).json({ error: 'Order not found.' });
    }

    if (order.userId !== req.user.id && req.user.role !== 'admin') {
      await prisma.auditLog.create({
        data: {
          userId: req.user.id,
          event: 'IDOR_ATTEMPT',
          details: `Unauthorized access attempt to order ${order.id} owned by ${order.userId}`,
          ipAddress: req.ip,
        },
      });

      logSecurityEvent('IDOR_ATTEMPT', {
        userId: req.user.id,
        ownerId: order.userId,
        orderId: order.id,
        ip: req.ip,
      });

      return res.status(404).json({ error: 'Order not found.' });
    }

    return res.status(200).json({ order });
  } catch (err) {
    return next(err);
  }
}

module.exports = {
  createOrder,
  getUserOrders,
  getOrderById,
};