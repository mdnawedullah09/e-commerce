import { Link } from 'react-router-dom';
import { formatPrice } from '../data/formatters.js';

export default function ProductCard({ product, onAdd }) {
  const inStock = product.stock > 0;
  const lowStock = inStock && product.stock < 5;

  return (
    <article className="product-card">
      <Link to={`/products/${product.id}`} className="product-image-link" aria-label={`View ${product.name}`}>
        <img className="product-image" src={product.imageUrl} alt={product.name} loading="lazy" />
        <span className="product-category">{product.category}</span>
        {!inStock && <span className="product-stock-tag sold-out">Sold out</span>}
        {lowStock && <span className="product-stock-tag low">Only {product.stock} left</span>}
      </Link>
      <div className="product-card-body">
        <div className="product-meta-row">
          <div className="product-rating">
            <span aria-hidden="true">★</span> {product.rating || '4.8'}
            <span className="rating-muted"> (24)</span>
          </div>
          <span className={`availability-dot ${inStock ? 'in' : 'out'}`} title={inStock ? 'In stock' : 'Out of stock'} />
        </div>
        <Link to={`/products/${product.id}`} className="product-name">{product.name}</Link>
        <div className="product-card-footer">
          <div className="product-price-wrap">
            <strong className="price-text">{formatPrice(product.price)}</strong>
          </div>
          <div className="product-card-actions">
            <button
              type="button"
              className="button button-small button-primary"
              onClick={() => onAdd(product.id)}
              disabled={!inStock}
            >
              {inStock ? '+ Add' : 'Sold out'}
            </button>
          </div>
        </div>
      </div>
    </article>
  );
}
