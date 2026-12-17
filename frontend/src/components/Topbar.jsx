import { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { formatPrice } from '../data/formatters.js';

export default function Topbar({ user, cartCount, cartTotal, onLogout, theme, onToggleTheme }) {
  const navigate = useNavigate();
  const [menuOpen, setMenuOpen] = useState(false);

  const navItems = user?.role === 'admin'
    ? [
        { to: '/admin', label: 'Studio', end: true },
        { to: '/admin?view=orders', label: 'Orders', end: false, matchSearch: '?view=orders' },
        { to: '/', label: 'Storefront', end: true },
      ]
    : [
        { to: '/', label: 'Discover', end: true },
        { to: '/orders', label: 'My Orders', end: true },
        { to: '/cart', label: 'Bag', end: true },
      ];

  function handleMobileNav(path) {
    setMenuOpen(false);
    navigate(path);
  }

  return (
    <header className="topbar">
      <div className="topbar-inner">
        <div className="topbar-left">
          <button
            type="button"
            className="mobile-menu-toggle"
            aria-label={menuOpen ? 'Close menu' : 'Open menu'}
            aria-expanded={menuOpen}
            onClick={() => setMenuOpen((prev) => !prev)}
          >
            <svg viewBox="0 0 24 24" aria-hidden="true">
              {menuOpen ? (
                <path d="M6 6l12 12M18 6L6 18" />
              ) : (
                <path d="M4 7h16M4 12h16M4 17h16" />
              )}
            </svg>
          </button>
          <Link to="/" className="brand" aria-label="KartBazaar home">
            <span className="brand-mark">K</span>
            <span className="brand-name">KartBazaar</span>
          </Link>
        </div>

        <nav className="top-nav" aria-label="Primary navigation">
          {navItems.map((item) => (
            <NavLink
              key={item.label}
              to={item.to}
              end={item.end}
              className={({ isActive }) => {
                if (item.matchSearch) {
                  const hasOrderView = window.location.pathname === '/admin' && window.location.search.includes('view=orders');
                  return `top-nav-link${hasOrderView ? ' active' : ''}`;
                }
                if (item.to === '/admin' && window.location.search.includes('view=orders')) {
                  return 'top-nav-link';
                }
                return `top-nav-link${isActive ? ' active' : ''}`;
              }}
            >
              {item.label}
            </NavLink>
          ))}
        </nav>

        <div className="top-actions">
          <button
            type="button"
            className="icon-button theme-toggle"
            onClick={onToggleTheme}
            aria-label={`Switch to ${theme === 'light' ? 'dark' : 'light'} theme`}
            title={`Switch to ${theme === 'light' ? 'dark' : 'light'} theme`}
          >
            {theme === 'light' ? (
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <path d="M21 12.79A9 9 0 1 1 11.21 3a7 7 0 0 0 9.79 9.79z" />
              </svg>
            ) : (
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <circle cx="12" cy="12" r="4" />
                <path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M4.93 19.07l1.41-1.41M17.66 6.34l1.41-1.41" />
              </svg>
            )}
          </button>

          {user?.role !== 'admin' && (
            <Link
              className="cart-pill"
              to="/cart"
              aria-label={`Shopping bag, ${cartCount} ${cartCount === 1 ? 'item' : 'items'}`}
            >
              <svg aria-hidden="true" viewBox="0 0 24 24" focusable="false">
                <path d="M6 7h12l-1 13H7L6 7z" />
                <path d="M9 7V5a3 3 0 0 1 6 0v2" />
              </svg>
              <span className="cart-pill-label">
                {cartCount > 0 ? formatPrice(cartTotal || 0) : 'Bag'}
              </span>
              <span className="cart-count">{cartCount}</span>
            </Link>
          )}

          <button
            type="button"
            className="user-menu"
            onClick={() => (user ? onLogout() : navigate('/login'))}
            title={user ? 'Sign out' : 'Sign in'}
          >
            <span className="avatar">{user?.name?.charAt(0) || 'G'}</span>
            <span className="user-label">
              <strong>{user?.name || 'Sign in'}</strong>
              <small>{user ? `${user.role} · Sign out` : 'Account'}</small>
            </span>
          </button>
        </div>
      </div>

      {menuOpen && (
        <div className="mobile-drawer" role="dialog" aria-label="Mobile navigation">
          <div className="mobile-drawer-links">
            {navItems.map((item) => (
              <button
                type="button"
                key={item.label}
                className="mobile-drawer-link"
                onClick={() => handleMobileNav(item.to)}
              >
                {item.label}
              </button>
            ))}
          </div>
          <div className="mobile-drawer-footer">
            {user ? (
              <button type="button" className="button button-outline button-wide" onClick={() => { setMenuOpen(false); onLogout(); }}>
                Sign out ({user.name})
              </button>
            ) : (
              <button type="button" className="button button-primary button-wide" onClick={() => handleMobileNav('/login')}>
                Sign in or Register
              </button>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
