import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import ProductCard from '../components/ProductCard.jsx';
import { formatPrice } from '../data/formatters.js';

export default function ProductsPage({ products, loading, error, onSearch, onAdd }) {
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('All');
  const [minPrice, setMinPrice] = useState('');
  const [maxPrice, setMaxPrice] = useState('');
  const [sortBy, setSortBy] = useState('featured');
  const [knownCategories, setKnownCategories] = useState([]);

  useEffect(() => {
    if (products.length === 0) return;
    setKnownCategories((prev) => {
      const merged = new Set([...prev, ...products.map((p) => p.category).filter(Boolean)]);
      return Array.from(merged);
    });
  }, [products]);

  const categories = ['All', ...knownCategories];

  const sortedProducts = useMemo(() => {
    const list = [...products];
    if (sortBy === 'price-asc') return list.sort((a, b) => a.price - b.price);
    if (sortBy === 'price-desc') return list.sort((a, b) => b.price - a.price);
    if (sortBy === 'name-asc') return list.sort((a, b) => a.name.localeCompare(b.name));
    return list;
  }, [products, sortBy]);

  const spotlightProduct = products[0];

  function runSearch(nextFilters) {
    onSearch({
      search: nextFilters.search,
      category: nextFilters.category === 'All' ? '' : nextFilters.category,
      minPrice: nextFilters.minPrice,
      maxPrice: nextFilters.maxPrice,
    });
  }

  function applyFilters(event) {
    event.preventDefault();
    runSearch({ search, category, minPrice, maxPrice });
  }

  function selectCategory(nextCategory) {
    setCategory(nextCategory);
    runSearch({ search, category: nextCategory, minPrice, maxPrice });
  }

  function resetFilters() {
    setSearch('');
    setCategory('All');
    setMinPrice('');
    setMaxPrice('');
    setSortBy('featured');
    onSearch({});
  }

  return (
    <div className="page-wrap">
      <section className="hero-showcase">
        <div className="hero-copy">
          <span className="hero-pill">CURATED EVERYDAY STORE</span>
          <h1>Thoughtful essentials for work, home, and beyond.</h1>
          <p className="hero-subtitle">
            Explore handpicked electronics, wardrobe staples, and everyday objects with transparent pricing and live stock tracking.
          </p>
          <div className="hero-actions">
            <a href="#catalog" className="button button-primary">Browse catalog</a>
            <Link to="/cart" className="button button-outline">Open shopping bag</Link>
          </div>
        </div>

        <div className="hero-bento">
          <div className="bento-metrics">
            <div className="bento-stat">
              <span className="bento-label">LIVE ITEMS</span>
              <strong>{products.length}</strong>
            </div>
            <div className="bento-stat">
              <span className="bento-label">CATEGORIES</span>
              <strong>{Math.max(knownCategories.length, 1)}</strong>
            </div>
          </div>
          {spotlightProduct ? (
            <Link to={`/products/${spotlightProduct.id}`} className="bento-spotlight">
              <img src={spotlightProduct.imageUrl} alt={spotlightProduct.name} />
              <div className="bento-spotlight-info">
                <span className="eyebrow">SPOTLIGHT PICK</span>
                <strong>{spotlightProduct.name}</strong>
                <span>{formatPrice(spotlightProduct.price)}</span>
              </div>
            </Link>
          ) : (
            <div className="bento-spotlight bento-placeholder">
              <span className="eyebrow">CURATED QUALITY</span>
              <strong>Verified catalog ready to explore</strong>
            </div>
          )}
        </div>
      </section>

      <section className="category-strip" id="catalog" aria-label="Quick category filter">
        {categories.map((item) => (
          <button
            type="button"
            key={item}
            className={`category-chip${category === item ? ' active' : ''}`}
            onClick={() => selectCategory(item)}
          >
            {item}
          </button>
        ))}
      </section>

      <div className="catalog-workspace">
        <aside className="filter-rail" aria-label="Catalog filters">
          <div className="filter-rail-header">
            <h2>Refine results</h2>
            <button type="button" className="panel-link" onClick={resetFilters}>Reset all</button>
          </div>
          <form className="filter-form" onSubmit={applyFilters}>
            <label className="filter-group">
              <span>Search</span>
              <div className="input-with-icon">
                <svg viewBox="0 0 24 24" aria-hidden="true">
                  <circle cx="11" cy="11" r="7" />
                  <path d="M21 21l-4.35-4.35" />
                </svg>
                <input
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                  placeholder="Keywords..."
                />
              </div>
            </label>

            <label className="filter-group">
              <span>Category</span>
              <select
                value={category}
                onChange={(event) => setCategory(event.target.value)}
                aria-label="Filter by category"
              >
                {categories.map((item) => <option key={item}>{item}</option>)}
              </select>
            </label>

            <div className="filter-group">
              <span>Price range (₹)</span>
              <div className="price-pair">
                <input
                  type="number"
                  min="0"
                  placeholder="Min"
                  aria-label="Minimum price"
                  value={minPrice}
                  onChange={(event) => setMinPrice(event.target.value)}
                />
                <span className="price-dash">—</span>
                <input
                  type="number"
                  min="0"
                  placeholder="Max"
                  aria-label="Maximum price"
                  value={maxPrice}
                  onChange={(event) => setMaxPrice(event.target.value)}
                />
              </div>
            </div>

            <button className="button button-primary button-wide" disabled={loading}>
              {loading ? 'Updating…' : 'Apply filters'}
            </button>
          </form>
        </aside>

        <section className="catalog-results">
          <div className="results-toolbar">
            <div>
              <p className="eyebrow">CATALOG</p>
              <h2>{category === 'All' ? 'All products' : category}</h2>
            </div>
            <div className="results-controls">
              <span className="muted">{sortedProducts.length} {sortedProducts.length === 1 ? 'item' : 'items'}</span>
              <select
                className="sort-select"
                value={sortBy}
                onChange={(event) => setSortBy(event.target.value)}
                aria-label="Sort products"
              >
                <option value="featured">Sort: Featured</option>
                <option value="price-asc">Price: Low to High</option>
                <option value="price-desc">Price: High to Low</option>
                <option value="name-asc">Name: A to Z</option>
              </select>
            </div>
          </div>

          {error && (
            <div className="api-error" role="alert">
              <span>{error}</span>
              <button className="panel-link" type="button" onClick={applyFilters}>Try again</button>
            </div>
          )}
          {loading && <p className="catalog-status" role="status">Refreshing live catalog…</p>}

          {sortedProducts.length > 0 ? (
            <div className="product-grid">
              {sortedProducts.map((product) => (
                <ProductCard key={product.id} product={product} onAdd={onAdd} />
              ))}
            </div>
          ) : (
            <div className="empty-state">
              <span className="empty-icon">⌕</span>
              <h3>No matching products</h3>
              <p>Try clearing your price bounds or choosing another category.</p>
              <button type="button" className="button button-outline" onClick={resetFilters}>Reset filters</button>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
