import React from 'react';
import type { Paise } from '../../types';
import { calcDiscountPercent, cn, formatPrice } from '../../utils';

export interface PriceDisplayProps {
  pricePaise: Paise;
  mrpPaise?: Paise;
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}

export const PriceDisplay: React.FC<PriceDisplayProps> = ({
  pricePaise,
  mrpPaise,
  size = 'md',
  className,
}) => {
  const discount = mrpPaise ? calcDiscountPercent(mrpPaise, pricePaise) : 0;

  const priceCls =
    size === 'lg'
      ? 'text-2xl sm:text-3xl font-bold'
      : size === 'sm'
        ? 'text-sm font-bold'
        : 'text-base sm:text-lg font-bold';

  const mrpCls = size === 'lg' ? 'text-base' : 'text-xs';

  return (
    <div className={cn('flex flex-wrap items-baseline gap-2', className)}>
      <span className={cn('text-text-primary', priceCls)}>{formatPrice(pricePaise)}</span>
      {mrpPaise && mrpPaise > pricePaise && (
        <>
          <span className={cn('text-text-secondary line-through', mrpCls)}>
            {formatPrice(mrpPaise)}
          </span>
          {discount > 0 && (
            <span className="text-xs font-semibold text-success bg-emerald-50 px-1.5 py-0.5 rounded">
              {discount}% OFF
            </span>
          )}
        </>
      )}
    </div>
  );
};
