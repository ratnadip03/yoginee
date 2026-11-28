import React, { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { ProductGrid } from '../../components/product';
import { useCategories, useProducts } from '../../hooks';

/**
 * Exact visual port of Horizons `apps/web/src/routes/shop.tsx`
 * wired to Antigravity's dynamic product & category services.
 */
export const ProductListingPage: React.FC = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const categoryParam = searchParams.get('category') || 'all';
  const qParam = searchParams.get('q') || '';
  const [searchInput, setSearchInput] = useState(qParam);

  const { data: categories = [] } = useCategories();
  const { data: result, isLoading } = useProducts({ perPage: 200 });
  const allProducts = (result?.data ?? []).filter(
    (p) => !p.name.includes('[Demo Placeholder]') && p.status === 'published',
  );

  // Support both Horizons slugs ('all', 'hair', 'wellness') and Antigravity category IDs ('cat-1', etc.)
  const categoryNameMap = new Map(categories.map((c) => [c.id, c.name.toLowerCase()]));

  const filteredProducts = allProducts.filter((p) => {
    const catName = categoryNameMap.get(p.categoryId) ?? '';
    const matchesCat =
      categoryParam === 'all' ||
      p.categoryId === categoryParam ||
      (categoryParam === 'hair' && (catName.includes('hair') || !catName.includes('wellness'))) ||
      (categoryParam === 'wellness' && (catName.includes('wellness') || p.name.includes('Wellness'))) ||
      (categoryParam === 'skin' && catName.includes('skin'));

    const q = qParam.trim().toLowerCase();
    const matchesQuery =
      !q ||
      p.name.toLowerCase().includes(q) ||
      p.shortDescription.toLowerCase().includes(q);

    return matchesCat && matchesQuery;
  });

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const next = new URLSearchParams(searchParams);
    if (searchInput.trim()) next.set('q', searchInput.trim());
    else next.delete('q');
    setSearchParams(next);
  };

  return (
    <main className="page-shell">
      <span className="eyebrow">Botanical care / The collection</span>
      <h1>
        Small rituals.
        <br />
        <em>Beautiful beginnings.</em>
      </h1>

      <div className="shop-tools">
        <nav>
          {[
            ['all', 'All essentials'],
            ['hair', 'Hair rituals'],
            ['wellness', 'Wellness'],
          ].map(([key, title]) => (
            <Link
              key={key}
              className={categoryParam === key ? 'selected' : ''}
              to={`/shop?category=${key}`}
            >
              {title}
            </Link>
          ))}
        </nav>

        <form onSubmit={handleSearch}>
          <input
            name="q"
            type="search"
            aria-label="Search products"
            placeholder="Find your ritual…"
            autoFocus={searchParams.get('search') === '1'}
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
          />
          <button type="submit">Search</button>
        </form>
      </div>

      <p className="results-count">{filteredProducts.length} essentials</p>

      {isLoading || filteredProducts.length > 0 ? (
        <ProductGrid products={filteredProducts} loading={isLoading} skeletonCount={4} />
      ) : (
        <div className="empty-state">
          <h2>No matching rituals.</h2>
          <Link to="/shop">Explore the full collection</Link>
        </div>
      )}
    </main>
  );
};
