import React from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { ProductGrid } from '../../components/product';
import { EmptyState, SearchBar } from '../../components/ui';
import { useProducts } from '../../hooks';

export const SearchResultsPage: React.FC = () => {
  const [params, setParams] = useSearchParams();
  const navigate = useNavigate();
  const q = params.get('q') ?? '';
  const { data, isLoading } = useProducts({ search: q, perPage: 24 });

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 sm:py-10 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-text-primary">
            {q ? `Search results for "${q}"` : 'Search Products'}
          </h1>
          <p className="text-sm text-text-secondary mt-1">
            {data ? `${data.meta.total} product(s) found` : ''}
          </p>
        </div>
        <SearchBar
          value={q}
          onChange={(val) => setParams(val ? { q: val } : {})}
          className="sm:w-72"
        />
      </div>

      {!isLoading && data && data.data.length === 0 ? (
        <EmptyState
          title="No matching products found"
          description="Try another keyword such as Bhringraj, Ashwagandha, Serum, or Triphala."
          actionLabel="View All Products"
          onAction={() => navigate('/products')}
        />
      ) : (
        <ProductGrid products={data?.data ?? []} loading={isLoading} />
      )}
    </div>
  );
};
