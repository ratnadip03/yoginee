import React from 'react';
import { Minus, Plus } from 'lucide-react';
import { cn } from '../../utils';

export interface QuantitySelectorProps {
  value: number;
  onChange: (value: number) => void;
  min?: number;
  max?: number;
  size?: 'sm' | 'md';
  disabled?: boolean;
}

export const QuantitySelector: React.FC<QuantitySelectorProps> = ({
  value,
  onChange,
  min = 1,
  max = 99,
  size = 'md',
  disabled = false,
}) => {
  const btnCls = size === 'sm' ? 'h-7 w-7' : 'h-9 w-9';

  return (
    <div className="inline-flex items-center rounded-lg border border-border bg-white">
      <button
        type="button"
        onClick={() => onChange(Math.max(min, value - 1))}
        disabled={disabled || value <= min}
        aria-label="Decrease quantity"
        className={cn(
          btnCls,
          'inline-flex items-center justify-center text-text-primary hover:bg-gray-100 disabled:opacity-35 rounded-l-lg cursor-pointer',
        )}
      >
        <Minus className="h-3.5 w-3.5" />
      </button>
      <span className="min-w-8 text-center text-sm font-semibold text-text-primary px-1">
        {value}
      </span>
      <button
        type="button"
        onClick={() => onChange(Math.min(max, value + 1))}
        disabled={disabled || value >= max}
        aria-label="Increase quantity"
        className={cn(
          btnCls,
          'inline-flex items-center justify-center text-text-primary hover:bg-gray-100 disabled:opacity-35 rounded-r-lg cursor-pointer',
        )}
      >
        <Plus className="h-3.5 w-3.5" />
      </button>
    </div>
  );
};
