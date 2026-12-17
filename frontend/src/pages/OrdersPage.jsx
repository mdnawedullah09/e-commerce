import { Link } from 'react-router-dom';
import StatusBadge from '../components/StatusBadge.jsx';
import { formatPrice } from '../data/formatters.js';

function orderDate(order) {
  return order.createdAt ? new Date(order.createdAt).toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  }) : 'Recently placed';
}

export default function OrdersPage({ orders, loading, error, onRetry }) {
  const totalSpent = orders.reduce((sum, order) => sum + (order.totalAmount || 0), 0);
  const activeCount = orders.filter((order) => !['Delivered', 'Cancelled'].includes(order.orderStatus)).length;

  return (
    <div className="page-wrap">
      <section className="page-title">
        <div>
          <p className="eyebrow">ORDER HISTORY</p>
          <h1>My orders</h1>
        </div>
        <span className="muted">Track your purchases and delivery updates.</span>
      </section>

      {orders.length > 0 && (
        <section className="orders-summary-strip">
          <div className="summary-tile">
            <span className="eyebrow">TOTAL ORDERS</span>
            <strong>{orders.length}</strong>
          </div>
          <div className="summary-tile">
            <span className="eyebrow">ACTIVE DELIVERIES</span>
            <strong>{activeCount}</strong>
          </div>
          <div className="summary-tile">
            <span className="eyebrow">TOTAL SPENT</span>
            <strong>{formatPrice(totalSpent)}</strong>
          </div>
        </section>
      )}

      {error && <div className="api-error" role="alert">{error}</div>}
      {loading ? (
        <div className="empty-state"><p>Loading your orders…</p></div>
      ) : error && orders.length === 0 ? (
        <div className="empty-state">
          <h2>Could not load your orders</h2>
          <button type="button" className="button button-outline" onClick={onRetry}>Try again</button>
        </div>
      ) : orders.length === 0 ? (
        <div className="empty-state">
          <span className="empty-icon">▤</span>
          <h2>No orders placed yet</h2>
          <p>When you place an order, you can track its progress right here.</p>
          <Link to="/" className="button button-primary">Start shopping</Link>
        </div>
      ) : (
        <section className="orders-list">
          {orders.map((order) => (
            <article className="customer-order-card" key={order._id}>
              <div className="customer-order-top">
                <div className="order-id-block">
                  <span className="eyebrow">ORDER #{order._id.slice(-6).toUpperCase()}</span>
                  <p>Placed on {orderDate(order)}</p>
                </div>
                <div className="order-status-block">
                  <StatusBadge status={order.orderStatus} />
                  <strong className="order-amount">{formatPrice(order.totalAmount)}</strong>
                </div>
              </div>
              <div className="order-items-pills">
                {(order.orderItems || []).map((item, idx) => (
                  <span className="order-item-chip" key={`${order._id}-${idx}`}>
                    {item.name} <strong>× {item.quantity}</strong>
                  </span>
                ))}
              </div>
            </article>
          ))}
        </section>
      )}
    </div>
  );
}
