import { useEffect, useState } from 'react';
import { RoomFitSymbol, RoomFitWordmark } from '../components/ui/RoomFitLogo';

interface SplashScreenProps {
  onFinish: () => void;
}

export function SplashScreen({ onFinish }: SplashScreenProps) {
  const [isExpanded, setIsExpanded] = useState(false);
  const [showLogo, setShowLogo] = useState(false);
  const [isExiting, setIsExiting] = useState(false);

  useEffect(() => {
    const expandTimer = window.setTimeout(() => setIsExpanded(true), 120);
    const logoTimer = window.setTimeout(() => setShowLogo(true), 580);
    const exitTimer = window.setTimeout(() => setIsExiting(true), 1820);
    const doneTimer = window.setTimeout(onFinish, 2140);

    return () => {
      window.clearTimeout(expandTimer);
      window.clearTimeout(logoTimer);
      window.clearTimeout(exitTimer);
      window.clearTimeout(doneTimer);
    };
  }, [onFinish]);

  return (
    <div
      onClick={onFinish}
      className={`relative h-full w-full overflow-hidden bg-[#F4F6F9] flex items-center justify-center select-none cursor-pointer ${
        isExiting ? 'animate-splash-exit' : ''
      }`}
    >
      {/* Expanding Toss Blue Surface filling the entire viewport cleanly */}
      <div
        style={{
          width: isExpanded ? '100%' : '88px',
          height: isExpanded ? '100%' : '88px',
          borderRadius: isExpanded ? '0px' : '26px',
          background:
            'radial-gradient(circle at 50% 42%, #3D8DFF 0%, #3182F6 58%, #2170EB 100%)',
          transition:
            'width 560ms cubic-bezier(0.22, 1, 0.36, 1), height 560ms cubic-bezier(0.22, 1, 0.36, 1), border-radius 520ms cubic-bezier(0.22, 1, 0.36, 1)',
        }}
        className="relative flex flex-col items-center justify-center overflow-hidden shadow-[0_20px_50px_rgba(49,130,246,0.22)]"
      >
        {/* Crisp White [Symbol + roomfit] Horizontal Lockup Reveal */}
        {showLogo && (
          <>
            <div className="flex items-center gap-3.5 animate-splash-final-lockup">
              <RoomFitSymbol size={44} monochrome className="text-white" />
              <RoomFitWordmark size="xl" light />
            </div>

            <p className="absolute bottom-12 inset-x-0 text-center text-[13px] font-semibold text-white/80 animate-splash-wordmark">
              내 공간에 딱 맞는 가구 배치
            </p>
          </>
        )}
      </div>
    </div>
  );
}
