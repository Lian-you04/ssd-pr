import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { fetchProducts } from '../services/shopService';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import { useToast } from '../context/ToastContext';
import { isSafeImageUrl, formatCurrency, extractErrorMessage } from '../utils/security';
import { ProductPlaceholderIcon } from '../components/common/ProductPlaceholderIcon';

function ProductsPage() {
  const { user } = useAuth();
  const { addItem } = useCart();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [allProducts, setAllProducts] = useState([]);
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('');
  const [sortBy, setSortBy] = useState('featured');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadProducts = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const result = await fetchProducts({
        search: search.trim() || undefined,
        category: category || undefined,
      });
      setAllProducts(result.products || []);
    } catch (err) {
      setError(extractErrorMessage(err, 'Unable to load products right now.'));
    } finally {
      setLoading(false);
    }
  }, [search, category]);

  useEffect(() => {
    loadProducts();
  }, [loadProducts]);

  const categories = useMemo(
    () => Array.from(new Set(allProducts.map((item) => item.category).filter(Boolean))),
    [allProducts]
  );

  const displayedProducts = useMemo(() => {
    const list = [...allProducts];
    if (sortBy === 'price-asc') {
      list.sort((a, b) => Number(a.price) - Number(b.price));
    } else if (sortBy === 'price-desc') {
      list.sort((a, b) => Number(b.price) - Number(a.price));
    }
    return list;
  }, [allProducts, sortBy]);

  const handleAddToCart = async (product) => {
    if (!user) {
      navigate('/login', {
        state: { message: 'Please sign in to add items to your cart.' },
      });
      return;
    }
    setError('');
    try {
      await addItem(product.id, 1);
      showToast(`"${product.name}" added to cart.`);
    } catch (err) {
      setError(extractErrorMessage(err, 'Could not add item to cart.'));
    }
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">All Products</h1>
          <p className="page-subtitle">
            Security hardware, encrypted storage, and privacy gear ({displayedProducts.length} items).
          </p>
        </div>
        {(search || category || sortBy !== 'featured') && (
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={() => {
              setSearch('');
              setCategory('');
              setSortBy('featured');
            }}
          >
            Clear Filters
          </button>
        )}
      </div>

      <div className="filter-bar">
        <input
          type="search"
          className="input"
          placeholder="Search products..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          maxLength={120}
        />
        <select
          className="select"
          value={category}
          onChange={(e) => setCategory(e.target.value)}
          aria-label="Filter by category"
        >
          <option value="">All Categories</option>
          {categories.map((cat) => (
            <option key={cat} value={cat}>
              {cat}
            </option>
          ))}
        </select>
        <select
          className="select"
          value={sortBy}
          onChange={(e) => setSortBy(e.target.value)}
          aria-label="Sort products"
        >
          <option value="featured">Sort: Featured</option>
          <option value="price-asc">Price: Low to High</option>
          <option value="price-desc">Price: High to Low</option>
        </select>
      </div>

      {error && <div className="alert alert-error">{error}</div>}

      {loading ? (
        <div className="empty-state">Loading products...</div>
      ) : displayedProducts.length === 0 ? (
        <div className="empty-state">No products matched your search.</div>
      ) : (
        <div className="product-grid">
          {displayedProducts.map((product) => (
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
                    <span className="badge badge-green">
                      {product.stock <= 10 ? `Only ${product.stock} left` : 'In Stock'}
                    </span>
                  ) : (
                    <span className="badge badge-red">Out of Stock</span>
                  )}
                </div>

                <h3 className="product-title">
                  <Link to={`/products/${product.id}`}>{product.name}</Link>
                </h3>
                <p className="product-desc">{product.description}</p>

                <div className="product-footer">
                  <span className="price-tag">{formatCurrency(product.price)}</span>
                  <div style={{ display: 'flex', gap: '8px' }}>
                    <Link to={`/products/${product.id}`} className="btn btn-secondary btn-sm">
                      Details
                    </Link>
                    <button
                      type="button"
                      className="btn btn-primary btn-sm"
                      disabled={product.stock <= 0}
                      onClick={() => handleAddToCart(product)}
                    >
                      Add to Cart
                    </button>
                  </div>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}

export default ProductsPage;
