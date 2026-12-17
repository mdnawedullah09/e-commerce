import { useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import StatusBadge from '../components/StatusBadge.jsx';
import { formatPrice } from '../data/formatters.js';
import { getApiErrorMessage } from '../services/api.js';

const blankProduct = { name: '', category: '', price: '', stock: '', description: '', imageUrl: '' };

function StatCard({ label, value, note, tone = 'primary' }) {
  return (
    <article className={`stat-card stat-tone-${tone}`}>
      <span className="stat-label">{label}</span>
      <strong className="stat-value">{value}</strong>
      <span className="stat-note">{note}</span>
    </article>
  );
}

function orderCustomer(order) {
  return order.customerId?.name || 'Customer';
}

function orderProducts(order) {
  return (order.orderItems || []).map((item) => `${item.name} × ${item.quantity}`).join(', ');
}

function orderDate(order) {
  return order.createdAt ? new Date(order.createdAt).toLocaleDateString('en-IN') : 'Recently placed';
}

export default function AdminPage({
  user,
  products,
  orders,
  productsLoading,
  productsError,
  ordersLoading,
  ordersError,
  onSaveProduct,
  onDeleteProduct,
  onReloadProducts,
  onReloadOrders,
  onImportProducts,
  onUpdateOrderStatus,
}) {
  const [searchParams, setSearchParams] = useSearchParams();
  const [form, setForm] = useState(blankProduct);
  const [editingId, setEditingId] = useState(null);
  const [showForm, setShowForm] = useState(false);
  const [formError, setFormError] = useState('');
  const [saving, setSaving] = useState(false);
  const [importing, setImporting] = useState(false);
  const [importMessage, setImportMessage] = useState('');
  const [importError, setImportError] = useState('');
  const [catalogFilter, setCatalogFilter] = useState('');

  const viewParam = searchParams.get('view');
  const activeView = viewParam === 'orders' ? 'orders' : viewParam === 'catalog' ? 'catalog' : 'dashboard';
  const pendingCount = orders.filter((order) => order.orderStatus === 'Pending').length;
  const revenue = orders.reduce((total, order) => total + (order.totalAmount || 0), 0);
  const lowStock = products.filter((product) => product.stock < 5);

  const filteredCatalog = useMemo(() => {
    const query = catalogFilter.trim().toLowerCase();
    if (!query) return products;
    return products.filter(
      (p) => p.name.toLowerCase().includes(query) || p.category.toLowerCase().includes(query),
    );
  }, [products, catalogFilter]);

  function openForm(product = null) {
    setEditingId(product?.id || null);
    setForm(product ? { ...product, price: String(product.price), stock: String(product.stock) } : blankProduct);
    setFormError('');
    setShowForm(true);
  }

  async function saveProduct(event) {
    event.preventDefault();
    const price = Number(form.price);
    const stock = Number(form.stock);
    if (!form.name.trim() || !form.category.trim() || !form.description.trim() || !form.imageUrl.trim()
      || !Number.isFinite(price) || price < 0 || !Number.isInteger(stock) || stock < 0) {
      setFormError('Enter all product details, a valid price, and a whole-number stock amount.');
      return;
    }

    setSaving(true);
    setFormError('');
    try {
      await onSaveProduct(editingId, {
        name: form.name.trim(),
        category: form.category.trim(),
        description: form.description.trim(),
        price,
        stock,
        imageUrl: form.imageUrl.trim(),
      });
      setShowForm(false);
      setForm(blankProduct);
      setEditingId(null);
    } catch (requestError) {
      setFormError(getApiErrorMessage(requestError, 'Could not save this product.'));
    } finally {
      setSaving(false);
    }
  }

  async function deleteProduct(productId) {
    if (!window.confirm('Delete this product from the catalog?')) return;
    try {
      await onDeleteProduct(productId);
    } catch (requestError) {
      window.alert(getApiErrorMessage(requestError, 'Could not delete this product.'));
    }
  }

  async function importProducts() {
    setImporting(true);
    setImportMessage('');
    setImportError('');
    try {
      const result = await onImportProducts();
      setImportMessage(`Imported ${result.imported} Fake Store products.`);
    } catch (requestError) {
      setImportError(getApiErrorMessage(requestError, 'Could not import Fake Store products.'));
    } finally {
      setImporting(false);
    }
  }

  async function changeStatus(orderId, orderStatus) {
    try {
      await onUpdateOrderStatus(orderId, orderStatus);
    } catch (requestError) {
      window.alert(getApiErrorMessage(requestError, 'Could not update this order.'));
      onReloadOrders();
    }
  }

  return (
    <div className="page-wrap admin-page">
      <section className="admin-studio-header">
        <div>
          <span className="eyebrow">ADMIN STUDIO</span>
          <h1>Welcome back, {user.name}</h1>
          <p className="muted">Monitor live store orders, manage product inventory, and sync sample stock.</p>
        </div>
        <div className="admin-header-actions">
          <button type="button" className="button button-outline" onClick={importProducts} disabled={importing}>
            {importing ? 'Importing…' : '↓ Import Fake Store'}
          </button>
          <button type="button" className="button button-primary" onClick={() => openForm()}>
            + Add product
          </button>
        </div>
      </section>

      <section className="stats-grid">
        <StatCard label="TOTAL REVENUE" value={formatPrice(revenue)} note="Across loaded orders" tone="primary" />
        <StatCard label="TOTAL ORDERS" value={orders.length} note="Customer checkouts" tone="accent" />
        <StatCard label="CATALOG ITEMS" value={products.length} note="Active store listings" tone="primary" />
        <StatCard label="PENDING ORDERS" value={pendingCount} note="Awaiting dispatch" tone={pendingCount > 0 ? 'warn' : 'primary'} />
      </section>

      <div className="studio-toolbar">
        <div className="segmented-tabs" role="tablist" aria-label="Admin workspace views">
          <button
            type="button"
            role="tab"
            aria-selected={activeView === 'dashboard'}
            className={`seg-tab${activeView === 'dashboard' ? ' active' : ''}`}
            onClick={() => setSearchParams({})}
          >
            Overview
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeView === 'orders'}
            className={`seg-tab${activeView === 'orders' ? ' active' : ''}`}
            onClick={() => setSearchParams({ view: 'orders' })}
          >
            Orders ({orders.length})
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeView === 'catalog'}
            className={`seg-tab${activeView === 'catalog' ? ' active' : ''}`}
            onClick={() => setSearchParams({ view: 'catalog' })}
          >
            Catalog ({products.length})
          </button>
        </div>

        <button
          type="button"
          className="button button-outline button-small"
          onClick={() => { onReloadProducts(); onReloadOrders(); }}
        >
          ↻ Refresh data
        </button>
      </div>

      {importMessage && <p className="success-message" role="status">{importMessage}</p>}
      {importError && <div className="api-error" role="alert">{importError}</div>}

      {activeView === 'orders' ? (
        <section className="panel" id="recent-orders">
          <div className="panel-heading">
            <div>
              <p className="eyebrow">FULFILLMENT</p>
              <h2>All customer orders</h2>
            </div>
            <button type="button" className="panel-link" onClick={onReloadOrders}>Refresh</button>
          </div>
          {ordersError && <div className="api-error" role="alert">{ordersError}</div>}
          {ordersLoading ? <p className="panel-message">Loading orders…</p> : (
            <div className="table-scroll">
              <table>
                <thead>
                  <tr>
                    <th>ORDER</th>
                    <th>CUSTOMER</th>
                    <th>ITEMS</th>
                    <th>AMOUNT</th>
                    <th>DATE</th>
                    <th>CURRENT</th>
                    <th>UPDATE STATUS</th>
                  </tr>
                </thead>
                <tbody>
                  {orders.map((order) => (
                    <tr key={order._id}>
                      <td className="mono-cell">#{order._id.slice(-6).toUpperCase()}</td>
                      <td>{orderCustomer(order)}</td>
                      <td>{orderProducts(order)}</td>
                      <td className="mono-cell">{formatPrice(order.totalAmount)}</td>
                      <td>{orderDate(order)}</td>
                      <td><StatusBadge status={order.orderStatus} /></td>
                      <td>
                        <select
                          className="table-select"
                          value={order.orderStatus}
                          aria-label={`Order ${order._id.slice(-6)} status`}
                          onChange={(event) => changeStatus(order._id, event.target.value)}
                        >
                          <option>Pending</option>
                          <option>Processing</option>
                          <option>Shipped</option>
                          <option>Delivered</option>
                          <option>Cancelled</option>
                        </select>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      ) : activeView === 'dashboard' ? (
        <div className="admin-panels">
          <section className="panel" id="recent-orders">
            <div className="panel-heading">
              <div>
                <h2>Recent Orders</h2>
                <p>Latest customer purchases.</p>
              </div>
              <button type="button" className="panel-link" onClick={() => setSearchParams({ view: 'orders' })}>View all →</button>
            </div>
            {ordersError && <div className="api-error" role="alert">{ordersError}</div>}
            {ordersLoading ? <p className="panel-message">Loading orders…</p> : (
              <div className="table-scroll">
                <table>
                  <thead>
                    <tr>
                      <th>ORDER</th>
                      <th>CUSTOMER</th>
                      <th>ITEMS</th>
                      <th>AMOUNT</th>
                      <th>STATUS</th>
                    </tr>
                  </thead>
                  <tbody>
                    {orders.slice(0, 5).map((order) => (
                      <tr key={order._id}>
                        <td className="mono-cell">#{order._id.slice(-6).toUpperCase()}</td>
                        <td>{orderCustomer(order)}</td>
                        <td>{orderProducts(order)}</td>
                        <td className="mono-cell">{formatPrice(order.totalAmount)}</td>
                        <td>
                          <select
                            className="table-select"
                            value={order.orderStatus}
                            aria-label={`Order ${order._id.slice(-6)} status`}
                            onChange={(event) => changeStatus(order._id, event.target.value)}
                          >
                            <option>Pending</option>
                            <option>Processing</option>
                            <option>Shipped</option>
                            <option>Delivered</option>
                            <option>Cancelled</option>
                          </select>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>

          <section className="panel" id="inventory">
            <div className="panel-heading">
              <div>
                <h2>Inventory Health</h2>
                <p>{lowStock.length ? `${lowStock.length} items below 5 units.` : 'All stocked items look healthy.'}</p>
              </div>
              <button type="button" className="panel-link" onClick={() => setSearchParams({ view: 'catalog' })}>Manage catalog →</button>
            </div>
            {productsError && <div className="api-error" role="alert">{productsError}</div>}
            {productsLoading ? <p className="panel-message">Loading inventory…</p> : (
              <div className="table-scroll">
                <table>
                  <thead>
                    <tr>
                      <th>PRODUCT</th>
                      <th>CATEGORY</th>
                      <th>STOCK</th>
                      <th>LEVEL</th>
                    </tr>
                  </thead>
                  <tbody>
                    {(lowStock.length ? lowStock : products.slice(0, 5)).map((product) => (
                      <tr key={product.id}>
                        <td>{product.name}</td>
                        <td>{product.category}</td>
                        <td className="mono-cell">{product.stock}</td>
                        <td>
                          <span className={`stock-badge ${product.stock < 5 ? 'stock-low' : 'stock-medium'}`}>
                            {product.stock < 5 ? 'Low' : 'Healthy'}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </div>
      ) : null}

      {(activeView === 'catalog' || activeView === 'dashboard') && (
        <section className="panel product-admin-panel" id="manage-products">
          <div className="panel-heading">
            <div>
              <p className="eyebrow">CATALOG</p>
              <h2>Manage products</h2>
            </div>
            <div className="catalog-admin-tools">
              <input
                type="search"
                className="admin-search-input"
                placeholder="Filter products..."
                value={catalogFilter}
                onChange={(event) => setCatalogFilter(event.target.value)}
                aria-label="Filter catalog products"
              />
              <button type="button" className="button button-primary button-small" onClick={() => openForm()}>+ Add product</button>
            </div>
          </div>
          {productsError && <div className="api-error" role="alert">{productsError}</div>}
          {productsLoading ? <p className="panel-message">Loading products…</p> : (
            <div className="table-scroll">
              <table>
                <thead>
                  <tr>
                    <th>PRODUCT</th>
                    <th>CATEGORY</th>
                    <th>PRICE</th>
                    <th>STOCK</th>
                    <th>ACTIONS</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredCatalog.map((product) => (
                    <tr key={product.id}>
                      <td>
                        <div className="admin-product-cell">
                          <img src={product.imageUrl} alt="" />
                          <span>{product.name}</span>
                        </div>
                      </td>
                      <td>{product.category}</td>
                      <td className="mono-cell">{formatPrice(product.price)}</td>
                      <td className="mono-cell">{product.stock}</td>
                      <td>
                        <div className="row-actions">
                          <button type="button" onClick={() => openForm(product)}>Edit</button>
                          <button type="button" className="delete-action" onClick={() => deleteProduct(product.id)}>Delete</button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      )}

      {showForm && (
        <div className="modal-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) setShowForm(false); }}>
          <section className="product-modal" role="dialog" aria-modal="true" aria-labelledby="product-form-title">
            <div className="panel-heading">
              <div>
                <p className="eyebrow">CATALOG EDITOR</p>
                <h2 id="product-form-title">{editingId ? 'Edit product' : 'Add a new product'}</h2>
              </div>
              <button type="button" className="close-button" onClick={() => setShowForm(false)} aria-label="Close">×</button>
            </div>
            <form className="product-form" onSubmit={saveProduct}>
              <label>Product name<input value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} required /></label>
              <div className="form-two-columns">
                <label>Category<input value={form.category} onChange={(event) => setForm({ ...form, category: event.target.value })} placeholder="Electronics" required /></label>
                <label>Price (₹)<input type="number" min="0" step="0.01" value={form.price} onChange={(event) => setForm({ ...form, price: event.target.value })} required /></label>
              </div>
              <label>Stock quantity<input type="number" min="0" step="1" value={form.stock} onChange={(event) => setForm({ ...form, stock: event.target.value })} required /></label>
              <label>Image URL<input type="url" value={form.imageUrl} onChange={(event) => setForm({ ...form, imageUrl: event.target.value })} placeholder="https://example.com/image.jpg" required /></label>
              <label>Description<textarea rows="3" value={form.description} onChange={(event) => setForm({ ...form, description: event.target.value })} required /></label>
              {formError && <p className="form-error" role="alert">{formError}</p>}
              <div className="modal-actions">
                <button type="button" className="button button-outline" onClick={() => setShowForm(false)}>Cancel</button>
                <button className="button button-primary" disabled={saving}>{saving ? 'Saving…' : editingId ? 'Save changes' : 'Add product'}</button>
              </div>
            </form>
          </section>
        </div>
      )}
    </div>
  );
}
