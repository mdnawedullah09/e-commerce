import { Link } from 'react-router-dom';
import { formatPrice } from '../data/formatters.js';

const FREE_SHIPPING_THRESHOLD = 1000;

export default function CartPage({ cart, loading, error, checkoutError, onChangeQuantity, onRemove, onCheckout, onRetry }) {
  const items = cart?.items || [];
  const total = cart?.totalPrice || 0;
  const remainingForFreeShipping = Math.max(0, FREE_SHIPPING_THRESHOLD - total);
  const shippingProgress = Math.min(100, Math.round((total / FREE_SHIPPING_THRESHOLD) * 100));

  return (
    <div className="page-wrap">
      <section className="page-title">
        <div>
          <p className="eyebrow">CHECKOUT FLOW</p>
          <h1>Shopping bag</h1>
        </div>
        <div className="checkout-steps" aria-label="Checkout progress">
          <span className="step active">1. Bag</span>
          <span className="step-sep" aria-hidden="true">→</span>
          <span className="step">2. Review</span>
          <span className="step-sep" aria-hidden="true">→</span>
          <span className="step">3. Placed</span>
        </div>
      </section>

      {error && <div className="api-error" role="alert">{error}</div>}
      {checkoutError && <div className="api-error" role="alert">{checkoutError}</div>}

      {loading && items.length === 0 ? (
        <div className="empty-state"><p>Loading your bag…</p></div>
      ) : error && items.length === 0 ? (
        <div className="empty-state">
          <h2>Could not load your bag</h2>
          <button type="button" className="button button-outline" onClick={onRetry}>Try again</button>
        </div>
      ) : items.length === 0 ? (
        <div className="empty-state">
          <span className="empty-icon">▣</span>
          <h2>Your shopping bag is empty</h2>
          <p>Browse our curated catalog and add essentials to get started.</p>
          <Link className="button button-primary" to="/">Explore catalog</Link>
        </div>
      ) : (
        <div className="cart-layout">
          <section className="cart-list">
            {items.map((item) => (
              <article className="cart-item" key={item.product.id}>
                <Link to={`/products/${item.product.id}`} className="cart-thumb-link">
                  <img src={item.product.imageUrl} alt={item.product.name} />
                </Link>
                <div className="cart-item-main">
                  <span className="eyebrow">{item.product.category}</span>
                  <Link to={`/products/${item.product.id}`} className="cart-product-name">{item.product.name}</Link>
                  <div className="cart-price-meta">
                    <span>Unit: {formatPrice(item.product.price)}</span>
                    <strong>Subtotal: {formatPrice(item.subtotal)}</strong>
                  </div>
                  <button
                    type="button"
                    className="remove-button"
                    onClick={() => onRemove(item.product.id)}
                    disabled={loading}
                  >
                    Remove item
                  </button>
                </div>
                <div className="quantity-control" aria-label={`Quantity for ${item.product.name}`}>
                  <button
                    type="button"
                    onClick={() => onChangeQuantity(item.product.id, item.quantity - 1)}
                    aria-label="Decrease quantity"
                    disabled={loading}
                  >
                    −
                  </button>
                  <span>{item.quantity}</span>
                  <button
                    type="button"
                    onClick={() => onChangeQuantity(item.product.id, item.quantity + 1)}
                    aria-label="Increase quantity"
                    disabled={loading || item.quantity >= item.product.stock}
                  >
                    +
                  </button>
                </div>
              </article>
            ))}
          </section>

          <aside className="order-summary">
            <h2>Order summary</h2>
            <div className="shipping-meter">
              <p>
                {remainingForFreeShipping === 0
                  ? 'Complimentary express shipping unlocked!'
                  : `Add ${formatPrice(remainingForFreeShipping)} more for free shipping`}
              </p>
              <div className="meter-track" aria-hidden="true">
                <div className="meter-fill" style={{ width: `${shippingProgress}%` }} />
              </div>
            </div>
            <div className="summary-row"><span>Items ({items.length})</span><strong>{formatPrice(total)}</strong></div>
            <div className="summary-row"><span>Shipping</span><strong>{remainingForFreeShipping === 0 ? 'Free' : 'Calculated at dispatch'}</strong></div>
            <div className="summary-row summary-total"><span>Total</span><strong>{formatPrice(total)}</strong></div>
            <button
              type="button"
              className="button button-primary button-wide"
              onClick={onCheckout}
              disabled={loading}
            >
              {loading ? 'Processing order…' : 'Place order'}
            </button>
            <p className="muted tiny-copy">Stock availability and final totals are verified securely on the server.</p>
          </aside>
        </div>
      )}
    </div>
  );
}
