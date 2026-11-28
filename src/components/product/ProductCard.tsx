import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowUpRight } from 'lucide-react';
import type { Product } from '../../types';
import { formatPrice } from '../../utils';
import { ProductVisual } from './ProductVisual';

export interface ProductCardProps {
  product: Product;
  index?: number;
  categoryName?: string;
  className?: string;
}

const badgeLabel: Record<string, string> = {
  bestseller: 'Best Seller',
  new: 'New',
  sale: 'Offer',
  limited: 'Limited',
};

/**
 * Exact visual port of Horizons `<article className="product-card">`
 * wired to Antigravity Product domain model and integer-paise formatting.
 */
export const ProductCard: React.FC<ProductCardProps> = ({
  product,
  index = 0,
  categoryName,
  className,
}) => {
  const defaultVariant = product.variants.find((v) => v.isDefault) ?? product.variants[0];
  const activePrice = defaultVariant ? defaultVariant.pricePaise : product.pricePaise;
  const ribbon = product.badge ? badgeLabel[product.badge] : '';

  const eyebrowLabel =
    categoryName === 'Ayurvedic Wellness' || product.name.includes('Wellness')
      ? 'Daily wellbeing'
      : categoryName || 'The haircare ritual';

  return (
    <article className={className ? `product-card ${className}` : 'product-card'}>
      <Link to={`/product/${product.slug}`} className="product-image">
        <span className="product-number">{String(index + 1).padStart(2, '0')}</span>
        {ribbon && <span className="product-ribbon">{ribbon}</span>}
        {product.images[0] ? (
          <img
            src={product.images[0]}
            alt={product.name}
            width={600}
            height={600}
            loading="lazy"
          />
        ) : (
          <ProductVisual
            name={product.name}
            categoryId={product.categoryId}
            variantLabel={defaultVariant?.name}
          />
        )}
        <span className="product-arrow">
          <ArrowUpRight size={19} />
        </span>
      </Link>
      <span className="eyebrow">{eyebrowLabel}</span>
      <div className="product-caption">
        <h3>
          <Link to={`/product/${product.slug}`}>{product.name}</Link>
        </h3>
        <span>{formatPrice(activePrice)}</span>
      </div>
    </article>
  );
};
