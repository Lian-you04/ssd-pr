const prisma = require('../config/database');
const { logSecurityEvent } = require('../utils/logger');

async function getOrCreateCart(userId) {
  let cart = await prisma.cart.findUnique({
    where: { userId },
    include: {
      items: {
        orderBy: { createdAt: 'asc' },
        include: {
          product: {
            select: {
              id: true,
              name: true,
              price: true,
              stock: true,
              category: true,
              imageUrl: true,
              isActive: true,
            },
          },
        },
      },
    },
  });

  if (!cart) {
    cart = await prisma.cart.create({
      data: { userId },
      include: {
        items: {
          include: {
            product: {
              select: {
                id: true,
                name: true,
                price: true,
                stock: true,
                category: true,
                imageUrl: true,
                isActive: true,
              },
            },
          },
        },
      },
    });
  }

  return cart;
}

async function getCart(req, res, next) {
  try {
    const cart = await getOrCreateCart(req.user.id);
    return res.status(200).json({ cart });
  } catch (err) {
    return next(err);
  }
}

async function addItem(req, res, next) {
  try {
    const { productId, quantity } = req.body;

    const product = await prisma.product.findFirst({
      where: {
        id: productId,
        isActive: true,
      },
    });

    if (!product) {
      return res.status(404).json({ error: 'Product not found or unavailable.' });
    }

    const cart = await getOrCreateCart(req.user.id);
    const existingItem = await prisma.cartItem.findUnique({
      where: {
        cartId_productId: {
          cartId: cart.id,
          productId,
        },
      },
    });

    const targetQuantity = existingItem ? existingItem.quantity + quantity : quantity;
    if (product.stock < targetQuantity) {
      return res.status(400).json({ error: 'Insufficient product stock.' });
    }

    if (existingItem) {
      const updated = await prisma.cartItem.update({
        where: { id: existingItem.id },
        data: { quantity: targetQuantity },
        include: { product: true },
      });
      return res.status(200).json({ item: updated });
    }

    const created = await prisma.cartItem.create({
      data: {
        cartId: cart.id,
        productId,
        quantity,
      },
      include: { product: true },
    });

    return res.status(201).json({ item: created });
  } catch (err) {
    return next(err);
  }
}

async function updateItem(req, res, next) {
  try {
    const { itemId } = req.params;
    const { quantity } = req.body;

    const item = await prisma.cartItem.findUnique({
      where: { id: itemId },
      include: {
        cart: { select: { userId: true } },
        product: true,
      },
    });

    if (!item) {
      return res.status(404).json({ error: 'Cart item not found.' });
    }

    if (item.cart.userId !== req.user.id) {
      await prisma.auditLog.create({
        data: {
          userId: req.user.id,
          event: 'IDOR_ATTEMPT',
          details: `Attempted to update cart item ${itemId} owned by ${item.cart.userId}`,
          ipAddress: req.ip,
        },
      });

      logSecurityEvent('IDOR_ATTEMPT', {
        userId: req.user.id,
        ownerId: item.cart.userId,
        itemId,
        ip: req.ip,
      });

      return res.status(404).json({ error: 'Cart item not found.' });
    }

    if (!item.product.isActive || item.product.stock < quantity) {
      return res.status(400).json({ error: 'Insufficient product stock or item unavailable.' });
    }

    const updated = await prisma.cartItem.update({
      where: { id: itemId },
      data: { quantity },
      include: { product: true },
    });

    return res.status(200).json({ item: updated });
  } catch (err) {
    return next(err);
  }
}

async function removeItem(req, res, next) {
  try {
    const { itemId } = req.params;

    const item = await prisma.cartItem.findUnique({
      where: { id: itemId },
      include: {
        cart: { select: { userId: true } },
      },
    });

    if (!item) {
      return res.status(404).json({ error: 'Cart item not found.' });
    }

    if (item.cart.userId !== req.user.id) {
      await prisma.auditLog.create({
        data: {
          userId: req.user.id,
          event: 'IDOR_ATTEMPT',
          details: `Attempted to delete cart item ${itemId} owned by ${item.cart.userId}`,
          ipAddress: req.ip,
        },
      });

      logSecurityEvent('IDOR_ATTEMPT', {
        userId: req.user.id,
        ownerId: item.cart.userId,
        itemId,
        ip: req.ip,
      });

      return res.status(404).json({ error: 'Cart item not found.' });
    }

    await prisma.cartItem.delete({
      where: { id: itemId },
    });

    return res.status(200).json({ message: 'Item removed from cart.' });
  } catch (err) {
    return next(err);
  }
}

async function clearCart(req, res, next) {
  try {
    const cart = await prisma.cart.findUnique({
      where: { userId: req.user.id },
      select: { id: true },
    });

    if (cart) {
      await prisma.cartItem.deleteMany({
        where: { cartId: cart.id },
      });
    }

    return res.status(200).json({ message: 'Cart cleared.' });
  } catch (err) {
    return next(err);
  }
}

module.exports = {
  getOrCreateCart,
  getCart,
  addItem,
  updateItem,
  removeItem,
  clearCart,
};