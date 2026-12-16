import { useState } from 'react';
import { Coffee, CupSoda, Sandwich, Soup, UtensilsCrossed } from 'lucide-react';
import { FoodCategory } from '../types/canteen';

interface FoodImageProps {
  src: string;
  alt: string;
  category: FoodCategory;
  className?: string;
}

const CATEGORY_PALETTE: Record<FoodCategory, { bg: string; fg: string }> = {
  Breakfast: { bg: 'from-amber-50 to-orange-100', fg: 'text-amber-800' },
  Snacks: { bg: 'from-orange-50 to-amber-100', fg: 'text-orange-800' },
  'Fast Food': { bg: 'from-rose-50 to-orange-100', fg: 'text-rose-800' },
  Meals: { bg: 'from-emerald-50 to-teal-100', fg: 'text-emerald-800' },
  Beverages: { bg: 'from-sky-50 to-indigo-100', fg: 'text-sky-800' },
};

function CategoryIcon({ category, className }: { category: FoodCategory; className?: string }) {
  switch (category) {
    case 'Beverages':
      return <Coffee className={className} aria-hidden="true" />;
    case 'Breakfast':
      return <Sandwich className={className} aria-hidden="true" />;
    case 'Snacks':
      return <CupSoda className={className} aria-hidden="true" />;
    case 'Meals':
      return <Soup className={className} aria-hidden="true" />;
    default:
      return <UtensilsCrossed className={className} aria-hidden="true" />;
  }
}

export function FoodImage({ src, alt, category, className = 'w-full h-full object-cover' }: FoodImageProps) {
  const [failed, setFailed] = useState(false);
  const palette = CATEGORY_PALETTE[category] || CATEGORY_PALETTE['Fast Food'];

  if (!src || failed) {
    return (
      <div
        role="img"
        aria-label={alt}
        className={`w-full h-full bg-gradient-to-br ${palette.bg} flex flex-col items-center justify-center gap-1.5 p-3 select-none`}
      >
        <CategoryIcon category={category} className={`w-7 h-7 ${palette.fg}`} />
        <span className={`font-label text-[11px] font-semibold text-center line-clamp-1 ${palette.fg}`}>
          {alt}
        </span>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={className}
    />
  );
}
