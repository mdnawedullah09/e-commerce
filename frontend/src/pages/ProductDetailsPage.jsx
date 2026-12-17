import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { formatPrice } from '../data/formatters.js';
import { getApiErrorMessage } from '../services/api.js';
import { getProduct } from '../services/productService.js';

export default function ProductDetailsPage({ onAdd }) {
  const { productId } = useParams();
  const [product, setProduct] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    setProduct(null);
    setLoading(true);
    setError('');
    getProduct(productId)
      .then((result) => { if (active) setProduct(result); })
      .catch((requestError) => { if (active) setError(getApiErrorMessage(requestError, 'Could not load this product.')); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [productId]);

  if (loading) return <div className="page-wrap"><div className="empty-state"><p>Loading product details…</p></div></div>;
  if (error || !product) {
    return (
      <div className="page-wrap">
        <div className="empty-state">
          <h2>{error ? 'Product unavailable' : 'Product not found'}</h2>
          <p>{error}</p>
          <Link className="button button-outline" to="/">Back to catalog</Link>
        </div>
      </div>
    );
  }

  return (
    <div className="page-wrap">
      <nav className="breadcrumbs-trail" aria-label="Breadcrumb">
        <Link to="/">Discover</Link>
        <span aria-hidden="true">/</span>
        <span>{product.category}</span>
        <span aria-hidden="true">/</span>
        <strong>{product.name}</strong>
      </nav>

      <section className="detail-card">
        <div className="detail-image-wrap">
          <img src={product.imageUrl} alt={product.name} className="detail-image" />
        </div>
        <div className="detail-info">
          <div className="detail-badges">
            <span className="product-category detail-category">{product.category}</span>
            <span className="product-rating"><span aria-hidden="true">★</span> {product.rating || '4.8'} <span className="rating-muted">· 24 verified reviews</span></span>
          </div>

          <h1>{product.name}</h1>
          <p className="detail-price">{formatPrice(product.price)}</p>
          <p className="detail-description">{product.description}</p>

          <div className={`stock-pill ${product.stock > 0 ? 'in-stock' : 'out-of-stock'}`}>
            <span className="status-dot" aria-hidden="true" />
            {product.stock > 0 ? `In stock · ${product.stock} ready to ship` : 'Currently out of stock'}
          </div>

          <div className="detail-actions">
            <button
              type="button"
              className="button button-primary button-wide"
              onClick={() => onAdd(product.id)}
              disabled={product.stock < 1}
            >
              {product.stock < 1 ? 'Out of stock' : 'Add to shopping bag'}
            </button>
            <Link to="/cart" className="button button-outline">View bag</Link>
          </div>

          <div className="detail-perks">
            <div className="perk-item">
              <strong>Free Delivery</strong>
              <span>Orders above ₹1,000</span>
            </div>
            <div className="perk-item">
              <strong>Live Inventory</strong>
              <span>Verified at checkout</span>
            </div>
            <div className="perk-item">
              <strong>Easy Support</strong>
              <span>7-day return window</span>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
