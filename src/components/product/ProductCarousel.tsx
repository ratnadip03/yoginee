import React, { useRef } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { useCategories } from '../../hooks';
import type { Product } from '../../types';
import { Skeleton } from '../ui';
import { ProductCard } from './ProductCard';

export interface ProductCarouselProps {
  products: Product[];
  loading?: boolean;
}

export const ProductCarousel: React.FC<ProductCarouselProps> = ({ products, loading = false }) => {
  const trackRef = useRef<HTMLDivElement>(null);
  const { data: categories } = useCategories();

  const categoryNameMap = new Map(categories?.map((c) => [c.id, c.name]) ?? []);

  const scroll = (dir: 'left' | 'right') => {
    const el = trackRef.current;
    if (!el) return;
    const distance = Math.max(280, el.clientWidth * 0.72);
    el.scrollBy({ left: dir === 'left' ? -distance : distance, behavior: 'smooth' });
  };

  if (loading) {
    return (
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
        {Array.from({ length: 4 }).map((_, i) => (
          <Skeleton key={i} variant="productCard" />
        ))}
      </div>
    );
  }

  if (products.length === 0) return null;

  return (
    <div className="relative w-full max-w-full overflow-x-hidden">
      <button
        type="button"
        onClick={() => scroll('left')}
        aria-label="Scroll products left"
        className="hidden md:flex absolute -left-3.5 top-1/2 -translate-y-1/2 z-10 h-10 w-10 rounded-full bg-white border border-gold/50 shadow-md items-center justify-center text-primary hover:bg-primary hover:text-white transition-colors cursor-pointer"
      >
        <ChevronLeft className="h-5 w-5" />
      </button>

      {/* Widths leave the next card partially visible on mobile, tablet, and desktop */}
      <div
        ref={trackRef}
        className="flex gap-3 sm:gap-4 overflow-x-auto hide-scrollbar scroll-smooth snap-x snap-mandatory pb-2"
      >
        {products.map((product) => (
          <div
            key={product.id}
            className="w-[62%] sm:w-[44%] md:w-[30%] lg:w-[22.8%] shrink-0 snap-start"
          >
            <ProductCard
              product={product}
              categoryName={categoryNameMap.get(product.categoryId)}
              className="h-full"
            />
          </div>
        ))}
      </div>

      <button
        type="button"
        onClick={() => scroll('right')}
        aria-label="Scroll products right"
        className="hidden md:flex absolute -right-3.5 top-1/2 -translate-y-1/2 z-10 h-10 w-10 rounded-full bg-white border border-gold/50 shadow-md items-center justify-center text-primary hover:bg-primary hover:text-white transition-colors cursor-pointer"
      >
        <ChevronRight className="h-5 w-5" />
      </button>
    </div>
  );
};
