import type { HTMLAttributes, ReactNode } from 'react';

interface TossCardProps extends HTMLAttributes<HTMLDivElement> {
  children: ReactNode;
  padding?: 'sm' | 'md' | 'lg' | 'none';
}

const PADDING_MAP = {
  none: '',
  sm: 'p-4',
  md: 'p-5',
  lg: 'p-6',
};

export function TossCard({
  children,
  padding = 'md',
  className = '',
  ...props
}: TossCardProps) {
  return (
    <div
      className={`bg-white rounded-[22px] ${PADDING_MAP[padding]} ${className}`}
      {...props}
    >
      {children}
    </div>
  );
}
