import { Link, Outlet } from 'react-router-dom';
import Topbar from './Topbar.jsx';

export default function AppShell({ user, cartCount, cartTotal, onLogout, theme, onToggleTheme }) {
  return (
    <div className="app-shell">
      <div className="promo-strip">
        <span>Complimentary express shipping on orders over ₹1,000</span>
        <span className="promo-dot" aria-hidden="true">•</span>
        <span>Curated essentials across tech, apparel &amp; home</span>
      </div>
      <Topbar
        user={user}
        cartCount={cartCount}
        cartTotal={cartTotal}
        onLogout={onLogout}
        theme={theme}
        onToggleTheme={onToggleTheme}
      />
      <main className="main-content">
        <Outlet />
      </main>
      <footer className="store-footer">
        <div className="footer-inner">
          <div className="footer-brand-col">
            <Link to="/" className="brand footer-logo">
              <span className="brand-mark">K</span>
              <span className="brand-name">KartBazaar</span>
            </Link>
            <p className="footer-tagline">
              Thoughtfully sourced everyday objects, reliable tech, and wardrobe staples delivered across India.
            </p>
          </div>
          <div className="footer-links-col">
            <h3>Explore</h3>
            <Link to="/">Catalog</Link>
            <Link to="/cart">Shopping Bag</Link>
            <Link to="/orders">Order History</Link>
          </div>
          <div className="footer-links-col">
            <h3>Account</h3>
            {user ? (
              <>
                <span className="footer-meta">Signed in as {user.name}</span>
                {user.role === 'admin' && <Link to="/admin">Admin Studio</Link>}
                <button type="button" className="footer-action" onClick={onLogout}>Sign out</button>
              </>
            ) : (
              <>
                <Link to="/login">Customer Sign in</Link>
                <Link to="/register">Create Account</Link>
                <Link to="/admin/login">Administrator Portal</Link>
              </>
            )}
          </div>
        </div>
        <div className="footer-bottom">
          <span>© {new Date().getFullYear()} KartBazaar. All rights reserved.</span>
          <span>India&apos;s Curated Everyday Store</span>
        </div>
      </footer>
    </div>
  );
}
