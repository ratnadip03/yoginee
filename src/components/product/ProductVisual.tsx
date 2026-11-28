import React from 'react';
import { Leaf } from 'lucide-react';
import { cn } from '../../utils';

const categoryPalettes: Record<string, string> = {
  'cat-1': 'from-[#EAF2EC] to-[#D6E6D9] text-primary',
  'cat-2': 'from-[#FBF4E4] to-[#F3E5C8] text-[#7A591C]',
  'cat-3': 'from-[#E8EFEA] to-[#D2E0D6] text-primary-dark',
  'cat-4': 'from-[#F6EFE8] to-[#EBDDD0] text-[#5C4332]',
};

export interface ProductVisualProps {
  image?: string;
  name: string;
  categoryId?: string;
  variantLabel?: string;
  className?: string;
}

export const ProductVisual: React.FC<ProductVisualProps> = ({
  image,
  name,
  categoryId = 'cat-1',
  variantLabel,
  className,
}) => {
  if (image) {
    return (
      <img
        src={image}
        alt={name}
        loading="lazy"
        className={cn('w-full h-full object-cover', className)}
      />
    );
  }

  const palette = categoryPalettes[categoryId] ?? categoryPalettes['cat-1'];
  const initials = name
    .split(' ')
    .slice(0, 2)
    .map((w) => w[0])
    .join('')
    .toUpperCase();

  return (
    <div
      className={cn(
        'w-full h-full bg-gradient-to-br flex flex-col items-center justify-center p-4 text-center select-none',
        palette,
        className,
      )}
    >
      <div className="h-14 w-14 rounded-full bg-white/75 shadow-sm flex items-center justify-center mb-2.5">
        <Leaf className="h-6 w-6 opacity-80" />
      </div>
      <span className="font-heading text-lg font-bold tracking-wide opacity-90">{initials}</span>
      <span className="text-[11px] font-medium opacity-70 mt-1 line-clamp-1 max-w-[90%]">
        {variantLabel ?? 'Ayurvedic Formulation'}
      </span>
    </div>
  );
};
