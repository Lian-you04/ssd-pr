import React, { useState, useEffect, useCallback } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { fetchProductById, submitProductReview } from '../services/shopService';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import { useToast } from '../context/ToastContext';
import { isSafeImageUrl, formatCurrency, extractErrorMessage } from '../utils/security';
import { ProductPlaceholderIcon } from '../components/common/ProductPlaceholderIcon';

function renderStars(count) {
  const rounded = Math.max(0, Math.min(5, Math.round(Number(count) || 0)));
  return `${'★'.repeat(rounded)}${'☆'.repeat(5 - rounded)}`;
}

function ProductDetailPage() {
  const { id } = useParams();
  const { user } = useAuth();
  const { addItem } = useCart();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [product, setProduct] = useState(null);
  const [quantity, setQuantity] = useState(1);
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');
  const [reviewError, setReviewError] = useState('');
  const [submittingReview, setSubmittingReview] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadProduct = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const result = await fetchProductById(id);
      setProduct(result.product || null);
    } catch (err) {
      setError(extractErrorMessage(err, 'Could not load product details.'));
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    loadProduct();
  }, [loadProduct]);

  const handleAdd = async (event) => {
    event.preventDefault();
    if (!user) {
      navigate('/login', {
        state: { message: 'Please sign in to add items to your cart.' },
      });
      return;
    }
    setError('');
    try {
      const safeQty = Math.max(1, Math.min(Number(product.stock), Number(quantity)));
      await addItem(product.id, safeQty);
      showToast(`Added ${safeQty} item(s) to cart.`);
    } catch (err) {
      setError(extractErrorMessage(err, 'Failed to add product to cart.'));
    }
  };

  const handleReviewSubmit = async (event) => {
    event.preventDefault();
    setReviewError('');

    const cleanComment = comment.trim();
    if (cleanComment.length < 3 || cleanComment.length > 500) {
      setReviewError('Review comment must be between 3 and 500 characters.');
      return;
    }

    setSubmittingReview(true);
    try {
      await submitProductReview(product.id, Number(rating), cleanComment);
      setComment('');
      setRating(5);
      showToast('Thank you! Your review has been posted.');
      await loadProduct();
    } catch (err) {
      setReviewError(extractErrorMessage(err, 'Could not submit review.'));
    } finally {
      setSubmittingReview(false);
    }
  };

  if (loading) {
    return <div className="empty-state">Loading product...</div>;
  }

  if (error || !product) {
    return (
      <div className="empty-state">
        <p>{error || 'Product not found.'}</p>
        <Link to="/products" className="btn btn-secondary">
          Back to Catalog
        </Link>
      </div>
    );
  }

  const reviews = Array.isArray(product.reviews) ? product.reviews : [];
  const averageRating =
    reviews.length > 0
      ? (reviews.reduce((sum, r) => sum + Number(r.rating || 0), 0) / reviews.length).toFixed(1)
      : null;

  return (
    <div>
      <nav className="breadcrumb" aria-label="Breadcrumb">
        <Link to="/">Home</Link>
        <span>/</span>
        <Link to="/products">Products</Link>
        <span>/</span>
        <span>{product.name}</span>
      </nav>

      <div className="detail-layout">
        <div className="detail-image">
          {isSafeImageUrl(product.imageUrl) ? (
            <img src={product.imageUrl} alt={product.name} />
          ) : (
            <ProductPlaceholderIcon category={product.category} />
          )}
        </div>

        <div>
          <span className="badge badge-blue">{product.category}</span>
          <h1 style={{ margin: '10px 0 8px' }}>{product.name}</h1>

          {averageRating && (
            <div className="rating-summary">
              <span className="star-text">{renderStars(averageRating)}</span>
              <span>
                {averageRating} ({reviews.length} {reviews.length === 1 ? 'review' : 'reviews'})
              </span>
            </div>
          )}

          <div className="price-tag" style={{ fontSize: '1.5rem', marginBottom: '14px' }}>
            {formatCurrency(product.price)}
          </div>
          <p style={{ color: 'var(--text-muted)', marginBottom: '20px' }}>{product.description}</p>

          <p style={{ marginBottom: '18px' }}>
            Availability:{' '}
            {product.stock > 0 ? (
              <span className="badge badge-green">{product.stock} units available</span>
            ) : (
              <span className="badge badge-red">Out of stock</span>
            )}
          </p>

          {product.stock > 0 && (
            <form onSubmit={handleAdd} style={{ display: 'flex', gap: '12px', alignItems: 'center' }}>
              <label htmlFor="detail-qty" style={{ fontWeight: 600 }}>
                Qty:
              </label>
              <input
                id="detail-qty"
                type="number"
                className="input"
                style={{ width: '90px' }}
                min={1}
                max={product.stock}
                value={quantity}
                onChange={(e) => setQuantity(e.target.value)}
              />
              <button type="submit" className="btn btn-primary">
                Add to Cart
              </button>
            </form>
          )}
        </div>
      </div>

      <section className="reviews-section">
        <h2 className="section-heading" style={{ marginBottom: '14px' }}>
          Customer Reviews ({reviews.length})
        </h2>

        {user ? (
          <div className="card" style={{ marginBottom: '18px' }}>
            <h3 style={{ marginTop: 0 }}>Write a Review</h3>
            {reviewError && <div className="alert alert-error">{reviewError}</div>}
            <form onSubmit={handleReviewSubmit} noValidate>
              <div className="form-group">
                <label htmlFor="review-rating">Rating</label>
                <div className="star-picker" id="review-rating">
                  {[1, 2, 3, 4, 5].map((starValue) => (
                    <button
                      key={starValue}
                      type="button"
                      className={starValue <= rating ? 'star-btn active' : 'star-btn'}
                      onClick={() => setRating(starValue)}
                      aria-label={`Rate ${starValue} out of 5`}
                    >
                      ★
                    </button>
                  ))}
                </div>
              </div>

              <div className="form-group">
                <label htmlFor="review-comment">Your Review</label>
                <textarea
                  id="review-comment"
                  className="textarea"
                  placeholder="Share your experience with this product..."
                  value={comment}
                  onChange={(e) => setComment(e.target.value)}
                  maxLength={500}
                  required
                />
              </div>

              <button type="submit" className="btn btn-primary btn-sm" disabled={submittingReview}>
                {submittingReview ? 'Posting...' : 'Submit Review'}
              </button>
            </form>
          </div>
        ) : (
          <div className="alert alert-info">
            <Link to="/login">Sign in</Link> to leave a customer review.
          </div>
        )}

        {reviews.length === 0 ? (
          <div className="empty-state">No customer reviews yet. Be the first to review this item.</div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
            {reviews.map((rev) => (
              <div key={rev.id} className="card">
                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    marginBottom: '6px',
                  }}
                >
                  <strong>{rev.user?.name || rev.userName || 'Customer'}</strong>
                  <span className="star-text">{renderStars(rev.rating)}</span>
                </div>
                <p style={{ marginBottom: '6px', color: 'var(--text-main)' }}>{rev.comment}</p>
                {rev.createdAt && (
                  <div className="hint-text">{new Date(rev.createdAt).toLocaleDateString()}</div>
                )}
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}

export default ProductDetailPage;
