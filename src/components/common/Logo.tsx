import React from 'react';
import { Leaf } from 'lucide-react';
import { cn } from '../../utils';

export interface LogoProps {
  size?: 'sm' | 'md' | 'lg';
  variant?: 'dark' | 'light';
  logoUrl?: string;
}

/**
 * Temporary Yoginee Healthcare wordmark pending final client brand mark approval.
 * Distinct from the Shri Shailam Ayurvedic Pharmacy manufacturer emblem.
 */
export const Logo: React.FC<LogoProps> = ({ size = 'md', variant = 'dark', logoUrl }) => {
  const iconBox =
    size === 'sm' ? 'h-8 w-8' : size === 'lg' ? 'h-11 w-11' : 'h-9 w-9';
  const titleCls =
    size === 'sm' ? 'text-base' : size === 'lg' ? 'text-2xl' : 'text-lg sm:text-xl';

  if (logoUrl) {
    return (
      <div className="inline-flex items-center gap-2.5">
        <img
          src={logoUrl}
          alt="Yoginee Healthcare"
          className={cn(iconBox, 'object-contain rounded-md')}
        />
        <div className="leading-none">
          <span
            className={cn(
              'font-heading font-bold tracking-tight block',
              titleCls,
              variant === 'light' ? 'text-white' : 'text-primary',
            )}
          >
            Yoginee
          </span>
          <span
            className={cn(
              'text-[9px] sm:text-[10px] font-bold uppercase tracking-[0.22em] block mt-0.5',
              variant === 'light' ? 'text-gold-light' : 'text-gold',
            )}
          >
            Healthcare
          </span>
        </div>
      </div>
    );
  }

  return (
    <div className="inline-flex items-center gap-2 select-none">
      <div
        className={cn(
          iconBox,
          'rounded-md flex items-center justify-center shrink-0 border',
          variant === 'light'
            ? 'bg-primary border-gold/60 text-gold-light'
            : 'btn-satin-emerald border-gold/50 text-gold-light',
        )}
      >
        <Leaf className={size === 'sm' ? 'h-4 w-4' : 'h-5 w-5'} />
      </div>
      <div className="leading-none">
        <span
          className={cn(
            'font-heading font-bold tracking-tight block',
            titleCls,
            variant === 'light' ? 'text-white' : 'text-primary',
          )}
        >
          Yoginee
        </span>
        <span
          className={cn(
            'text-[9px] sm:text-[10px] font-bold uppercase tracking-[0.2em] block mt-0.5',
            variant === 'light' ? 'text-gold-light' : 'text-gold',
          )}
        >
          Healthcare
        </span>
      </div>
    </div>
  );
};
