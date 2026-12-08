import { ArrowLeftRight, Box, User } from 'lucide-react';
import type { ScreenName } from '../../types/interior';
import { RoomFitSymbol } from './RoomFitLogo';

interface BottomTabBarProps {
  activeScreen: ScreenName;
  placedCount: number;
  compareCount: number;
  hasActiveOrder: boolean;
  onNavigate: (screen: ScreenName) => void;
}

export function BottomTabBar({
  activeScreen,
  placedCount,
  compareCount,
  hasActiveOrder,
  onNavigate,
}: BottomTabBarProps) {
  const tabs: {
    id: ScreenName;
    label: string;
    icon?: typeof Box;
    isBrand?: boolean;
    badge?: number;
    dot?: boolean;
  }[] = [
    { id: 'home', label: 'roomfit', isBrand: true },
    {
      id: 'editor',
      label: '스튜디오',
      icon: Box,
      badge: placedCount > 0 ? placedCount : undefined,
    },
    {
      id: 'compare',
      label: '비교함',
      icon: ArrowLeftRight,
      badge: compareCount > 0 ? compareCount : undefined,
    },
    {
      id: 'mypage',
      label: '마이페이지',
      icon: User,
      dot: hasActiveOrder,
    },
  ];

  return (
    <nav
      aria-label="메인 하단 네비게이션"
      className="relative z-30 bg-white/96 backdrop-blur-md border-t border-[#E5E8EB]/85 px-2 pt-1.5 pb-2.5 shrink-0"
    >
      <div className="grid grid-cols-4 gap-1">
        {tabs.map((tab) => {
          const Icon = tab.icon;
          const active = activeScreen === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => onNavigate(tab.id)}
              className="relative flex flex-col items-center justify-center py-1 rounded-[14px] transition-all active:scale-95 cursor-pointer"
            >
              <div className="relative flex items-center justify-center h-[22px]">
                {tab.isBrand ? (
                  <RoomFitSymbol
                    size={22}
                    monochrome={!active}
                    className={active ? '' : 'text-[#8B95A1]'}
                  />
                ) : (
                  Icon && (
                    <Icon
                      className={`w-[22px] h-[22px] transition-colors ${
                        active ? 'text-[#3182F6]' : 'text-[#8B95A1]'
                      }`}
                      strokeWidth={active ? 2.4 : 2}
                    />
                  )
                )}
                {tab.badge !== undefined && (
                  <span
                    className={`absolute -top-1.5 -right-2.5 min-w-[16px] h-[16px] px-1 rounded-full text-[10px] font-bold flex items-center justify-center tabular-nums ${
                      active
                        ? 'bg-[#3182F6] text-white'
                        : 'bg-[#191F28] text-white'
                    }`}
                  >
                    {tab.badge}
                  </span>
                )}
                {tab.dot && (
                  <span className="absolute -top-0.5 -right-1 w-2 h-2 rounded-full bg-[#F04452] ring-2 ring-white" />
                )}
              </div>
              <span
                className={`mt-1 text-[11px] font-bold transition-colors ${
                  active ? 'text-[#191F28]' : 'text-[#8B95A1]'
                }`}
              >
                {tab.label}
              </span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}
