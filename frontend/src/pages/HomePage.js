import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { fetchProducts } from '../services/shopService';
import { isSafeImageUrl, formatCurrency } from '../utils/security';
import { ProductPlaceholderIcon } from '../components/common/ProductPlaceholderIcon';

function HomePage() {
  const { user } = useAuth();
  const [featured, setFeatured] = useState([]);

  useEffect(() => {
    let active = true;
    fetchProducts()
      .then((res) => {
        if (active) {
          setFeatured((res.products || []).slice(0, 3));
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  return (
    <div>
      <section className="hero-card">
        <h1>Everyday Security Gear for Your Digital Life</h1>
        <p>
          Discover hardware security keys, encrypted drives, and privacy accessories built to keep
          your devices and personal data safe wherever you work.
        </p>
        <div className="hero-actions">
          <Link to="/products" className="btn btn-primary">
            Shop All Products
          </Link>
          {!user && (
            <Link to="/register" className="btn btn-secondary">
              Create Free Account
            </Link>
          )}
        </div>
      </section>

      {featured.length > 0 && (
        <section style={{ marginBottom: '32px' }}>
          <div className="page-header" style={{ marginBottom: '16px' }}>
            <div>
              <h2 className="section-heading">Featured Essentials</h2>
              <p className="page-subtitle">Popular picks from our catalog.</p>
            </div>
            <Link to="/products" className="btn btn-secondary btn-sm">
              View All &rarr;
            </Link>
          </div>

          <div className="product-grid">
            {featured.map((product) => (
              <article key={product.id} className="product-card">
                <div className="product-thumb">
                  {isSafeImageUrl(product.imageUrl) ? (
                    <img src={product.imageUrl} alt={product.name} />
                  ) : (
                    <ProductPlaceholderIcon category={product.category} />
                  )}
                </div>
                <div className="product-body">
                  <div className="product-meta">
                    <span className="badge badge-slate">{product.category}</span>
                    {product.stock > 0 ? (
                      <span className="badge badge-green">In Stock</span>
                    ) : (
                      <span className="badge badge-red">Sold Out</span>
                    )}
                  </div>
                  <h3 className="product-title">
                    <Link to={`/products/${product.id}`}>{product.name}</Link>
                  </h3>
                  <p className="product-desc">{product.description}</p>
                  <div className="product-footer">
                    <span className="price-tag">{formatCurrency(product.price)}</span>
                    <Link to={`/products/${product.id}`} className="btn btn-primary btn-sm">
                      View Product
                    </Link>
                  </div>
                </div>
              </article>
            ))}
          </div>
        </section>
      )}

      <section className="feature-grid">
        <div className="card">
          <h3>Authentic Hardware</h3>
          <p>
            Every security key, storage drive, and privacy accessory comes sealed from verified
            manufacturers.
          </p>
        </div>
        <div className="card">
          <h3>Safe &amp; Private Checkout</h3>
          <p>
            Your account session and order details stay protected from sign-in all the way to
            delivery.
          </p>
        </div>
        <div className="card">
          <h3>Real-Time Order Tracking</h3>
          <p>
            Check your order status anytime from your account page as your package moves from
            warehouse to doorstep.
          </p>
        </div>
      </section>
    </div>
  );
}

export default HomePage;
