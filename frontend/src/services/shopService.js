import api from './api';
import { demoShop } from './demoFallback';
import { isStubOrOfflineError } from '../utils/security';

function normalizeList(payload, key) {
  if (Array.isArray(payload)) {
    return payload;
  }
  if (!payload || typeof payload !== 'object') {
    return [];
  }
  if (key === 'products' && Array.isArray(payload.products)) {
    return payload.products;
  }
  if (key === 'orders' && Array.isArray(payload.orders)) {
    return payload.orders;
  }
  if (key === 'users' && Array.isArray(payload.users)) {
    return payload.users;
  }
  if (Array.isArray(payload.data)) {
    return payload.data;
  }
  return [];
}

function normalizeCartItems(payload) {
  if (Array.isArray(payload)) {
    return payload;
  }
  if (Array.isArray(payload?.items)) {
    return payload.items;
  }
  if (Array.isArray(payload?.cart?.items)) {
    return payload.cart.items;
  }
  return [];
}

export async function fetchProducts(params = {}) {
  try {
    const response = await api.get('/products', { params });
    return {
      products: normalizeList(response.data, 'products'),
      preview: false,
    };
  } catch (error) {
    if (isStubOrOfflineError(error)) {
      return demoShop.getProducts(params);
    }
    throw error;
  }
}

export async function fetchProductById(id) {
  try {
    const response = await api.get(`/products/${id}`);
    const product = response.data?.product || response.data;
    return { product, preview: false };
  } catch (error) {
    if (isStubOrOfflineError(error)) {
      return demoShop.getProductById(id);
    }
    throw error;
  }
}

export async function submitProductReview(productId, rating, comment) {
  try {
    const response = await api.post(`/products/${productId}/reviews`, { rating, comment });
    return {
      review: response.data?.review || response.data,
      preview: false,
    };
  } catch (error) {
    if (isStubOrOfflineError(error) || error?.response?.status === 404) {
      return demoShop.addReview(productId, rating, comment);
    }
    throw error;
  }
}

export async function createProduct(productData) {
  try {
    const payload = { ...productData };
    if (!payload.imageUrl) {
      delete payload.imageUrl;
    }
    const response = await api.post('/products', payload);
    return {
      product: response.data?.product || response.data,
      preview: false,
    };
  } catch (error) {
    if (isStubOrOfflineError(error)) {
      return demoShop.createProduct(productData);
    }
    throw error;
  }
}

export async function updateProduct(id, productData) {
  try {
    const payload = { ...productData };
    if (!payload.imageUrl) {
      delete payload.imageUrl;
    }
    const response = await api.put(`/products/${id}`, payload);
    return {
      product: response.data?.product || response.data,
      preview: false,
    };
  } catch (error) {
    if (isStubOrOfflineError(error)) {
      return demoShop.updateProduct(id, productData);
    }
    throw error;
  }
}

export async function deleteProduct(id) {
  try {
    await api.delete(`/products/${id}`);
    return { preview: false };
  } catch (error) {
    if (isStubOrOfflineError(error)) {
      return demoShop.deleteProduct(id);
    }
    throw error;
  }
}

export async function fetchCart() {
  try {
    const response = await api.get('/cart');
    return {
      items: normalizeCartItems(response.data),
      preview: false,
    };
  } catch (error) {
    if (isStubOrOfflineError(error)) {
      return demoShop.getCart();
    }
    throw error;
  }
}

export async function addToCart(productId, quantity = 1) {
  try {
    const response = await api.post('/cart/items', { productId, quantity });
    return {
      items: normalizeCartItems(response.data),
      preview: false,
    };
  } catch (error) {
    if (isStubOrOfflineError(error)) {
      return demoShop.addCartItem(productId, quantity);
    }
    throw error;
  }
}

export async function updateCartItem(itemId, quantity) {
  try {
    const response = await api.put(`/cart/items/${itemId}`, { quantity });
    return {
      items: normalizeCartItems(response.data),
      preview: false,
    };
  } catch (error) {
    if (isStubOrOfflineError(error)) {
      return demoShop.updateCartItem(itemId, quantity);
    }
    throw error;
  }
}

export async function removeCartItem(itemId) {
  try {
    const response = await api.delete(`/cart/items/${itemId}`);
    return {
      items: normalizeCartItems(response.data),
      preview: false,
    };
  } catch (error) {
    if (isStubOrOfflineError(error)) {
      return demoShop.removeCartItem(itemId);
    }
    throw error;
  }
}

export async function clearCart() {
  try {
    await api.delete('/cart');
    return { items: [], preview: false };
  } catch (error) {
    if (isStubOrOfflineError(error)) {
      return demoShop.clearCart();
    }
    throw error;
  }
}

export async function placeOrder(shippingAddress) {
  try {
    const response = await api.post('/orders', { shippingAddress });
    return {
      order: response.data?.order || response.data,
      preview: false,
    };
  } catch (error) {
    if (isStubOrOfflineError(error)) {
      return demoShop.placeOrder(shippingAddress);
    }
    throw error;
  }
}

export async function fetchMyOrders() {
  try {
    const response = await api.get('/orders');
    return {
      orders: normalizeList(response.data, 'orders'),
      preview: false,
    };
  } catch (error) {
    if (isStubOrOfflineError(error)) {
      return demoShop.getMyOrders();
    }
    throw error;
  }
}

export async function cancelMyOrder(orderId) {
  try {
    await api.put(`/orders/${orderId}/cancel`);
    return { preview: false };
  } catch (error) {
    if (isStubOrOfflineError(error) || error?.response?.status === 404) {
      return demoShop.cancelMyOrder(orderId);
    }
    throw error;
  }
}

export async function fetchOrderById(id) {
  const response = await api.get(`/orders/${id}`);
  return response.data?.order || response.data;
}

export async function fetchAdminStats() {
  try {
    const response = await api.get('/admin/dashboard');
    const raw = response.data?.stats || response.data || {};
    return {
      stats: {
        totalUsers: Number(raw.totalUsers ?? raw.users ?? 0),
        totalOrders: Number(raw.totalOrders ?? raw.orders ?? 0),
        totalRevenue: Number(raw.totalRevenue ?? raw.revenue ?? 0),
        lowStockCount: Number(raw.lowStockCount ?? raw.lowStockProducts ?? 0),
      },
      preview: false,
    };
  } catch (error) {
    if (isStubOrOfflineError(error)) {
      return demoShop.getAdminStats();
    }
    throw error;
  }
}

export async function fetchAllUsers() {
  try {
    const response = await api.get('/admin/users');
    return {
      users: normalizeList(response.data, 'users'),
      preview: false,
    };
  } catch (error) {
    if (isStubOrOfflineError(error)) {
      return demoShop.getAllUsers();
    }
    throw error;
  }
}

export async function changeUserRole(id, role) {
  try {
    await api.put(`/admin/users/${id}/role`, { role });
    return { preview: false };
  } catch (error) {
    if (isStubOrOfflineError(error)) {
      return demoShop.changeUserRole(id, role);
    }
    throw error;
  }
}

export async function fetchAllOrders() {
  try {
    const response = await api.get('/admin/orders');
    return {
      orders: normalizeList(response.data, 'orders'),
      preview: false,
    };
  } catch (error) {
    if (isStubOrOfflineError(error)) {
      return demoShop.getAllOrders();
    }
    throw error;
  }
}

export async function changeOrderStatus(id, status) {
  try {
    await api.put(`/admin/orders/${id}/status`, { status });
    return { preview: false };
  } catch (error) {
    if (isStubOrOfflineError(error)) {
      return demoShop.changeOrderStatus(id, status);
    }
    throw error;
  }
}
