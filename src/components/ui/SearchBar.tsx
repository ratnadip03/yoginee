import React, { useEffect, useState } from 'react';
import { Loader2, Search, X } from 'lucide-react';
import { cn } from '../../utils';

export interface SearchBarProps {
  value?: string;
  onChange: (value: string) => void;
  onSubmit?: (value: string) => void;
  placeholder?: string;
  loading?: boolean;
  debounceMs?: number;
  className?: string;
  inputClassName?: string;
  onFocus?: () => void;
}

export const SearchBar: React.FC<SearchBarProps> = ({
  value: controlledValue = '',
  onChange,
  onSubmit,
  placeholder = 'Search Ayurvedic products...',
  loading = false,
  debounceMs = 250,
  className,
  inputClassName,
  onFocus,
}) => {
  const [localValue, setLocalValue] = useState(controlledValue);

  useEffect(() => {
    setLocalValue(controlledValue);
  }, [controlledValue]);

  useEffect(() => {
    if (debounceMs <= 0) {
      onChange(localValue);
      return;
    }
    const timer = setTimeout(() => {
      if (localValue !== controlledValue) {
        onChange(localValue);
      }
    }, debounceMs);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [localValue, debounceMs]);

  const handleClear = () => {
    setLocalValue('');
    onChange('');
  };

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        onSubmit?.(localValue);
      }}
      className={cn('relative w-full', className)}
    >
      <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-text-secondary pointer-events-none" />
      <input
        type="search"
        value={localValue}
        onChange={(e) => {
          setLocalValue(e.target.value);
          if (debounceMs <= 0) onChange(e.target.value);
        }}
        onFocus={onFocus}
        placeholder={placeholder}
        className={cn(
          'w-full h-10 pl-9 pr-9 rounded-lg border border-border bg-white text-sm text-text-primary',
          'placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-primary/25 focus:border-primary',
          inputClassName,
        )}
      />
      <div className="absolute right-2.5 top-1/2 -translate-y-1/2 flex items-center gap-1">
        {loading && <Loader2 className="h-4 w-4 animate-spin text-primary" />}
        {localValue && !loading && (
          <button
            type="button"
            onClick={handleClear}
            aria-label="Clear search"
            className="p-0.5 rounded text-text-secondary hover:text-text-primary cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        )}
      </div>
    </form>
  );
};
