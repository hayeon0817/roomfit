import type { ButtonHTMLAttributes, ReactNode } from 'react';

type ButtonVariant = 'primary' | 'soft' | 'secondary' | 'danger';
type ButtonSize = 'lg' | 'md' | 'sm';

interface TossButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  children: ReactNode;
  variant?: ButtonVariant;
  size?: ButtonSize;
  fullWidth?: boolean;
}

const VARIANT_STYLES: Record<ButtonVariant, string> = {
  primary:
    'bg-[#3182F6] text-white hover:bg-[#1B64DA] disabled:bg-[#B0B8C1] disabled:text-white/90',
  soft: 'bg-[#E8F3FF] text-[#3182F6] hover:bg-[#D7E9FF] disabled:opacity-50',
  secondary:
    'bg-[#F2F4F6] text-[#4E5968] hover:bg-[#E5E8EB] disabled:opacity-50',
  danger:
    'bg-[#FFEBEE] text-[#F04452] hover:bg-[#FFD6DB] disabled:opacity-50',
};

const SIZE_STYLES: Record<ButtonSize, string> = {
  lg: 'h-[56px] px-5 text-[16px] font-bold rounded-[16px]',
  md: 'h-[44px] px-4 text-[14px] font-semibold rounded-[14px]',
  sm: 'h-[36px] px-3 text-[13px] font-semibold rounded-[12px]',
};

export function TossButton({
  children,
  variant = 'primary',
  size = 'lg',
  fullWidth = false,
  className = '',
  ...props
}: TossButtonProps) {
  return (
    <button
      className={`inline-flex items-center justify-center gap-2 transition-all duration-150 active:scale-[0.98] cursor-pointer disabled:cursor-not-allowed select-none ${VARIANT_STYLES[variant]} ${SIZE_STYLES[size]} ${fullWidth ? 'w-full' : ''} ${className}`}
      {...props}
    >
      {children}
    </button>
  );
}
