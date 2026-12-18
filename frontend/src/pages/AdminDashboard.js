import React, { useState, useEffect, useCallback, useMemo } from 'react';
import {
  fetchAdminStats,
  fetchProducts,
  createProduct,
  updateProduct,
  deleteProduct,
  fetchAllOrders,
  changeOrderStatus,
  fetchAllUsers,
  changeUserRole,
} from '../services/shopService';
import { useAuth } from '../context/AuthContext';
import { isSafeImageUrl, formatCurrency, extractErrorMessage } from '../utils/security';

const EMPTY_FORM = {
  name: '',
  description: '',
  price: '',
  stock: '',
  category: '',
  imageUrl: '',
};

const ORDER_STATUSES = ['pending', 'processing', 'shipped', 'delivered', 'cancelled'];

function AdminDashboard() {
  const { user, setPreviewMode } = useAuth();
  const [activeTab, setActiveTab] = useState('products');
  const [stats, setStats] = useState({
    totalUsers: 0,
    totalOrders: 0,
    totalRevenue: 0,
    lowStockCount: 0,
  });
  const [products, setProducts] = useState([]);
  const [orders, setOrders] = useState([]);
  const [users, setUsers] = useState([]);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [feedback, setFeedback] = useState('');
  const [customCategories, setCustomCategories] = useState([]);
  const [isCreatingCategory, setIsCreatingCategory] = useState(false);
  const [newCategoryName, setNewCategoryName] = useState('');

  const categories = useMemo(() => {
    const existing = products.map((item) => (item.category || '').trim()).filter(Boolean);
    return Array.from(new Set([...existing, ...customCategories])).sort((a, b) => a.localeCompare(b));
  }, [products, customCategories]);

  const handleAddCategory = () => {
    const clean = newCategoryName.trim();
    if (!clean || clean.length > 100) {
      setError('Category name must be between 1 and 100 characters.');
      return;
    }
    setError('');
    setCustomCategories((prev) => (prev.includes(clean) ? prev : [...prev, clean]));
    setForm((prev) => ({ ...prev, category: clean }));
    setNewCategoryName('');
    setIsCreatingCategory(false);
  };

  const loadDashboardData = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [statsRes, prodRes, ordRes, usrRes] = await Promise.all([
        fetchAdminStats(),
        fetchProducts(),
        fetchAllOrders(),
        fetchAllUsers(),
      ]);
      setStats(statsRes.stats);
      setProducts(prodRes.products || []);
      setOrders(ordRes.orders || []);
      setUsers(usrRes.users || []);
      if (statsRes.preview || prodRes.preview || ordRes.preview || usrRes.preview) {
        setPreviewMode(true);
      }
    } catch (err) {
      setError(extractErrorMessage(err, 'Failed to load administrator data.'));
    } finally {
      setLoading(false);
    }
  }, [setPreviewMode]);

  useEffect(() => {
    loadDashboardData();
  }, [loadDashboardData]);

  const handleProductSubmit = async (event) => {
    event.preventDefault();
    setError('');
    setFeedback('');

    const cleanName = form.name.trim();
    const cleanDesc = form.description.trim();
    const cleanCategory = form.category.trim();
    const cleanImage = form.imageUrl.trim();
    const numericPrice = Number(form.price);
    const numericStock = Number(form.stock);

    if (cleanName.length < 2 || cleanName.length > 200) {
      setError('Product name must be between 2 and 200 characters.');
      return;
    }
    if (!cleanDesc || cleanDesc.length > 2000) {
      setError('Description is required and must be under 2000 characters.');
      return;
    }
    if (Number.isNaN(numericPrice) || numericPrice <= 0) {
      setError('Price must be a positive number.');
      return;
    }
    if (!Number.isInteger(numericStock) || numericStock < 0) {
      setError('Stock must be a whole number zero or greater.');
      return;
    }
    if (!cleanCategory || cleanCategory.length > 100) {
      setError('Category is required.');
      return;
    }
    if (cleanImage && !isSafeImageUrl(cleanImage)) {
      setError('Image URL must start with http:// or https://.');
      return;
    }

    const payload = {
      name: cleanName,
      description: cleanDesc,
      price: Number(numericPrice.toFixed(2)),
      stock: numericStock,
      category: cleanCategory,
      imageUrl: cleanImage,
    };

    try {
      if (editingId) {
        await updateProduct(editingId, payload);
        setFeedback('Product updated successfully.');
      } else {
        await createProduct(payload);
        setFeedback('Product created successfully.');
      }
      setEditingId(null);
      setForm(EMPTY_FORM);
      setIsCreatingCategory(false);
      setNewCategoryName('');
      await loadDashboardData();
    } catch (err) {
      setError(extractErrorMessage(err, 'Could not save product.'));
    }
  };

  const startEditing = (product) => {
    setEditingId(product.id);
    setIsCreatingCategory(false);
    setNewCategoryName('');
    setForm({
      name: product.name || '',
      description: product.description || '',
      price: String(product.price ?? ''),
      stock: String(product.stock ?? ''),
      category: product.category || '',
      imageUrl: product.imageUrl || '',
    });
  };

  const handleDeleteProduct = async (productId) => {
    setError('');
    setFeedback('');
    try {
      await deleteProduct(productId);
      setFeedback('Product deactivated.');
      await loadDashboardData();
    } catch (err) {
      setError(extractErrorMessage(err, 'Could not delete product.'));
    }
  };

  const handleOrderStatus = async (orderId, nextStatus) => {
    setError('');
    setFeedback('');
    try {
      await changeOrderStatus(orderId, nextStatus);
      setFeedback('Order status updated.');
      await loadDashboardData();
    } catch (err) {
      setError(extractErrorMessage(err, 'Could not update order status.'));
    }
  };

  const handleUserRole = async (targetUserId, nextRole) => {
    setError('');
    setFeedback('');
    try {
      await changeUserRole(targetUserId, nextRole);
      setFeedback('User role updated.');
      await loadDashboardData();
    } catch (err) {
      setError(extractErrorMessage(err, 'Could not update user role.'));
    }
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Admin Dashboard</h1>
          <p className="page-subtitle">Manage catalog products, customer orders, and account roles.</p>
        </div>
      </div>

      <div className="stats-grid">
        <div className="stat-card">
          <div className="stat-label">Total Users</div>
          <div className="stat-value">{stats.totalUsers}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Total Orders</div>
          <div className="stat-value">{stats.totalOrders}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Total Revenue</div>
          <div className="stat-value">{formatCurrency(stats.totalRevenue)}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Low Stock Items</div>
          <div className="stat-value">{stats.lowStockCount}</div>
        </div>
      </div>

      <div className="tab-bar">
        <button
          type="button"
          className={activeTab === 'products' ? 'btn btn-primary btn-sm' : 'btn btn-secondary btn-sm'}
          onClick={() => setActiveTab('products')}
        >
          Products ({products.length})
        </button>
        <button
          type="button"
          className={activeTab === 'orders' ? 'btn btn-primary btn-sm' : 'btn btn-secondary btn-sm'}
          onClick={() => setActiveTab('orders')}
        >
          Orders ({orders.length})
        </button>
        <button
          type="button"
          className={activeTab === 'users' ? 'btn btn-primary btn-sm' : 'btn btn-secondary btn-sm'}
          onClick={() => setActiveTab('users')}
        >
          Users ({users.length})
        </button>
      </div>

      {feedback && <div className="alert alert-success">{feedback}</div>}
      {error && <div className="alert alert-error">{error}</div>}

      {loading ? (
        <div className="empty-state">Loading dashboard...</div>
      ) : activeTab === 'products' ? (
        <div>
          <div className="card" style={{ marginBottom: '20px' }}>
            <h3 style={{ marginTop: 0 }}>{editingId ? 'Edit Product' : 'Add New Product'}</h3>
            <form onSubmit={handleProductSubmit} noValidate>
              <div className="feature-grid" style={{ marginBottom: '12px' }}>
                <div className="form-group" style={{ marginBottom: 0 }}>
                  <label htmlFor="prod-name">Name</label>
                  <input
                    id="prod-name"
                    type="text"
                    className="input"
                    value={form.name}
                    onChange={(e) => setForm({ ...form, name: e.target.value })}
                    required
                  />
                </div>
                <div className="form-group" style={{ marginBottom: 0 }}>
                  <label htmlFor="prod-category">Category</label>
                  <select
                    id="prod-category"
                    className="select"
                    value={isCreatingCategory ? '__new__' : form.category}
                    onChange={(e) => {
                      if (e.target.value === '__new__') {
                        setIsCreatingCategory(true);
                        setNewCategoryName('');
                      } else {
                        setIsCreatingCategory(false);
                        setForm({ ...form, category: e.target.value });
                      }
                    }}
                    required
                  >
                    <option value="">Select category...</option>
                    {categories.map((cat) => (
                      <option key={cat} value={cat}>
                        {cat}
                      </option>
                    ))}
                    <option value="__new__">+ Create new category...</option>
                  </select>
                  {isCreatingCategory && (
                    <div style={{ display: 'flex', gap: '6px', marginTop: '8px' }}>
                      <input
                        type="text"
                        className="input"
                        placeholder="New category name"
                        value={newCategoryName}
                        onChange={(e) => setNewCategoryName(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') {
                            e.preventDefault();
                            handleAddCategory();
                          }
                        }}
                      />
                      <button type="button" className="btn btn-primary btn-sm" onClick={handleAddCategory}>
                        Add
                      </button>
                      <button
                        type="button"
                        className="btn btn-secondary btn-sm"
                        onClick={() => {
                          setIsCreatingCategory(false);
                          setNewCategoryName('');
                        }}
                      >
                        Cancel
                      </button>
                    </div>
                  )}
                </div>
                <div className="form-group" style={{ marginBottom: 0 }}>
                  <label htmlFor="prod-price">Price ($)</label>
                  <input
                    id="prod-price"
                    type="number"
                    step="0.01"
                    min="0.01"
                    className="input"
                    value={form.price}
                    onChange={(e) => setForm({ ...form, price: e.target.value })}
                    required
                  />
                </div>
                <div className="form-group" style={{ marginBottom: 0 }}>
                  <label htmlFor="prod-stock">Stock</label>
                  <input
                    id="prod-stock"
                    type="number"
                    min="0"
                    className="input"
                    value={form.stock}
                    onChange={(e) => setForm({ ...form, stock: e.target.value })}
                    required
                  />
                </div>
              </div>

              <div className="form-group">
                <label htmlFor="prod-image">Image URL (optional, http/https only)</label>
                <input
                  id="prod-image"
                  type="url"
                  className="input"
                  value={form.imageUrl}
                  onChange={(e) => setForm({ ...form, imageUrl: e.target.value })}
                />
              </div>

              <div className="form-group">
                <label htmlFor="prod-desc">Description</label>
                <textarea
                  id="prod-desc"
                  className="textarea"
                  value={form.description}
                  onChange={(e) => setForm({ ...form, description: e.target.value })}
                  required
                />
              </div>

              <div style={{ display: 'flex', gap: '10px' }}>
                <button type="submit" className="btn btn-primary">
                  {editingId ? 'Save Changes' : 'Create Product'}
                </button>
                {editingId && (
                  <button
                    type="button"
                    className="btn btn-secondary"
                    onClick={() => {
                      setEditingId(null);
                      setForm(EMPTY_FORM);
                    }}
                  >
                    Cancel
                  </button>
                )}
              </div>
            </form>
          </div>

          <div className="table-wrapper">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Name</th>
                  <th>Category</th>
                  <th>Price</th>
                  <th>Stock</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {products.map((prod) => (
                  <tr key={prod.id}>
                    <td>{prod.name}</td>
                    <td>{prod.category}</td>
                    <td>{formatCurrency(prod.price)}</td>
                    <td>{prod.stock}</td>
                    <td style={{ display: 'flex', gap: '8px' }}>
                      <button
                        type="button"
                        className="btn btn-secondary btn-sm"
                        onClick={() => startEditing(prod)}
                      >
                        Edit
                      </button>
                      <button
                        type="button"
                        className="btn btn-danger btn-sm"
                        onClick={() => handleDeleteProduct(prod.id)}
                      >
                        Delete
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      ) : activeTab === 'orders' ? (
        <div className="table-wrapper">
          <table className="data-table">
            <thead>
              <tr>
                <th>Order ID</th>
                <th>Customer</th>
                <th>Total</th>
                <th>Shipping Address</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {orders.map((ord) => (
                <tr key={ord.id}>
                  <td>#{String(ord.id).slice(0, 8)}</td>
                  <td>{ord.user?.email || ord.userId}</td>
                  <td>{formatCurrency(ord.totalAmount)}</td>
                  <td>{ord.shippingAddress}</td>
                  <td>
                    <select
                      className="select"
                      style={{ width: '145px', padding: '6px 8px' }}
                      value={ord.status}
                      onChange={(e) => handleOrderStatus(ord.id, e.target.value)}
                      aria-label={`Order status for ${ord.id}`}
                    >
                      {ORDER_STATUSES.map((st) => (
                        <option key={st} value={st}>
                          {st}
                        </option>
                      ))}
                    </select>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="table-wrapper">
          <table className="data-table">
            <thead>
              <tr>
                <th>Name</th>
                <th>Email</th>
                <th>Role</th>
              </tr>
            </thead>
            <tbody>
              {users.map((usr) => (
                <tr key={usr.id}>
                  <td>{usr.name}</td>
                  <td>{usr.email}</td>
                  <td>
                    <select
                      className="select"
                      style={{ width: '140px', padding: '6px 8px' }}
                      value={usr.role}
                      disabled={usr.id === user?.id}
                      onChange={(e) => handleUserRole(usr.id, e.target.value)}
                      aria-label={`Role for ${usr.email}`}
                    >
                      <option value="customer">customer</option>
                      <option value="admin">admin</option>
                    </select>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

export default AdminDashboard;
