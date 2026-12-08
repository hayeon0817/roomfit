import { AlertCircle, CheckCircle2, ChevronRight, Sparkles } from 'lucide-react';
import { formatKrw } from '../../data/mockProducts';

interface BudgetGaugePillProps {
  currentTotal: number;
  budget: number;
  itemCount: number;
  onEditBudget: () => void;
  onOptimizeOverBudget?: () => void;
}

export function BudgetGaugePill({
  currentTotal,
  budget,
  itemCount,
  onEditBudget,
  onOptimizeOverBudget,
}: BudgetGaugePillProps) {
  const safeBudget = Math.max(budget, 1);
  const ratio = currentTotal / safeBudget;
  const percent = Math.min(Math.round(ratio * 100), 100);
  const rawPercent = Math.round(ratio * 100);
  const diff = budget - currentTotal;

  const isOver = currentTotal > budget;
  const isWarning = !isOver && ratio >= 0.85;

  const barColor = isOver
    ? '#F04452'
    : isWarning
      ? '#FF9800'
      : '#3182F6';

  const statusTextColor = isOver
    ? 'text-[#F04452]'
    : isWarning
      ? 'text-[#E67E00]'
      : 'text-[#3182F6]';

  const badgeBg = isOver
    ? 'bg-[#FFEBEE] text-[#F04452]'
    : isWarning
      ? 'bg-[#FFF4E5] text-[#E67E00]'
      : 'bg-[#E8F3FF] text-[#3182F6]';

  return (
    <div className="bg-white/95 backdrop-blur-md rounded-[20px] px-4 py-3 shadow-[0_8px_24px_rgba(25,31,40,0.10)] border border-white/60 transition-colors duration-200">
      <div className="flex items-center justify-between gap-2">
        <button
          type="button"
          onClick={onEditBudget}
          className="flex items-center gap-1.5 text-left group cursor-pointer"
        >
          <span className="text-[12px] font-semibold text-[#4E5968]">
            예산 현황
          </span>
          <span
            className={`text-[11px] font-bold px-2 py-0.5 rounded-full tabular-nums ${badgeBg}`}
          >
            {rawPercent}%
          </span>
          <ChevronRight className="w-3.5 h-3.5 text-[#8B95A1] group-hover:translate-x-0.5 transition-transform" />
        </button>

        <div className="text-right tabular-nums">
          <span className={`text-[14px] font-bold ${isOver ? 'text-[#F04452]' : 'text-[#191F28]'}`}>
            {formatKrw(currentTotal)}
          </span>
          <span className="text-[12px] font-medium text-[#8B95A1] ml-1">
            / {formatKrw(budget)}
          </span>
        </div>
      </div>

      {/* Progress Track */}
      <div className="mt-2.5 h-[7px] w-full bg-[#F2F4F6] rounded-full overflow-hidden">
        <div
          className="h-full rounded-full transition-all duration-300 ease-out"
          style={{
            width: `${percent}%`,
            backgroundColor: barColor,
          }}
        />
      </div>

      {/* Status Footer */}
      <div className="mt-2 flex items-center justify-between gap-2">
        <div className="flex items-center gap-1.5 min-w-0">
          {isOver ? (
            <AlertCircle className="w-3.5 h-3.5 text-[#F04452] shrink-0" />
          ) : (
            <CheckCircle2
              className="w-3.5 h-3.5 shrink-0"
              style={{ color: isWarning ? '#FF9800' : '#03B26C' }}
            />
          )}
          <span className={`text-[12px] font-semibold truncate tabular-nums ${statusTextColor}`}>
            {isOver
              ? `예산보다 ${formatKrw(Math.abs(diff))} 넘었어요`
              : itemCount === 0
                ? '아래에서 가구를 놓아 예산을 확인해 보세요'
                : isWarning
                  ? `남은 예산 ${formatKrw(diff)} · 거의 다 찼어요`
                  : `예산 여유 ${formatKrw(diff)} (${itemCount}개 배치)`}
          </span>
        </div>

        {isOver && onOptimizeOverBudget && (
          <button
            type="button"
            onClick={onOptimizeOverBudget}
            className="shrink-0 inline-flex items-center gap-1 bg-[#FFEBEE] hover:bg-[#FFD9DF] text-[#F04452] text-[11px] font-bold px-2.5 py-1 rounded-full transition-colors cursor-pointer"
          >
            <Sparkles className="w-3 h-3" />
            줄이는 조합 보기
          </button>
        )}
      </div>
    </div>
  );
}
