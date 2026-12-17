const prisma = require('../config/database');
const { logSecurityEvent } = require('../utils/logger');

async function getAllProducts(req, res, next) {
  try {
    const page = Math.max(Number.parseInt(req.query.page || '1', 10) || 1, 1);
    const limit = Math.min(Math.max(Number.parseInt(req.query.limit || '10', 10) || 10, 1), 100);
    const skip = (page - 1) * limit;

    const where = {
      isActive: true,
    };

    if (typeof req.query.category === 'string' && req.query.category.trim()) {
      where.category = {
        equals: req.query.category.trim(),
        mode: 'insensitive',
      };
    }

    if (typeof req.query.search === 'string' && req.query.search.trim()) {
      const term = req.query.search.trim();
      where.OR = [
        { name: { contains: term, mode: 'insensitive' } },
        { description: { contains: term, mode: 'insensitive' } },
      ];
    }

    const [products, total] = await Promise.all([
      prisma.product.findMany({
        where,
        skip,
        take: limit,
        orderBy: { createdAt: 'desc' },
      }),
      prisma.product.count({ where }),
    ]);

    return res.status(200).json({
      products,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit) || 1,
      },
    });
  } catch (err) {
    return next(err);
  }
}

async function getProductById(req, res, next) {
  try {
    const { id } = req.params;

    const product = await prisma.product.findFirst({
      where: {
        id,
        isActive: true,
      },
      include: {
        reviews: {
          orderBy: { createdAt: 'desc' },
          include: {
            user: {
              select: {
                id: true,
                name: true,
              },
            },
          },
        },
      },
    });

    if (!product) {
      return res.status(404).json({ error: 'Product not found.' });
    }

    return res.status(200).json({ product });
  } catch (err) {
    return next(err);
  }
}

async function createProduct(req, res, next) {
  try {
    const { name, description, price, stock, category, imageUrl } = req.body;

    const product = await prisma.product.create({
      data: {
        name,
        description,
        price,
        stock,
        category,
        imageUrl: imageUrl || null,
        isActive: true,
      },
    });

    await prisma.auditLog.create({
      data: {
        userId: req.user.id,
        event: 'ADMIN_CREATE_PRODUCT',
        details: `Created product ${product.id} (${product.name})`,
        ipAddress: req.ip,
      },
    });

    logSecurityEvent('ADMIN_CREATE_PRODUCT', {
      userId: req.user.id,
      productId: product.id,
      ip: req.ip,
    });

    return res.status(201).json({ product });
  } catch (err) {
    return next(err);
  }
}

async function updateProduct(req, res, next) {
  try {
    const { id } = req.params;

    const existing = await prisma.product.findUnique({
      where: { id },
      select: { id: true },
    });

    if (!existing) {
      return res.status(404).json({ error: 'Product not found.' });
    }

    const data = {};
    for (const field of ['name', 'description', 'price', 'stock', 'category', 'imageUrl']) {
      if (Object.prototype.hasOwnProperty.call(req.body, field)) {
        data[field] = req.body[field];
      }
    }

    const product = await prisma.product.update({
      where: { id },
      data,
    });

    await prisma.auditLog.create({
      data: {
        userId: req.user.id,
        event: 'ADMIN_UPDATE_PRODUCT',
        details: `Updated product ${product.id} (${product.name})`,
        ipAddress: req.ip,
      },
    });

    logSecurityEvent('ADMIN_UPDATE_PRODUCT', {
      userId: req.user.id,
      productId: product.id,
      ip: req.ip,
    });

    return res.status(200).json({ product });
  } catch (err) {
    return next(err);
  }
}

async function deleteProduct(req, res, next) {
  try {
    const { id } = req.params;

    const existing = await prisma.product.findUnique({
      where: { id },
      select: { id: true, name: true },
    });

    if (!existing) {
      return res.status(404).json({ error: 'Product not found.' });
    }

    const product = await prisma.product.update({
      where: { id },
      data: { isActive: false },
    });

    await prisma.auditLog.create({
      data: {
        userId: req.user.id,
        event: 'ADMIN_DELETE_PRODUCT',
        details: `Soft-deleted product ${product.id} (${product.name})`,
        ipAddress: req.ip,
      },
    });

    logSecurityEvent('ADMIN_DELETE_PRODUCT', {
      userId: req.user.id,
      productId: product.id,
      ip: req.ip,
    });

    return res.status(200).json({ message: 'Product deactivated.', product });
  } catch (err) {
    return next(err);
  }
}

module.exports = {
  getAllProducts,
  getProductById,
  createProduct,
  updateProduct,
  deleteProduct,
};