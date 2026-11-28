import React from 'react';
import { cn } from '../../utils';

export interface SkeletonProps {
  variant?: 'text' | 'circle' | 'rect' | 'card' | 'productCard';
  className?: string;
}

export const Skeleton: React.FC<SkeletonProps> = ({ variant = 'rect', className }) => {
  if (variant === 'productCard') {
    return (
      <div className={cn('rounded-xl border border-border bg-white p-3 space-y-3', className)}>
        <div className="aspect-square w-full rounded-lg bg-gray-200 animate-pulse" />
        <div className="h-3 w-1/3 rounded bg-gray-200 animate-pulse" />
        <div className="h-4 w-4/5 rounded bg-gray-200 animate-pulse" />
        <div className="h-5 w-1/2 rounded bg-gray-200 animate-pulse" />
        <div className="h-9 w-full rounded-lg bg-gray-200 animate-pulse" />
      </div>
    );
  }

  if (variant === 'card') {
    return (
      <div className={cn('rounded-xl border border-border bg-white p-4 space-y-3', className)}>
        <div className="h-4 w-1/2 rounded bg-gray-200 animate-pulse" />
        <div className="h-8 w-3/4 rounded bg-gray-200 animate-pulse" />
        <div className="h-3 w-1/3 rounded bg-gray-200 animate-pulse" />
      </div>
    );
  }

  return (
    <div
      className={cn(
        'bg-gray-200 animate-pulse',
        variant === 'circle' ? 'rounded-full' : 'rounded-md',
        variant === 'text' ? 'h-4 w-full' : '',
        className,
      )}
    />
  );
};
