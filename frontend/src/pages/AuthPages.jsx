import { useState } from 'react';
import { Link } from 'react-router-dom';
import { getApiErrorMessage } from '../services/api.js';

function AuthFrame({ children, title, subtitle, eyebrow = 'KARTBAZAAR', theme, onToggleTheme }) {
  return (
    <main className="auth-split">
      <section className="auth-showcase">
        <div className="auth-showcase-top">
          <Link to="/" className="brand auth-brand-light">
            <span className="brand-mark">K</span>
            <span className="brand-name">KartBazaar</span>
          </Link>
          {onToggleTheme && (
            <button
              type="button"
              className="auth-theme-btn"
              onClick={onToggleTheme}
              aria-label={`Switch to ${theme === 'light' ? 'dark' : 'light'} theme`}
            >
              {theme === 'light' ? 'Dark mode' : 'Light mode'}
            </button>
          )}
        </div>
        <div className="auth-showcase-body">
          <p className="auth-showcase-eyebrow">CURATED COMMERCE</p>
          <h2>Everyday objects, thoughtfully brought together.</h2>
          <p>
            Sign in to sync your shopping bag across sessions, track live order fulfillment, and manage deliveries seamlessly.
          </p>
          <ul className="auth-highlights">
            <li>Real-time stock validation at checkout</li>
            <li>Complimentary delivery on orders over ₹1,000</li>
            <li>Instant order status updates</li>
          </ul>
        </div>
        <p className="auth-showcase-foot">India&apos;s Curated Everyday Store</p>
      </section>

      <section className="auth-form-pane">
        <div className="auth-card">
          <p className="eyebrow">{eyebrow}</p>
          <h1>{title}</h1>
          <p className="muted auth-subtitle">{subtitle}</p>
          {children}
        </div>
      </section>
    </main>
  );
}

export function LoginPage({ onLogin, role = 'customer', theme, onToggleTheme }) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  async function handleSubmit(event) {
    event.preventDefault();
    setError('');
    setLoading(true);
    try {
      await onLogin({ email, password }, role);
    } catch (requestError) {
      setError(getApiErrorMessage(requestError, 'Could not sign in.'));
    } finally {
      setLoading(false);
    }
  }

  return (
    <AuthFrame
      eyebrow={role === 'admin' ? 'ADMINISTRATOR PORTAL' : 'CUSTOMER SIGN IN'}
      title={role === 'admin' ? 'Admin Studio Sign in' : 'Welcome back'}
      subtitle={role === 'admin' ? 'Sign in with your provisioned administrator account.' : 'Enter your credentials to access your bag and orders.'}
      theme={theme}
      onToggleTheme={onToggleTheme}
    >
      <form className="auth-form" onSubmit={handleSubmit}>
        <label>
          Email address
          <input
            type="email"
            placeholder="you@example.com"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            required
          />
        </label>
        <label>
          Password
          <div className="password-input-wrap">
            <input
              type={showPassword ? 'text' : 'password'}
              placeholder="Enter your password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              required
            />
            <button
              type="button"
              className="password-toggle"
              onClick={() => setShowPassword((prev) => !prev)}
            >
              {showPassword ? 'Hide' : 'Show'}
            </button>
          </div>
        </label>
        {error && <p className="form-error" role="alert">{error}</p>}
        <button className="button button-primary button-wide" disabled={loading}>
          {loading ? 'Signing in…' : 'Sign in'}
        </button>
      </form>
      {role === 'admin' ? (
        <p className="auth-switch">
          <Link to="/login">Customer sign in</Link>
          <br />
          Admin accounts must be provisioned by a system administrator.
        </p>
      ) : (
        <>
          <p className="auth-switch">New to KartBazaar? <Link to="/register">Create an account</Link></p>
          <p className="auth-switch"><Link to="/admin/login">Administrator sign in</Link></p>
        </>
      )}
    </AuthFrame>
  );
}

export function RegisterPage({ onRegister, theme, onToggleTheme }) {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  async function handleSubmit(event) {
    event.preventDefault();
    setError('');
    setLoading(true);
    try {
      await onRegister({ name, email, password });
    } catch (requestError) {
      setError(getApiErrorMessage(requestError, 'Could not create your account.'));
    } finally {
      setLoading(false);
    }
  }

  return (
    <AuthFrame
      eyebrow="NEW ACCOUNT"
      title="Create your account"
      subtitle="Join KartBazaar for curated essentials and seamless checkout."
      theme={theme}
      onToggleTheme={onToggleTheme}
    >
      <form className="auth-form" onSubmit={handleSubmit}>
        <label>
          Full name
          <input
            value={name}
            onChange={(event) => setName(event.target.value)}
            placeholder="Your name"
            required
          />
        </label>
        <label>
          Email address
          <input
            type="email"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            placeholder="you@example.com"
            required
          />
        </label>
        <label>
          Password
          <div className="password-input-wrap">
            <input
              type={showPassword ? 'text' : 'password'}
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              placeholder="At least 8 characters"
              minLength="8"
              required
            />
            <button
              type="button"
              className="password-toggle"
              onClick={() => setShowPassword((prev) => !prev)}
            >
              {showPassword ? 'Hide' : 'Show'}
            </button>
          </div>
        </label>
        {error && <p className="form-error" role="alert">{error}</p>}
        <button className="button button-primary button-wide" disabled={loading}>
          {loading ? 'Creating account…' : 'Create account'}
        </button>
      </form>
      <p className="auth-switch">Already have an account? <Link to="/login">Sign in</Link></p>
      <p className="auth-switch"><Link to="/admin/login">Administrator sign in</Link></p>
    </AuthFrame>
  );
}
