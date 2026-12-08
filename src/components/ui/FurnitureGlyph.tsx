import { Armchair, BookOpen, Lamp, Layers, Square } from 'lucide-react';
import type { ProductCategory } from '../../types/interior';

interface FurnitureGlyphProps {
  category: ProductCategory;
  accentColor?: string;
  size?: 'sm' | 'md';
}

export function FurnitureGlyph({
  category,
  accentColor = '#3182F6',
  size = 'md',
}: FurnitureGlyphProps) {
  const boxClass = size === 'sm' ? 'w-9 h-9 rounded-[12px]' : 'w-12 h-12 rounded-[14px]';
  const iconClass = size === 'sm' ? 'w-4 h-4' : 'w-5 h-5';

  const Icon =
    category === 'bookshelf'
      ? BookOpen
      : category === 'sofa'
        ? Armchair
        : category === 'lighting'
          ? Lamp
          : category === 'rug'
            ? Layers
            : Square;

  return (
    <div
      className={`${boxClass} flex items-center justify-center shrink-0`}
      style={{ backgroundColor: `${accentColor}24`, color: '#191F28' }}
    >
      <Icon className={iconClass} style={{ color: accentColor }} strokeWidth={2.2} />
    </div>
  );
}
