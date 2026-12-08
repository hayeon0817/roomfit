import type { ReactNode } from 'react';

interface MobileShellProps {
  children: ReactNode;
  className?: string;
}

export function MobileShell({ children, className = '' }: MobileShellProps) {
  return (
    <div className="min-h-dvh w-full bg-[#E5E8EB] flex justify-center items-stretch">
      <div
        className={`relative w-full max-w-[430px] h-dvh bg-[#F2F4F6] text-[#191F28] overflow-hidden flex flex-col sm:shadow-[0_0_48px_rgba(25,31,40,0.12)] ${className}`}
      >
        {children}
      </div>
    </div>
  );
}
