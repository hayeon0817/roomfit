import { useEffect, useRef, useState, type PointerEvent as ReactPointerEvent, type ReactNode } from 'react';
import type { BottomSheetSnap } from '../../types/interior';

interface BottomSheetProps {
  snap: BottomSheetSnap;
  onSnapChange: (snap: BottomSheetSnap) => void;
  scrollResetKey?: string;
  header?: ReactNode;
  children: ReactNode;
  footer?: ReactNode;
}

const SNAP_HEIGHTS: Record<BottomSheetSnap, number> = {
  peek: 18,
  half: 54,
  full: 88,
};

export function BottomSheet({
  snap,
  onSnapChange,
  scrollResetKey,
  header,
  children,
  footer,
}: BottomSheetProps) {
  const [dragOffsetPx, setDragOffsetPx] = useState(0);
  const [isDragging, setIsDragging] = useState(false);
  const startYRef = useRef<number | null>(null);
  const startHeightPctRef = useRef<number>(SNAP_HEIGHTS[snap]);
  const movedRef = useRef(false);
  const bodyRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (bodyRef.current) {
      bodyRef.current.scrollTop = 0;
    }
  }, [scrollResetKey]);

  const handlePointerDown = (e: ReactPointerEvent<HTMLDivElement>) => {
    startYRef.current = e.clientY;
    startHeightPctRef.current = SNAP_HEIGHTS[snap];
    movedRef.current = false;
    setIsDragging(true);
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const handlePointerMove = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (!isDragging || startYRef.current === null) return;
    const delta = e.clientY - startYRef.current;
    if (Math.abs(delta) > 4) {
      movedRef.current = true;
    }
    setDragOffsetPx(delta);
  };

  const handlePointerUp = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (!isDragging) return;
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }

    const viewportHeight = window.innerHeight || 800;
    const deltaPct = (-dragOffsetPx / viewportHeight) * 100;
    const projectedPct = startHeightPctRef.current + deltaPct;

    setIsDragging(false);
    setDragOffsetPx(0);
    startYRef.current = null;

    if (!movedRef.current) {
      // Tap on handle toggles cleanly between peek -> half -> full -> half
      if (snap === 'peek') onSnapChange('half');
      else if (snap === 'half') onSnapChange('full');
      else onSnapChange('half');
      return;
    }

    // Snap to closest detent
    const candidates: BottomSheetSnap[] = ['peek', 'half', 'full'];
    let closest: BottomSheetSnap = snap;
    let minDiff = Infinity;

    for (const c of candidates) {
      const diff = Math.abs(SNAP_HEIGHTS[c] - projectedPct);
      if (diff < minDiff) {
        minDiff = diff;
        closest = c;
      }
    }
    onSnapChange(closest);
  };

  const baseHeightPct = SNAP_HEIGHTS[snap];
  const computedHeight = isDragging
    ? `clamp(16%, calc(${baseHeightPct}% - ${dragOffsetPx}px), 92%)`
    : `${baseHeightPct}%`;

  return (
    <section
      aria-label="스튜디오 바텀 시트"
      className="absolute inset-x-0 bottom-0 z-30 bg-white rounded-t-[24px] shadow-[0_-8px_28px_rgba(25,31,40,0.10)] flex flex-col will-change-[height]"
      style={{
        height: computedHeight,
        transition: isDragging
          ? 'none'
          : 'height 320ms cubic-bezier(0.32, 0.72, 0, 1)',
      }}
    >
      {/* Draggable Handle Area */}
      <div
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        className="pt-2.5 pb-2 px-5 flex flex-col items-center cursor-grab active:cursor-grabbing touch-none select-none shrink-0"
      >
        <div className="w-10 h-[5px] rounded-full bg-[#D1D6DB]" />
      </div>

      {/* Sheet Header (Tabs / Summary) */}
      {header && <div className="px-5 shrink-0">{header}</div>}

      {/* Scrollable Sheet Body */}
      <div
        ref={bodyRef}
        className={`flex-1 px-5 pb-4 no-scrollbar ${
          snap === 'peek' ? 'overflow-hidden opacity-0 pointer-events-none' : 'overflow-y-auto opacity-100'
        } transition-opacity duration-200`}
      >
        {children}
      </div>

      {/* Optional Sticky Footer inside sheet */}
      {footer && (
        <div className="px-5 pt-2.5 pb-4 bg-white border-t border-[#F2F4F6] shrink-0">
          {footer}
        </div>
      )}
    </section>
  );
}
