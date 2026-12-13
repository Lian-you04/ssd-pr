import React, { useState, useEffect, useCallback } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { fetchMyOrders, cancelMyOrder } from '../services/shopService';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { formatCurrency, extractErrorMessage } from '../utils/security';

const ORDER_STEPS = ['pending', 'processing', 'shipped', 'delivered'];

function getStatusBadgeClass(status) {
  if (status === 'delivered') return 'badge badge-green';
  if (status === 'cancelled') return 'badge badge-red';
  if (status === 'shipped' || status === 'processing') return 'badge badge-blue';
  return 'badge badge-amber';
}

function OrdersPage() {
  const { setPreviewMode } = useAuth();
  const { showToast } = useToast();
  const location = useLocation();
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const successMessage = location.state?.message || '';

  const loadOrders = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const result = await fetchMyOrders();
      setOrders(result.orders || []);
      if (result.preview) {
        setPreviewMode(true);
      }
    } catch (err) {
      setError(extractErrorMessage(err, 'Could not load your orders.'));
    } finally {
      setLoading(false);
    }
  }, [setPreviewMode]);

  useEffect(() => {
    loadOrders();
  }, [loadOrders]);

  const handleCancelOrder = async (orderId) => {
    setError('');
    try {
      await cancelMyOrder(orderId);
      showToast('Order cancelled.');
      await loadOrders();
    } catch (err) {
      setError(extractErrorMessage(err, 'Could not cancel this order.'));
    }
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">My Orders</h1>
          <p className="page-subtitle">Track deliveries and review your past purchases.</p>
        </div>
        <Link to="/products" className="btn btn-secondary btn-sm">
          Shop Again
        </Link>
      </div>

      {successMessage && <div className="alert alert-success">{successMessage}</div>}
      {error && <div className="alert alert-error">{error}</div>}

      {loading ? (
        <div className="empty-state">Loading orders...</div>
      ) : orders.length === 0 ? (
        <div className="empty-state">
          <p>You have not placed any orders yet.</p>
          <Link to="/products" className="btn btn-primary">
            Start Shopping
          </Link>
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          {orders.map((order) => {
            const stepIndex = ORDER_STEPS.indexOf(order.status);
            return (
              <div key={order.id} className="card">
                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    flexWrap: 'wrap',
                    gap: '10px',
                    marginBottom: '12px',
                  }}
                >
                  <div>
                    <strong>Order #{String(order.id).slice(0, 8)}</strong>
                    <div className="hint-text">
                      Placed on{' '}
                      {order.createdAt ? new Date(order.createdAt).toLocaleDateString() : 'Recent'}
                    </div>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                    <span className={getStatusBadgeClass(order.status)}>{order.status}</span>
                    <span className="price-tag">{formatCurrency(order.totalAmount)}</span>
                    {order.status === 'pending' && (
                      <button
                        type="button"
                        className="btn btn-secondary btn-sm"
                        onClick={() => handleCancelOrder(order.id)}
                      >
                        Cancel Order
                      </button>
                    )}
                  </div>
                </div>

                {order.status !== 'cancelled' && stepIndex >= 0 && (
                  <div className="order-stepper" aria-label="Delivery progress">
                    {ORDER_STEPS.map((stepName, idx) => (
                      <div
                        key={stepName}
                        className={idx <= stepIndex ? 'order-step step-done' : 'order-step'}
                      >
                        <span className="step-dot" />
                        <span>{stepName}</span>
                      </div>
                    ))}
                  </div>
                )}

                <div style={{ fontSize: '0.9rem', color: 'var(--text-muted)', marginBottom: '10px' }}>
                  <strong>Shipping Address:</strong> {order.shippingAddress}
                </div>

                {Array.isArray(order.items) && order.items.length > 0 && (
                  <div
                    style={{
                      borderTop: '1px solid var(--border-soft)',
                      paddingTop: '10px',
                      fontSize: '0.9rem',
                    }}
                  >
                    {order.items.map((item) => (
                      <div
                        key={item.id}
                        style={{
                          display: 'flex',
                          justifyContent: 'space-between',
                          padding: '4px 0',
                        }}
                      >
                        <span>
                          {item.product?.name || 'Item'} &times; {item.quantity}
                        </span>
                        <span>{formatCurrency(Number(item.unitPrice) * item.quantity)}</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

export default OrdersPage;
