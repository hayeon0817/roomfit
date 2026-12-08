import { useId } from 'react';

interface RoomFitSymbolProps {
  size?: number;
  monochrome?: boolean;
  animated?: boolean;
  className?: string;
}

/**
 * RoomFit Brand Symbol:
 * Clean, unmistakable geometric combination of:
 * 1) Rounded House / Room Roof + Left Wall (Toss Blue)
 * 2) Interlocking Modular Furniture / Space Fit Block (Aqua-Mint)
 */
export function RoomFitSymbol({
  size = 28,
  monochrome = false,
  animated = false,
  className = '',
}: RoomFitSymbolProps) {
  const uid = useId().replace(/:/g, '');
  const blueGrad = `rf-blue-${uid}`;
  const fitGrad = `rf-fit-${uid}`;

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-label="roomfit 심볼"
    >
      <defs>
        <linearGradient
          id={blueGrad}
          x1="8"
          y1="8"
          x2="52"
          y2="56"
          gradientUnits="userSpaceOnUse"
        >
          <stop offset="0%" stopColor="#1D63F0" />
          <stop offset="100%" stopColor="#3B8BFF" />
        </linearGradient>
        <linearGradient
          id={fitGrad}
          x1="31"
          y1="30"
          x2="56"
          y2="56"
          gradientUnits="userSpaceOnUse"
        >
          <stop offset="0%" stopColor="#00C9B7" />
          <stop offset="100%" stopColor="#279AF8" />
        </linearGradient>
      </defs>

      <path
        d="M28.4 9.2C30.5 7.5 33.5 7.5 35.6 9.2L53.8 23.7C55.2 24.8 56 26.5 56 28.3V30.4C56 32.1 54.6 33.5 52.9 33.5H31.5C29.3 33.5 27.5 35.3 27.5 37.5V52.8C27.5 54.6 26.1 56 24.3 56H14.2C10.8 56 8 53.2 8 49.8V28.3C8 26.5 8.8 24.8 10.2 23.7L28.4 9.2Z"
        fill={monochrome ? 'currentColor' : `url(#${blueGrad})`}
        className={animated ? 'animate-rf-room' : ''}
      />

      <rect
        x="33.5"
        y="39.5"
        width="22.5"
        height="16.5"
        rx="5.5"
        fill={monochrome ? 'currentColor' : `url(#${fitGrad})`}
        opacity={monochrome ? 0.58 : 1}
        className={animated ? 'animate-rf-fit-block' : ''}
      />
    </svg>
  );
}

interface RoomFitWordmarkProps {
  size?: 'sm' | 'md' | 'lg' | 'xl';
  light?: boolean;
  className?: string;
}

const WORDMARK_HEIGHTS = {
  sm: 17,
  md: 21,
  lg: 25,
  xl: 38,
};

/**
 * Custom Sculpted Lowercase Geometric Logotype ("roomfit") inspired by ultra-heavy
 * rounded geometric wordmarks (thick circular o's, flat-cut terminals, tight interlocking kerning).
 */
export function RoomFitWordmark({
  size = 'md',
  light = false,
  className = '',
}: RoomFitWordmarkProps) {
  const height = WORDMARK_HEIGHTS[size];
  const width = Math.round((height / 76) * 330);

  const roomFill = light ? '#FFFFFF' : '#191F28';
  const fitFill = light ? '#FFFFFF' : '#3182F6';

  return (
    <svg
      width={width}
      height={height}
      viewBox="0 0 330 76"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={`select-none shrink-0 ${className}`}
      aria-label="roomfit"
    >
      {/* r — heavy geometric arch with flat-cut right terminal */}
      <path
        d="M6 70V41C6 26.2 16.4 18 31.5 18H36.5V32H31.8C24.5 32 20.5 35.6 20.5 42.5V70H6Z"
        fill={roomFill}
      />

      {/* o — thick sculptural geometric donut */}
      <path
        fillRule="evenodd"
        clipRule="evenodd"
        d="M64.5 17.5C79.8 17.5 91.5 29.1 91.5 44.3C91.5 59.5 79.8 71 64.5 71C49.2 71 37.5 59.5 37.5 44.3C37.5 29.1 49.2 17.5 64.5 17.5ZM64.5 31.6C57.2 31.6 51.8 37.1 51.8 44.3C51.8 51.5 57.2 57 64.5 57C71.8 57 77.2 51.5 77.2 44.3C77.2 37.1 71.8 31.6 64.5 31.6Z"
        fill={roomFill}
      />

      {/* o — second tightly nestled geometric donut */}
      <path
        fillRule="evenodd"
        clipRule="evenodd"
        d="M121.5 17.5C136.8 17.5 148.5 29.1 148.5 44.3C148.5 59.5 136.8 71 121.5 71C106.2 71 94.5 59.5 94.5 44.3C94.5 29.1 106.2 17.5 121.5 17.5ZM121.5 31.6C114.2 31.6 108.8 37.1 108.8 44.3C108.8 51.5 114.2 57 121.5 57C128.8 57 134.2 51.5 134.2 44.3C134.2 37.1 128.8 31.6 121.5 31.6Z"
        fill={roomFill}
      />

      {/* m — chunky twin-arch geometric m with crisp baseline */}
      <path
        d="M153 70V41.5C153 26.8 162.7 17.5 176.3 17.5C183.2 17.5 188.8 20.3 192.3 25.1C195.8 20.3 201.5 17.5 208.5 17.5C222.3 17.5 232 26.8 232 41.5V70H217.5V42.4C217.5 35.4 213.3 31.4 207.3 31.4C201.4 31.4 197.7 35.4 197.7 42.4V70H187.3V42.4C187.3 35.4 183.5 31.4 177.6 31.4C171.6 31.4 167.5 35.4 167.5 42.4V70H153Z"
        fill={roomFill}
      />

      {/* f — tall sculptural hook + bold crossbar */}
      <path
        d="M243.5 70V32.5H236V19.5H243.5V18C243.5 6.4 251.2 1 264 1H270V14.2H264.8C260 14.2 258 16.2 258 20.2V19.5H269V32.5H258V70H243.5Z"
        fill={fitFill}
      />

      {/* i — bold dot + thick flat-cut vertical stem */}
      <circle cx="283.2" cy="9.5" r="7.5" fill={fitFill} />
      <rect x="275.9" y="19.5" width="14.6" height="50.5" fill={fitFill} />

      {/* t — signature atome-style tall stem, flat crossbar & rounded foot hook */}
      <path
        d="M300 4.5H314.5V19.5H326.5V32.5H314.5V51.2C314.5 55.6 317 57.5 321.7 57.5H327V70.5H319C306.1 70.5 300 63.8 300 51.8V32.5H293V19.5H300V4.5Z"
        fill={fitFill}
      />
    </svg>
  );
}

interface RoomFitLogoLockupProps {
  size?: 'sm' | 'md' | 'lg';
  light?: boolean;
  className?: string;
}

const LOCKUP_SYMBOL_SIZE = {
  sm: 20,
  md: 24,
  lg: 29,
};

/**
 * Header / Inline Brand Lockup: Naked Symbol + Sculpted Lowercase "roomfit" Wordmark (NO app icon box!)
 */
export function RoomFitLogoLockup({
  size = 'md',
  light = false,
  className = '',
}: RoomFitLogoLockupProps) {
  return (
    <div className={`inline-flex items-center gap-2 ${className}`}>
      <RoomFitSymbol size={LOCKUP_SYMBOL_SIZE[size]} />
      <RoomFitWordmark size={size} light={light} />
    </div>
  );
}

interface RoomFitGlassAppIconProps {
  size?: 'lg' | 'xl';
  animated?: boolean;
  className?: string;
}

const APP_ICON_SIZES = {
  lg: { outer: 112, inner: 80, outerR: 32, innerR: 23, symbol: 44 },
  xl: { outer: 158, inner: 108, outerR: 44, innerR: 31, symbol: 60 },
};

/**
 * Borderless Translucent Double-Layer Frosted Glass App Icon
 */
export function RoomFitGlassAppIcon({
  size = 'xl',
  animated = false,
  className = '',
}: RoomFitGlassAppIconProps) {
  const cfg = APP_ICON_SIZES[size];

  return (
    <div
      style={{
        width: cfg.outer,
        height: cfg.outer,
        borderRadius: cfg.outerR,
        background:
          'linear-gradient(145deg, rgba(255,255,255,0.28) 0%, rgba(255,255,255,0.08) 58%, rgba(255,255,255,0.20) 100%)',
        boxShadow: '0 24px 52px rgba(21,76,184,0.16)',
      }}
      className={`relative backdrop-blur-xl flex items-center justify-center shrink-0 ${
        animated ? 'animate-splash-glass-outer' : ''
      } ${className}`}
    >
      <div
        style={{
          width: cfg.inner,
          height: cfg.inner,
          borderRadius: cfg.innerR,
          background:
            'linear-gradient(145deg, rgba(255,255,255,0.68) 0%, rgba(244,249,255,0.40) 55%, rgba(255,255,255,0.58) 100%)',
          boxShadow: '0 12px 28px rgba(25,65,155,0.12)',
        }}
        className={`relative backdrop-blur-md flex items-center justify-center overflow-hidden ${
          animated ? 'animate-splash-glass-inner' : ''
        }`}
      >
        <div
          className="pointer-events-none absolute -top-1/2 -left-1/2 w-[150%] h-[90%] rotate-[-24deg]"
          style={{
            background:
              'linear-gradient(180deg, rgba(255,255,255,0.5) 0%, rgba(255,255,255,0) 100%)',
          }}
        />
        <RoomFitSymbol size={cfg.symbol} animated={animated} className="relative z-10" />
      </div>
    </div>
  );
}
