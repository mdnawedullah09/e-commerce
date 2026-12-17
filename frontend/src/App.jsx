import { useCallback, useEffect, useState } from 'react';
import { Navigate, Route, Routes, useNavigate } from 'react-router-dom';
import AppShell from './components/AppShell.jsx';
import AdminPage from './pages/AdminPage.jsx';
import { LoginPage, RegisterPage } from './pages/AuthPages.jsx';
import CartPage from './pages/CartPage.jsx';
import OrdersPage from './pages/OrdersPage.jsx';
import ProductDetailsPage from './pages/ProductDetailsPage.jsx';
import ProductsPage from './pages/ProductsPage.jsx';
import { addCartItem, getCart, removeCartItem, updateCartItem } from './services/cartService.js';
import { getApiErrorMessage } from './services/api.js';
import { loginUser, registerUser } from './services/authService.js';
import { getAllOrders, getCustomerOrders, placeOrder, updateOrderStatus } from './services/orderService.js';
import { createProduct, deleteProduct, getProducts, importFakeStoreProducts, updateProduct } from './services/productService.js';

const emptyCart = { items: [], totalPrice: 0 };

export default function App() {
  const navigate = useNavigate();
  const [theme, setTheme] = useState(() => localStorage.getItem('kb-theme') || 'light');
  // Keep the verified account and JWT in localStorage between browser visits.
  const [user, setUser] = useState(() => {
    const token = localStorage.getItem('copper-token');
    return token ? JSON.parse(localStorage.getItem('copper-user') || 'null') : null;
  });
  const [products, setProducts] = useState([]);
  const [productsLoading, setProductsLoading] = useState(true);
  const [productsError, setProductsError] = useState('');
  const [cart, setCart] = useState(emptyCart);
  const [cartLoading, setCartLoading] = useState(false);
  const [cartError, setCartError] = useState('');
  const [checkoutError, setCheckoutError] = useState('');
  const [orders, setOrders] = useState([]);
  const [ordersLoading, setOrdersLoading] = useState(false);
  const [ordersError, setOrdersError] = useState('');

  const loadProducts = useCallback(async (filters = {}) => {
    setProductsLoading(true);
    setProductsError('');
    try {
      const result = await getProducts(filters);
      setProducts(result.products);
    } catch (error) {
      setProductsError(getApiErrorMessage(error, 'Could not load products.'));
    } finally {
      setProductsLoading(false);
    }
  }, []);

  const loadCart = useCallback(async () => {
    setCartLoading(true);
    setCartError('');
    try {
      setCart(await getCart());
    } catch (error) {
      setCartError(getApiErrorMessage(error, 'Could not load your cart.'));
    } finally {
      setCartLoading(false);
    }
  }, []);

  const loadOrders = useCallback(async () => {
    if (!user) return;
    setOrdersLoading(true);
    setOrdersError('');
    try {
      const result = user.role === 'admin' ? await getAllOrders() : await getCustomerOrders();
      setOrders(result);
    } catch (error) {
      setOrdersError(getApiErrorMessage(error, 'Could not load orders.'));
    } finally {
      setOrdersLoading(false);
    }
  }, [user]);

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    localStorage.setItem('kb-theme', theme);
  }, [theme]);

  const toggleTheme = useCallback(() => {
    setTheme((current) => (current === 'light' ? 'dark' : 'light'));
  }, []);

  useEffect(() => {
    loadProducts();
  }, [loadProducts]);

  // Load role-specific server data after a customer or admin signs in.
  useEffect(() => {
    if (user?.role === 'customer') loadCart();
    else {
      setCart(emptyCart);
      setCartError('');
    }
    if (user) {
      loadOrders();
      if (user.role === 'admin') loadProducts();
    }
    else {
      setOrders([]);
      setOrdersError('');
    }
  }, [user, loadCart, loadOrders, loadProducts]);

  function completeAuth(result, expectedRole) {
    if (!result.token || result.user?.role !== expectedRole) {
      throw new Error('The server returned an incomplete sign-in response.');
    }
    localStorage.setItem('copper-token', result.token);
    localStorage.setItem('copper-user', JSON.stringify(result.user));
    setUser(result.user);
    navigate(result.user.role === 'admin' ? '/admin' : '/', { replace: true });
    return result.user;
  }

  async function loginAccount(credentials, role) {
    const result = await loginUser({ ...credentials, role });
    return completeAuth(result, role);
  }

  async function registerAccount(details) {
    const result = await registerUser(details);
    return completeAuth(result, 'customer');
  }

  function logout() {
    localStorage.removeItem('copper-token');
    localStorage.removeItem('copper-user');
    setUser(null);
    navigate('/');
  }

  async function addToCart(productId) {
    if (user?.role !== 'customer') {
      window.alert(user ? 'Only customer accounts can use the shopping cart.' : 'Please sign in as a customer to add items to your cart.');
      if (!user) navigate('/login');
      return;
    }

    setCartLoading(true);
    try {
      setCart(await addCartItem(productId, 1));
      setCartError('');
    } catch (error) {
      window.alert(getApiErrorMessage(error, 'Could not add this item to your cart.'));
      await loadProducts();
    } finally {
      setCartLoading(false);
    }
  }

  async function changeCartQuantity(productId, quantity) {
    setCartLoading(true);
    try {
      const updatedCart = quantity < 1
        ? await removeCartItem(productId)
        : await updateCartItem(productId, quantity);
      setCart(updatedCart);
      setCartError('');
    } catch (error) {
      window.alert(getApiErrorMessage(error, 'Could not update your cart.'));
      await loadCart();
    } finally {
      setCartLoading(false);
    }
  }

  async function removeFromCart(productId) {
    setCartLoading(true);
    try {
      setCart(await removeCartItem(productId));
      setCartError('');
    } catch (error) {
      window.alert(getApiErrorMessage(error, 'Could not remove this item.'));
      await loadCart();
    } finally {
      setCartLoading(false);
    }
  }

  async function checkout() {
    setCartLoading(true);
    setCheckoutError('');
    try {
      await placeOrder();
      await loadCart();
      await loadOrders();
      await loadProducts();
      navigate('/orders');
    } catch (error) {
      setCheckoutError(getApiErrorMessage(error, 'Could not place your order.'));
      await loadCart();
      await loadProducts();
    } finally {
      setCartLoading(false);
    }
  }

  async function saveProduct(productId, product) {
    const savedProduct = productId
      ? await updateProduct(productId, product)
      : await createProduct(product);
    setProducts((current) => productId
      ? current.map((item) => item.id === productId ? savedProduct : item)
      : [savedProduct, ...current]);
  }

  async function removeProduct(productId) {
    await deleteProduct(productId);
    setProducts((current) => current.filter((product) => product.id !== productId));
  }

  async function importProductsFromFakeStore() {
    const result = await importFakeStoreProducts();
    await loadProducts();
    return result;
  }

  async function changeOrderStatus(orderId, orderStatus) {
    const updatedOrder = await updateOrderStatus(orderId, orderStatus);
    setOrders((current) => current.map((order) => order._id === orderId
      ? { ...order, ...updatedOrder, customerId: order.customerId }
      : order));
  }

  const cartCount = cart.items.reduce((total, item) => total + item.quantity, 0);
  const cartTotal = cart.totalPrice || 0;

  return (
    <Routes>
      <Route element={<AppShell user={user} cartCount={cartCount} cartTotal={cartTotal} onLogout={logout} theme={theme} onToggleTheme={toggleTheme} />}>
        <Route path="/" element={<ProductsPage products={products} loading={productsLoading} error={productsError} onSearch={loadProducts} onAdd={addToCart} />} />
        <Route path="/products/:productId" element={<ProductDetailsPage onAdd={addToCart} />} />
        <Route path="/cart" element={user?.role === 'customer'
          ? <CartPage cart={cart} loading={cartLoading} error={cartError} checkoutError={checkoutError} onChangeQuantity={changeCartQuantity} onRemove={removeFromCart} onCheckout={checkout} onRetry={loadCart} />
          : <Navigate to="/login" replace />} />
        <Route path="/orders" element={user?.role === 'customer'
          ? <OrdersPage orders={orders} loading={ordersLoading} error={ordersError} onRetry={loadOrders} />
          : user?.role === 'admin' ? <Navigate to="/admin?view=orders" replace /> : <Navigate to="/login" replace />} />
        <Route path="/admin" element={user?.role === 'admin'
          ? <AdminPage
            user={user}
            products={products}
            orders={orders}
            productsLoading={productsLoading}
            productsError={productsError}
            ordersLoading={ordersLoading}
            ordersError={ordersError}
            onSaveProduct={saveProduct}
            onDeleteProduct={removeProduct}
            onReloadProducts={loadProducts}
            onReloadOrders={loadOrders}
            onImportProducts={importProductsFromFakeStore}
            onUpdateOrderStatus={changeOrderStatus}
          />
          : <Navigate to="/login" replace />} />
      </Route>
      <Route path="/login" element={<LoginPage onLogin={loginAccount} theme={theme} onToggleTheme={toggleTheme} />} />
      <Route path="/admin/login" element={<LoginPage role="admin" onLogin={loginAccount} theme={theme} onToggleTheme={toggleTheme} />} />
      <Route path="/register" element={<RegisterPage onRegister={registerAccount} theme={theme} onToggleTheme={toggleTheme} />} />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
