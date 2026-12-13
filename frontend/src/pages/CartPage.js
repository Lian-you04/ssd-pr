import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { useCart } from '../context/CartContext';
import { useToast } from '../context/ToastContext';
import { formatCurrency, extractErrorMessage } from '../utils/security';

function CartPage() {
  const {
    items,
    cartLoading,
    totalPrice,
    updateQuantity,
    removeItem,
    emptyCart,
  } = useCart();
  const { showToast } = useToast();
  const [error, setError] = useState('');

  const handleQtyChange = async (item, nextQty) => {
    if (nextQty < 1 || nextQty > 99) {
      return;
    }
    setError('');
    try {
      await updateQuantity(item.id, nextQty);
    } catch (err) {
      setError(extractErrorMessage(err, 'Could not update item quantity.'));
    }
  };

  const handleRemove = async (itemId) => {
    setError('');
    try {
      await removeItem(itemId);
      showToast('Item removed from cart.');
    } catch (err) {
      setError(extractErrorMessage(err, 'Could not remove item.'));
    }
  };

  const handleClear = async () => {
    setError('');
    try {
      await emptyCart();
      showToast('Cart cleared.');
    } catch (err) {
      setError(extractErrorMessage(err, 'Could not clear cart.'));
    }
  };

  if (cartLoading) {
    return <div className="empty-state">Loading your cart...</div>;
  }

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Shopping Cart</h1>
          <p className="page-subtitle">Review your selected items before checkout.</p>
        </div>
        {items.length > 0 && (
          <div style={{ display: 'flex', gap: '10px' }}>
            <Link to="/products" className="btn btn-secondary btn-sm">
              Continue Shopping
            </Link>
            <button type="button" className="btn btn-secondary btn-sm" onClick={handleClear}>
              Clear Cart
            </button>
          </div>
        )}
      </div>

      {error && <div className="alert alert-error">{error}</div>}

      {items.length === 0 ? (
        <div className="empty-state">
          <p>Your shopping cart is empty.</p>
          <Link to="/products" className="btn btn-primary">
            Browse Products
          </Link>
        </div>
      ) : (
        <>
          <div className="table-wrapper">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Product</th>
                  <th>Unit Price</th>
                  <th>Quantity</th>
                  <th>Subtotal</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                {items.map((item) => {
                  const unitPrice = Number(item.product?.price ?? item.unitPrice ?? 0);
                  const maxStock = Number(item.product?.stock ?? 99);
                  const targetProductId = item.productId || item.product?.id;
                  return (
                    <tr key={item.id}>
                      <td>
                        {targetProductId ? (
                          <Link to={`/products/${targetProductId}`}>
                            {item.product?.name || 'Product'}
                          </Link>
                        ) : (
                          item.product?.name || 'Product'
                        )}
                      </td>
                      <td>{formatCurrency(unitPrice)}</td>
                      <td>
                        <div className="qty-controls">
                          <button
                            type="button"
                            className="btn btn-secondary btn-sm"
                            disabled={item.quantity <= 1}
                            onClick={() => handleQtyChange(item, item.quantity - 1)}
                          >
                            -
                          </button>
                          <span>{item.quantity}</span>
                          <button
                            type="button"
                            className="btn btn-secondary btn-sm"
                            disabled={item.quantity >= maxStock}
                            onClick={() => handleQtyChange(item, item.quantity + 1)}
                          >
                            +
                          </button>
                        </div>
                      </td>
                      <td>{formatCurrency(unitPrice * item.quantity)}</td>
                      <td>
                        <button
                          type="button"
                          className="btn btn-danger btn-sm"
                          onClick={() => handleRemove(item.id)}
                        >
                          Remove
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          <div className="summary-box">
            <div>
              <div style={{ color: 'var(--text-muted)', fontSize: '0.9rem' }}>Estimated Total</div>
              <div className="price-tag" style={{ fontSize: '1.4rem' }}>
                {formatCurrency(totalPrice)}
              </div>
            </div>
            <Link to="/checkout" className="btn btn-primary">
              Proceed to Checkout
            </Link>
          </div>
        </>
      )}
    </div>
  );
}

export default CartPage;
