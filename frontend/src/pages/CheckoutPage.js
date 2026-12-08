import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useCart } from '../context/CartContext';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { placeOrder } from '../services/shopService';
import { formatCurrency, extractErrorMessage } from '../utils/security';

function CheckoutPage() {
  const { items, totalPrice, refreshCart } = useCart();
  const { user, updateProfile, setPreviewMode } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [shippingAddress, setShippingAddress] = useState(user?.defaultAddress || '');
  const [saveAsDefault, setSaveAsDefault] = useState(!user?.defaultAddress);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  if (items.length === 0) {
    return (
      <div className="empty-state">
        <p>Your cart has no items to check out.</p>
        <Link to="/products" className="btn btn-primary">
          Return to Catalog
        </Link>
      </div>
    );
  }

  const handleCheckout = async (event) => {
    event.preventDefault();
    setError('');

    const cleanAddress = shippingAddress.trim();
    if (cleanAddress.length < 10 || cleanAddress.length > 500) {
      setError('Shipping address must be between 10 and 500 characters.');
      return;
    }

    setSubmitting(true);
    try {
      const result = await placeOrder(cleanAddress);
      if (result.preview) {
        setPreviewMode(true);
      }
      if (saveAsDefault && user) {
        await updateProfile({ name: user.name || 'Customer', defaultAddress: cleanAddress }).catch(
          () => {}
        );
      }
      await refreshCart();
      showToast('Order placed successfully!');
      navigate('/orders', {
        state: { message: 'Order placed successfully.' },
      });
    } catch (err) {
      setError(extractErrorMessage(err, 'Failed to place order.'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Checkout</h1>
          <p className="page-subtitle">Confirm your delivery address to place your order.</p>
        </div>
        <Link to="/cart" className="btn btn-secondary btn-sm">
          &larr; Edit Cart
        </Link>
      </div>

      {error && <div className="alert alert-error">{error}</div>}

      <div className="detail-layout">
        <div>
          <h3 style={{ marginTop: 0 }}>Delivery Address</h3>
          <form onSubmit={handleCheckout} noValidate>
            <div className="form-group">
              <label htmlFor="shipping-address">Full Shipping Address</label>
              <textarea
                id="shipping-address"
                className="textarea"
                placeholder="Street, building, apartment/room, city, and postal code"
                value={shippingAddress}
                onChange={(e) => setShippingAddress(e.target.value)}
                maxLength={500}
                required
              />
              <div className="hint-text">Minimum 10 characters, maximum 500 characters.</div>
            </div>

            <label className="checkbox-row" htmlFor="save-default-address">
              <input
                id="save-default-address"
                type="checkbox"
                checked={saveAsDefault}
                onChange={(e) => setSaveAsDefault(e.target.checked)}
              />
              <span>Save this address as my default delivery address</span>
            </label>

            <button type="submit" className="btn btn-primary btn-block" disabled={submitting}>
              {submitting ? 'Placing Order...' : 'Place Order'}
            </button>
          </form>
        </div>

        <div>
          <h3 style={{ marginTop: 0 }}>Order Summary</h3>
          <div style={{ borderTop: '1px solid var(--border-color)', paddingTop: '12px' }}>
            {items.map((item) => {
              const unitPrice = Number(item.product?.price ?? item.unitPrice ?? 0);
              return (
                <div
                  key={item.id}
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    marginBottom: '10px',
                    fontSize: '0.93rem',
                  }}
                >
                  <span>
                    {item.product?.name || 'Product'} &times; {item.quantity}
                  </span>
                  <span>{formatCurrency(unitPrice * item.quantity)}</span>
                </div>
              );
            })}
          </div>

          <div
            style={{
              borderTop: '1px solid var(--border-color)',
              marginTop: '14px',
              paddingTop: '14px',
              display: 'flex',
              justifyContent: 'space-between',
              fontWeight: 700,
              fontSize: '1.1rem',
            }}
          >
            <span>Total</span>
            <span>{formatCurrency(totalPrice)}</span>
          </div>

          <p className="hint-text" style={{ marginTop: '12px' }}>
            Standard shipping is free on all orders. Your total is confirmed upon order placement.
          </p>
        </div>
      </div>
    </div>
  );
}

export default CheckoutPage;
