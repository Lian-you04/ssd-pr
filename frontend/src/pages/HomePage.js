import React, { useState, useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { fetchProducts } from '../services/shopService';
import { isSafeImageUrl, formatCurrency } from '../utils/security';
import { ProductPlaceholderIcon } from '../components/common/ProductPlaceholderIcon';

function ProductCarousel({ title, subtitle, items }) {
  const viewportRef = useRef(null);
  const [loops, setLoops] = useState(2);
  const [canScrollLeft, setCanScrollLeft] = useState(false);

  useEffect(() => {
    setLoops(2);
    setCanScrollLeft(false);
    if (viewportRef.current) {
      viewportRef.current.scrollLeft = 0;
    }
  }, [items]);

  if (items.length === 0) {
    return null;
  }

  const displayedItems = Array.from({ length: loops }, () => items).flat();

  const handleScroll = () => {
    const el = viewportRef.current;
    if (!el) {
      return;
    }
    setCanScrollLeft(el.scrollLeft > 4);
    if (el.scrollLeft + el.clientWidth >= el.scrollWidth - 600) {
      setLoops((prev) => prev + 1);
    }
  };

  const slide = (direction) => {
    const el = viewportRef.current;
    if (!el) {
      return;
    }
    if (direction > 0 && el.scrollLeft + el.clientWidth >= el.scrollWidth - 600) {
      setLoops((prev) => prev + 1);
    }
    el.scrollBy({ left: direction * 580, behavior: 'smooth' });
  };

  return (
    <section style={{ marginBottom: '32px' }}>
      <div className="page-header" style={{ marginBottom: '16px' }}>
        <div>
          <h2 className="section-heading">{title}</h2>
          <p className="page-subtitle">{subtitle}</p>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            aria-label={`Scroll ${title} left`}
            disabled={!canScrollLeft}
            onClick={() => slide(-1)}
          >
            &larr;
          </button>
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            aria-label={`Scroll ${title} right`}
            onClick={() => slide(1)}
          >
            &rarr;
          </button>
          <Link to="/products" className="btn btn-secondary btn-sm">
            View All
          </Link>
        </div>
      </div>

      <div
        ref={viewportRef}
        className="marquee-viewport"
        onScroll={handleScroll}
      >
        <div className="marquee-track">
          {displayedItems.map((product, idx) => (
            <article key={`${product.id}-${idx}`} className="product-card">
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
      </div>
    </section>
  );
}

function HomePage() {
  const { user } = useAuth();
  const [featured, setFeatured] = useState([]);
  const [bestSellers, setBestSellers] = useState([]);

  useEffect(() => {
    let active = true;
    fetchProducts()
      .then((res) => {
        if (active) {
          const all = res.products || [];
          setFeatured(all);
          setBestSellers([...all].reverse());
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

      <ProductCarousel
        title="Featured Essentials"
        subtitle="Popular picks from our catalog."
        items={featured}
        autoPlayMs={3500}
      />
      <ProductCarousel
        title="Best Sellers"
        subtitle="Most ordered items by our customers."
        items={bestSellers}
        autoPlayMs={4500}
      />
    </div>
  );
}

export default HomePage;
