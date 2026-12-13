let demoProducts = [
  {
    id: '11111111-1111-4111-8111-111111111101',
    name: 'Hardware Security Key USB-C',
    description: 'FIDO2 and WebAuthn compatible physical security key for strong two-factor authentication.',
    price: 49.99,
    stock: 25,
    category: 'Security Hardware',
    imageUrl: '',
    isActive: true,
  },
  {
    id: '11111111-1111-4111-8111-111111111102',
    name: 'Encrypted Portable SSD 1TB',
    description: 'Hardware AES-256 XTS encrypted external solid state drive with keypad PIN protection.',
    price: 139.5,
    stock: 12,
    category: 'Storage',
    imageUrl: '',
    isActive: true,
  },
  {
    id: '11111111-1111-4111-8111-111111111103',
    name: 'Privacy Screen Filter 14-Inch',
    description: 'Anti-spy laptop screen filter limiting viewing angles to 30 degrees in public spaces.',
    price: 34.0,
    stock: 40,
    category: 'Accessories',
    imageUrl: '',
    isActive: true,
  },
  {
    id: '11111111-1111-4111-8111-111111111104',
    name: 'RFID Blocking Card Wallet',
    description: 'Slim aluminum-lined wallet protecting contactless payment and ID cards against skimming.',
    price: 24.9,
    stock: 30,
    category: 'Accessories',
    imageUrl: '',
    isActive: true,
  },
  {
    id: '11111111-1111-4111-8111-111111111105',
    name: 'Secure Travel Router VPN',
    description: 'Compact Wi-Fi 6 travel router with built-in WireGuard and OpenVPN client support.',
    price: 89.0,
    stock: 8,
    category: 'Networking',
    imageUrl: '',
    isActive: true,
  },
  {
    id: '11111111-1111-4111-8111-111111111106',
    name: 'Webcam Privacy Cover Pack',
    description: 'Ultra-thin slide camera covers for laptops and tablets in a pack of three.',
    price: 9.99,
    stock: 60,
    category: 'Accessories',
    imageUrl: '',
    isActive: true,
  },
];

let demoUsers = [
  {
    id: '22222222-2222-4222-8222-222222222201',
    name: 'Admin User',
    email: 'admin@secureshop.local',
    role: 'admin',
    createdAt: '2026-11-20T10:00:00.000Z',
  },
  {
    id: '22222222-2222-4222-8222-222222222202',
    name: 'Sample Customer',
    email: 'customer@secureshop.local',
    role: 'customer',
    createdAt: '2026-11-21T12:30:00.000Z',
  },
];

let demoReviews = [
  {
    id: '77777777-7777-4777-8777-777777777701',
    productId: '11111111-1111-4111-8111-111111111101',
    userName: 'Alex M.',
    rating: 5,
    comment: 'Works immediately with my laptop and phone accounts. Solid build quality.',
    createdAt: '2026-11-28T11:15:00.000Z',
  },
  {
    id: '77777777-7777-4777-8777-777777777702',
    productId: '11111111-1111-4111-8111-111111111101',
    userName: 'Elena R.',
    rating: 4,
    comment: 'Compact USB-C design fits on my keyring without any issues.',
    createdAt: '2026-12-02T09:40:00.000Z',
  },
  {
    id: '77777777-7777-4777-8777-777777777703',
    productId: '11111111-1111-4111-8111-111111111102',
    userName: 'Lucas K.',
    rating: 5,
    comment: 'Fast transfer speeds and the hardware PIN keypad feels reliable.',
    createdAt: '2026-12-01T16:10:00.000Z',
  },
];

let demoCurrentUser = null;
let demoCartItems = [];
let demoOrders = [
  {
    id: '33333333-3333-4333-8333-333333333301',
    userId: '22222222-2222-4222-8222-222222222202',
    user: { email: 'customer@secureshop.local', name: 'Sample Customer' },
    status: 'delivered',
    totalAmount: 59.98,
    shippingAddress: 'Campus Residence Block B, Room 204',
    createdAt: '2026-12-01T14:20:00.000Z',
    items: [
      {
        id: '44444444-4444-4444-8444-444444444401',
        productId: '11111111-1111-4111-8111-111111111101',
        quantity: 1,
        unitPrice: 49.99,
        product: { name: 'Hardware Security Key USB-C' },
      },
      {
        id: '44444444-4444-4444-8444-444444444402',
        productId: '11111111-1111-4111-8111-111111111106',
        quantity: 1,
        unitPrice: 9.99,
        product: { name: 'Webcam Privacy Cover Pack' },
      },
    ],
  },
];

function makeUuid(prefixDigit = '5') {
  const rand = Math.floor(100000000000 + Math.random() * 899999999999);
  return `${prefixDigit}5555555-5555-4555-8555-${rand}`;
}

export const demoAuth = {
  getSession() {
    return demoCurrentUser;
  },
  login(email) {
    const cleanEmail = email.trim().toLowerCase();
    let existing = demoUsers.find((u) => u.email === cleanEmail);
    if (!existing) {
      const assignedRole = cleanEmail.startsWith('admin@') ? 'admin' : 'customer';
      existing = {
        id: makeUuid('2'),
        name: cleanEmail.split('@')[0],
        email: cleanEmail,
        role: assignedRole,
        createdAt: new Date().toISOString(),
      };
      demoUsers = [...demoUsers, existing];
    }
    demoCurrentUser = existing;
    return { user: existing, preview: true };
  },
  register(name, email) {
    const cleanEmail = email.trim().toLowerCase();
    const created = {
      id: makeUuid('2'),
      name: name.trim(),
      email: cleanEmail,
      role: 'customer',
      defaultAddress: '',
      createdAt: new Date().toISOString(),
    };
    demoUsers = [...demoUsers.filter((u) => u.email !== cleanEmail), created];
    demoCurrentUser = created;
    return { user: created, preview: true };
  },
  updateProfile(updates) {
    if (!demoCurrentUser) {
      throw new Error('Authentication required.');
    }
    const updatedUser = {
      ...demoCurrentUser,
      name: updates.name !== undefined ? updates.name.trim() : demoCurrentUser.name,
      defaultAddress:
        updates.defaultAddress !== undefined
          ? updates.defaultAddress.trim()
          : demoCurrentUser.defaultAddress || '',
    };
    demoCurrentUser = updatedUser;
    demoUsers = demoUsers.map((u) => (u.id === updatedUser.id ? updatedUser : u));
    return { user: updatedUser, preview: true };
  },
  deleteAccount() {
    if (demoCurrentUser) {
      const targetId = demoCurrentUser.id;
      demoUsers = demoUsers.filter((u) => u.id !== targetId);
    }
    demoCurrentUser = null;
    demoCartItems = [];
    return { preview: true };
  },
  logout() {
    demoCurrentUser = null;
    demoCartItems = [];
  },
};

export const demoShop = {
  getProducts(params = {}) {
    const search = (params.search || '').trim().toLowerCase();
    const category = (params.category || '').trim();
    const filtered = demoProducts.filter((p) => {
      if (!p.isActive) return false;
      const matchesSearch =
        !search ||
        p.name.toLowerCase().includes(search) ||
        p.description.toLowerCase().includes(search);
      const matchesCategory = !category || p.category === category;
      return matchesSearch && matchesCategory;
    });
    return { products: filtered, preview: true };
  },
  getProductById(id) {
    const found = demoProducts.find((p) => p.id === id && p.isActive);
    if (!found) {
      return { product: null, preview: true };
    }
    const productReviews = demoReviews.filter((r) => r.productId === id);
    return {
      product: { ...found, reviews: productReviews },
      preview: true,
    };
  },
  addReview(productId, rating, comment) {
    const authorName = demoCurrentUser?.name || demoCurrentUser?.email || 'Verified Customer';
    const created = {
      id: makeUuid('7'),
      productId,
      userName: authorName,
      rating: Math.max(1, Math.min(5, Number(rating) || 5)),
      comment: String(comment || '').trim(),
      createdAt: new Date().toISOString(),
    };
    demoReviews = [created, ...demoReviews];
    return { review: created, preview: true };
  },
  createProduct(data) {
    const created = {
      id: makeUuid('1'),
      name: data.name,
      description: data.description,
      price: Number(data.price),
      stock: Number(data.stock),
      category: data.category,
      imageUrl: data.imageUrl || '',
      isActive: true,
    };
    demoProducts = [created, ...demoProducts];
    return { product: created, preview: true };
  },
  updateProduct(id, data) {
    demoProducts = demoProducts.map((p) =>
      p.id === id
        ? {
            ...p,
            ...data,
            price: data.price !== undefined ? Number(data.price) : p.price,
            stock: data.stock !== undefined ? Number(data.stock) : p.stock,
          }
        : p
    );
    return { product: demoProducts.find((p) => p.id === id), preview: true };
  },
  deleteProduct(id) {
    demoProducts = demoProducts.map((p) => (p.id === id ? { ...p, isActive: false } : p));
    return { preview: true };
  },
  getCart() {
    return { items: demoCartItems, preview: true };
  },
  addCartItem(productId, quantity) {
    const product = demoProducts.find((p) => p.id === productId && p.isActive);
    if (!product) {
      throw new Error('Product not found.');
    }
    const existing = demoCartItems.find((item) => item.productId === productId);
    if (existing) {
      const nextQty = Math.min(product.stock, existing.quantity + Number(quantity));
      demoCartItems = demoCartItems.map((item) =>
        item.productId === productId ? { ...item, quantity: nextQty } : item
      );
    } else {
      demoCartItems = [
        ...demoCartItems,
        {
          id: makeUuid('6'),
          productId: product.id,
          quantity: Math.min(product.stock, Number(quantity)),
          product,
        },
      ];
    }
    return { items: demoCartItems, preview: true };
  },
  updateCartItem(itemId, quantity) {
    demoCartItems = demoCartItems.map((item) =>
      item.id === itemId ? { ...item, quantity: Number(quantity) } : item
    );
    return { items: demoCartItems, preview: true };
  },
  removeCartItem(itemId) {
    demoCartItems = demoCartItems.filter((item) => item.id !== itemId);
    return { items: demoCartItems, preview: true };
  },
  clearCart() {
    demoCartItems = [];
    return { items: [], preview: true };
  },
  placeOrder(shippingAddress) {
    const activeUser = demoCurrentUser || demoUsers[1];
    const totalAmount = demoCartItems.reduce(
      (sum, item) => sum + Number(item.product.price) * item.quantity,
      0
    );
    const createdOrder = {
      id: makeUuid('3'),
      userId: activeUser.id,
      user: { email: activeUser.email, name: activeUser.name },
      status: 'pending',
      totalAmount: Number(totalAmount.toFixed(2)),
      shippingAddress,
      createdAt: new Date().toISOString(),
      items: demoCartItems.map((item) => ({
        id: makeUuid('4'),
        productId: item.productId,
        quantity: item.quantity,
        unitPrice: Number(item.product.price),
        product: { name: item.product.name },
      })),
    };
    demoOrders = [createdOrder, ...demoOrders];
    demoCartItems = [];
    return { order: createdOrder, preview: true };
  },
  getMyOrders() {
    if (!demoCurrentUser) {
      return { orders: [], preview: true };
    }
    const ownOrders = demoOrders.filter(
      (o) => o.userId === demoCurrentUser.id || demoCurrentUser.email === 'customer@secureshop.local'
    );
    return { orders: ownOrders, preview: true };
  },
  cancelMyOrder(orderId) {
    if (!demoCurrentUser) {
      throw new Error('Authentication required.');
    }
    demoOrders = demoOrders.map((o) => {
      const isOwner =
        o.userId === demoCurrentUser.id || demoCurrentUser.email === 'customer@secureshop.local';
      if (o.id === orderId && isOwner && o.status === 'pending') {
        return { ...o, status: 'cancelled' };
      }
      return o;
    });
    return { preview: true };
  },
  getAdminStats() {
    const totalRevenue = demoOrders.reduce((sum, o) => sum + Number(o.totalAmount), 0);
    const lowStockCount = demoProducts.filter((p) => p.isActive && p.stock < 10).length;
    return {
      stats: {
        totalUsers: demoUsers.length,
        totalOrders: demoOrders.length,
        totalRevenue: Number(totalRevenue.toFixed(2)),
        lowStockCount,
      },
      preview: true,
    };
  },
  getAllUsers() {
    return { users: demoUsers, preview: true };
  },
  changeUserRole(id, role) {
    demoUsers = demoUsers.map((u) => (u.id === id ? { ...u, role } : u));
    if (demoCurrentUser?.id === id) {
      demoCurrentUser = { ...demoCurrentUser, role };
    }
    return { preview: true };
  },
  getAllOrders() {
    return { orders: demoOrders, preview: true };
  },
  changeOrderStatus(id, status) {
    demoOrders = demoOrders.map((o) => (o.id === id ? { ...o, status } : o));
    return { preview: true };
  },
};
