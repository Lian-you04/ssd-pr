require('dotenv').config();
const { PrismaClient } = require('@prisma/client');
const bcrypt = require('bcrypt');

const prisma = new PrismaClient();

async function hashPassword(plainPassword) {
  const rounds = Number.parseInt(process.env.BCRYPT_SALT_ROUNDS || '12', 10);
  return bcrypt.hash(plainPassword, Number.isNaN(rounds) ? 12 : rounds);
}

async function seedUsers() {
  const adminPasswordHash = await hashPassword('AdminPass123!');
  const customerPasswordHash = await hashPassword('CustomerPass123!');

  await prisma.user.upsert({
    where: { email: 'admin@secureshop.local' },
    update: {},
    create: {
      name: 'Store Admin',
      email: 'admin@secureshop.local',
      passwordHash: adminPasswordHash,
      role: 'admin',
    },
  });

  await prisma.user.upsert({
    where: { email: 'customer@secureshop.local' },
    update: {},
    create: {
      name: 'Demo Customer',
      email: 'customer@secureshop.local',
      passwordHash: customerPasswordHash,
      role: 'customer',
      cart: {
        create: {},
      },
    },
  });
}

async function seedProducts() {
  const existingCount = await prisma.product.count();
  if (existingCount > 0) {
    return;
  }

  await prisma.product.createMany({
    data: [
      {
        name: 'Mechanical Keychron Keyboard',
        description: 'Hot-swappable compact mechanical keyboard with tactile switches.',
        price: '89.99',
        stock: 25,
        category: 'Electronics',
        isActive: true,
      },
      {
        name: 'Wireless Ergonomic Mouse',
        description: 'Low-latency wireless mouse designed for extended desk sessions.',
        price: '54.50',
        stock: 40,
        category: 'Electronics',
        isActive: true,
      },
      {
        name: 'Insulated Stainless Steel Bottle',
        description: 'Double-wall vacuum bottle keeping drinks cold for 24 hours.',
        price: '24.00',
        stock: 60,
        category: 'Home',
        isActive: true,
      },
      {
        name: 'Heavyweight Cotton Hoodie',
        description: 'Brushed interior fleece hoodie with reinforced seams.',
        price: '49.00',
        stock: 30,
        category: 'Apparel',
        isActive: true,
      },
      {
        name: 'USB-C Multiport Hub',
        description: 'Aluminum hub with HDMI, gigabit Ethernet, and USB 3.2 ports.',
        price: '39.99',
        stock: 35,
        category: 'Electronics',
        isActive: true,
      },
      {
        name: 'Ceramic Pour-Over Dripper',
        description: 'Glazed ceramic coffee dripper for clean manual brewing.',
        price: '22.50',
        stock: 18,
        category: 'Kitchen',
        isActive: true,
      },
      {
        name: 'Canvas Everyday Backpack',
        description: 'Water-resistant commuter backpack with padded laptop sleeve.',
        price: '68.00',
        stock: 15,
        category: 'Accessories',
        isActive: true,
      },
    ],
  });
}

async function main() {
  await seedUsers();
  await seedProducts();
  console.log('Seed completed: users and sample products are ready.');
}

main()
  .catch((err) => {
    console.error('Seed failed:', err);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });