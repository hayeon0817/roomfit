interface ProductThumbProps {
  imageUrl: string;
  alt: string;
  size?: 'sm' | 'md' | 'lg';
}

const SIZE_CLASSES = {
  sm: 'w-11 h-11 rounded-[12px] p-1',
  md: 'w-14 h-14 rounded-[14px] p-1.5',
  lg: 'w-16 h-16 rounded-[16px] p-1.5',
};

export function ProductThumb({ imageUrl, alt, size = 'md' }: ProductThumbProps) {
  return (
    <div
      className={`${SIZE_CLASSES[size]} bg-white border border-[#E5E8EB]/80 flex items-center justify-center shrink-0 overflow-hidden`}
    >
      <img
        src={imageUrl}
        alt={alt}
        className="w-full h-full object-contain drop-shadow-[0_2px_4px_rgba(25,31,40,0.12)]"
      />
    </div>
  );
}
