import { useMemo, useState } from 'react';
import {
  ArrowLeft,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Copy,
  ExternalLink,
  Home,
  Package,
  RefreshCw,
  Sparkles,
  Truck,
} from 'lucide-react';
import type { OrderRecord } from '../types/interior';
import { formatKrw } from '../data/mockProducts';
import {
  PAYMENT_METHOD_LABELS,
  STATUS_STEPS,
  getStatusIndex,
} from '../utils/orders';
import { ProductThumb } from '../components/ui/ProductThumb';
import { TossButton } from '../components/ui/TossButton';
import { TossCard } from '../components/ui/TossCard';

interface OrderTrackingScreenProps {
  order: OrderRecord | null;
  onGoHome: () => void;
  onGoEditor: () => void;
  onSimulateNextStep: () => void;
}

export function OrderTrackingScreen({
  order,
  onGoHome,
  onGoEditor,
  onSimulateNextStep,
}: OrderTrackingScreenProps) {
  const [expandedItemId, setExpandedItemId] = useState<string | null>(
    order?.items[0]?.id ?? null
  );
  const [copiedTracking, setCopiedTracking] = useState<string | null>(null);

  const summary = useMemo(() => {
    if (!order || order.items.length === 0) {
      return {
        deliveredCount: 0,
        inTransitCount: 0,
        totalProgress: 0,
        finalArrivalLabel: '-',
        allDelivered: false,
      };
    }

    let deliveredCount = 0;
    let inTransitCount = 0;
    let progressSum = 0;
    let latestItem = order.items[0];

    for (const item of order.items) {
      const step = STATUS_STEPS[getStatusIndex(item.status)] ?? STATUS_STEPS[0];
      progressSum += step.progress;
      if (item.status === 'DELIVERED') deliveredCount += 1;
      else if (item.status === 'IN_TRANSIT' || item.status === 'SHIPPED')
        inTransitCount += 1;

      if (item.estimatedDays > latestItem.estimatedDays) {
        latestItem = item;
      }
    }

    return {
      deliveredCount,
      inTransitCount,
      totalProgress: Math.round(progressSum / order.items.length),
      finalArrivalLabel: latestItem.estimatedArrivalLabel,
      allDelivered: deliveredCount === order.items.length,
    };
  }, [order]);

  const handleCopyTracking = (tracking: string) => {
    if (navigator.clipboard) {
      navigator.clipboard.writeText(tracking).catch(() => {});
    }
    setCopiedTracking(tracking);
    window.setTimeout(() => setCopiedTracking(null), 1800);
  };

  if (!order) {
    return (
      <div className="flex flex-col h-full bg-[#F2F4F6] items-center justify-center px-6 text-center">
        <div className="w-14 h-14 rounded-[18px] bg-white flex items-center justify-center text-[#8B95A1] mb-4">
          <Package className="w-7 h-7" />
        </div>
        <h2 className="text-[18px] font-bold text-[#191F28]">
          아직 진행 중인 주문이 없어요
        </h2>
        <p className="mt-1.5 text-[14px] text-[#4E5968]">
          에디터에서 마음에 드는 가구를 배치하고 한 번에 결제해 보세요.
        </p>
        <div className="mt-5 w-full max-w-[240px]">
          <TossButton fullWidth size="md" onClick={onGoEditor}>
            에디터로 돌아가기
          </TossButton>
        </div>
      </div>
    );
  }

  return (
    <div className="relative flex flex-col h-full bg-[#F2F4F6] animate-screen-in">
      {/* Top Bar */}
      <header className="px-4 pt-4 pb-3 bg-white flex items-center justify-between shrink-0 border-b border-[#F2F4F6]">
        <button
          type="button"
          onClick={onGoHome}
          aria-label="홈으로 이동"
          className="w-9 h-9 rounded-full hover:bg-[#F2F4F6] flex items-center justify-center text-[#191F28] cursor-pointer transition-colors"
        >
          <ArrowLeft className="w-5 h-5" />
        </button>
        <h1 className="text-[17px] font-bold text-[#191F28]">주문 · 배송 관리</h1>
        <button
          type="button"
          onClick={onGoEditor}
          className="text-[12px] font-bold text-[#3182F6] bg-[#E8F3FF] hover:bg-[#D7E9FF] px-3 py-1.5 rounded-full cursor-pointer transition-colors"
        >
          에디터
        </button>
      </header>

      {/* Scrollable Body */}
      <main className="flex-1 overflow-y-auto px-5 pt-4 pb-28 space-y-3.5 no-scrollbar">
        {/* Project Completion Progress Hero Card */}
        <TossCard padding="md" className="space-y-4">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <img
                src={order.spaceImageUrl}
                alt={order.spaceName}
                className="w-12 h-12 rounded-[14px] object-cover shrink-0"
              />
              <div className="min-w-0">
                <div className="flex items-center gap-1.5">
                  <span className="text-[11px] font-bold text-[#03B26C] bg-[#E6F8F0] px-2 py-0.5 rounded-full">
                    결제 완료
                  </span>
                  <span className="text-[11px] font-semibold text-[#8B95A1] tabular-nums truncate">
                    {order.orderNumber}
                  </span>
                </div>
                <h2 className="mt-1 text-[17px] font-bold text-[#191F28] truncate">
                  {order.spaceName} 프로젝트
                </h2>
              </div>
            </div>
            <span className="text-[18px] font-bold text-[#3182F6] tabular-nums shrink-0">
              {summary.totalProgress}%
            </span>
          </div>

          {/* Headline Status */}
          <div>
            <p className="text-[16px] font-bold text-[#191F28] leading-snug">
              {summary.allDelivered
                ? `${order.spaceName} 가구 ${order.items.length}개가 모두 도착했어요!`
                : `${order.items.length}개 중 ${
                    summary.deliveredCount > 0
                      ? `${summary.deliveredCount}개 도착 · `
                      : ''
                  }${summary.inTransitCount}개 배송 중이에요`}
            </p>
            <p className="mt-1 text-[13px] font-semibold text-[#4E5968]">
              {summary.allDelivered
                ? '에디터 시안 그대로 공간을 완성해 보세요'
                : `모든 가구 도착 예정: ${summary.finalArrivalLabel}`}
            </p>
          </div>

          {/* Overall Progress Bar */}
          <div className="h-[8px] w-full bg-[#F2F4F6] rounded-full overflow-hidden">
            <div
              className="h-full rounded-full transition-all duration-500 ease-out"
              style={{
                width: `${summary.totalProgress}%`,
                backgroundColor: summary.allDelivered ? '#03B26C' : '#3182F6',
              }}
            />
          </div>

          {/* Live Tracking Status Simulator CTA */}
          <div className="flex items-center justify-between gap-2 pt-1">
            <span className="text-[12px] font-semibold text-[#8B95A1] tabular-nums">
              {formatKrw(order.totalAmount)} ·{' '}
              {PAYMENT_METHOD_LABELS[order.paymentMethod]}
            </span>

            {!summary.allDelivered ? (
              <button
                type="button"
                onClick={onSimulateNextStep}
                className="inline-flex items-center gap-1.5 h-8 px-3 rounded-full bg-[#E8F3FF] hover:bg-[#D7E9FF] text-[#3182F6] text-[12px] font-bold cursor-pointer transition-colors active:scale-95"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                실시간 배송 갱신
              </button>
            ) : (
              <span className="inline-flex items-center gap-1 text-[12px] font-bold text-[#03B26C]">
                <CheckCircle2 className="w-4 h-4" />
                공간 완성 준비 끝
              </span>
            )}
          </div>
        </TossCard>

        {/* Per-Merchant Sub-Order Tracking Cards */}
        <div className="space-y-3">
          <div className="flex items-center justify-between px-1">
            <h3 className="text-[15px] font-bold text-[#191F28]">
              판매처별 실시간 배송 현황 ({order.items.length})
            </h3>
            <span className="text-[12px] font-semibold text-[#8B95A1]">
              스마트택배 연동
            </span>
          </div>

          {order.items.map((sub) => {
            const currentIdx = getStatusIndex(sub.status);
            const currentLabel = STATUS_STEPS[currentIdx]?.label ?? '결제완료';
            const isExpanded = expandedItemId === sub.id;
            const isDelivered = sub.status === 'DELIVERED';

            return (
              <TossCard key={sub.id} padding="md" className="space-y-3.5">
                {/* Product & Status Row */}
                <div className="flex items-start justify-between gap-2.5">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <ProductThumb
                      imageUrl={sub.product.imageUrl}
                      alt={sub.product.name}
                      size="sm"
                    />
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        <span
                          className="text-[10px] font-bold px-1.5 py-0.5 rounded-md shrink-0"
                          style={{
                            backgroundColor: sub.product.merchantBadgeBg,
                            color: sub.product.merchantBadgeText,
                          }}
                        >
                          {sub.product.merchant}
                        </span>
                        <span
                          className={`text-[11px] font-bold ${
                            isDelivered ? 'text-[#03B26C]' : 'text-[#3182F6]'
                          }`}
                        >
                          {currentLabel}
                        </span>
                      </div>
                      <p className="mt-0.5 text-[14px] font-bold text-[#191F28] truncate">
                        {sub.product.name}
                      </p>
                      <p className="text-[12px] font-medium text-[#8B95A1] tabular-nums">
                        {isDelivered
                          ? '배송 완료됨'
                          : `${sub.estimatedArrivalLabel} 도착 예정`}
                      </p>
                    </div>
                  </div>
                </div>

                {/* 5-Stage Toss Timeline Stepper */}
                <div className="pt-1">
                  <div className="grid grid-cols-5 gap-1">
                    {STATUS_STEPS.map((step, idx) => {
                      const passed = idx <= currentIdx;
                      return (
                        <div key={step.key} className="space-y-1.5">
                          <div
                            className={`h-[5px] rounded-full transition-colors duration-300 ${
                              passed
                                ? isDelivered
                                  ? 'bg-[#03B26C]'
                                  : 'bg-[#3182F6]'
                                : 'bg-[#E5E8EB]'
                            }`}
                          />
                          <div
                            className={`text-[10px] text-center font-bold ${
                              passed ? 'text-[#191F28]' : 'text-[#B0B8C1]'
                            }`}
                          >
                            {step.label}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* Courier & Copyable Tracking Number Row */}
                <div className="flex items-center justify-between gap-2 pt-2 border-t border-[#F2F4F6]">
                  <div className="flex items-center gap-1.5 text-[12px] text-[#4E5968] min-w-0">
                    <Truck className="w-3.5 h-3.5 text-[#8B95A1] shrink-0" />
                    <span className="font-semibold shrink-0">{sub.courierName}</span>
                    <button
                      type="button"
                      onClick={() => handleCopyTracking(sub.trackingNumber)}
                      className="inline-flex items-center gap-1 text-[#8B95A1] hover:text-[#3182F6] tabular-nums truncate cursor-pointer"
                    >
                      <span>{sub.trackingNumber}</span>
                      {copiedTracking === sub.trackingNumber ? (
                        <Check className="w-3 h-3 text-[#03B26C]" />
                      ) : (
                        <Copy className="w-3 h-3" />
                      )}
                    </button>
                  </div>

                  <button
                    type="button"
                    onClick={() =>
                      setExpandedItemId(isExpanded ? null : sub.id)
                    }
                    className="inline-flex items-center gap-0.5 text-[12px] font-bold text-[#4E5968] hover:text-[#191F28] cursor-pointer shrink-0"
                  >
                    <span>상세</span>
                    {isExpanded ? (
                      <ChevronUp className="w-3.5 h-3.5" />
                    ) : (
                      <ChevronDown className="w-3.5 h-3.5" />
                    )}
                  </button>
                </div>

                {/* Expandable Tracking Events Timeline */}
                {isExpanded && (
                  <div className="bg-[#F9FAFB] rounded-[14px] p-3 space-y-2.5">
                    {[...sub.events].reverse().map((ev, i) => (
                      <div key={`${ev.time}-${i}`} className="flex items-start gap-2.5">
                        <div
                          className={`mt-1.5 w-2 h-2 rounded-full shrink-0 ${
                            i === 0 ? 'bg-[#3182F6]' : 'bg-[#CBD2D9]'
                          }`}
                        />
                        <div className="min-w-0">
                          <div className="text-[12px] font-bold text-[#191F28]">
                            {ev.description}
                          </div>
                          <div className="text-[11px] font-medium text-[#8B95A1] tabular-nums">
                            {ev.location} · {ev.time}
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </TossCard>
            );
          })}
        </div>

        {/* External Purchase Reminder if any */}
        {order.externalItems.length > 0 && (
          <TossCard padding="md" className="space-y-2.5">
            <div className="flex items-center justify-between">
              <h3 className="text-[14px] font-bold text-[#191F28]">
                별도 구매 체크리스트 ({order.externalItems.length})
              </h3>
              <span className="text-[11px] font-semibold text-[#E67E00]">
                외부몰 링크
              </span>
            </div>
            {order.externalItems.map((ext) => (
              <div
                key={ext.instanceId}
                className="flex items-center justify-between gap-2 text-[13px] bg-[#F9FAFB] rounded-[12px] p-2.5"
              >
                <span className="font-semibold text-[#4E5968] truncate">
                  [{ext.product.merchant}] {ext.product.shortName}
                </span>
                <a
                  href={ext.product.productUrl || '#'}
                  target="_blank"
                  rel="noreferrer"
                  className="text-[12px] font-bold text-[#3182F6] inline-flex items-center gap-1 shrink-0"
                >
                  구매하기
                  <ExternalLink className="w-3 h-3" />
                </a>
              </div>
            ))}
          </TossCard>
        )}
      </main>

      {/* Bottom Fixed Action Bar */}
      <div className="absolute inset-x-0 bottom-0 z-20 px-5 pt-5 pb-5 bg-gradient-to-t from-[#F2F4F6] via-[#F2F4F6]/95 to-transparent pointer-events-none">
        <div className="pointer-events-auto grid grid-cols-2 gap-2">
          <TossButton variant="secondary" size="md" onClick={onGoHome}>
            <Home className="w-4 h-4" />
            홈으로
          </TossButton>
          <TossButton size="md" onClick={onGoEditor}>
            <Sparkles className="w-4 h-4" />
            공간 다시 꾸미기
          </TossButton>
        </div>
      </div>
    </div>
  );
}
