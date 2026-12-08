import { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  Building2,
  Check,
  CheckCircle2,
  CreditCard,
  ExternalLink,
  MapPin,
  ShieldCheck,
  Sparkles,
  Truck,
  Wallet,
} from 'lucide-react';
import type {
  OrderRecord,
  PaymentMethod,
  PlacedItem,
  ShippingAddress,
  SpaceConfig,
} from '../types/interior';
import { FULFILLMENT_LABELS, formatKrw } from '../data/mockProducts';
import {
  PAYMENT_METHOD_LABELS,
  createOrderFromCheckout,
  formatArrivalDate,
} from '../utils/orders';
import { ProductThumb } from '../components/ui/ProductThumb';
import { TossButton } from '../components/ui/TossButton';
import { TossCard } from '../components/ui/TossCard';

interface CheckoutScreenProps {
  space: SpaceConfig;
  placedItems: PlacedItem[];
  onBackEditor: () => void;
  onCompleteOrder: (order: OrderRecord) => void;
}

const DELIVERY_MEMOS = [
  '문 앞에 놓아주세요',
  '배송 전 미리 연락 부탁드려요',
  '경비실에 맡겨주세요',
  '엘리베이터 이용 가능합니다',
];

const CARD_ISSUERS = ['토스뱅크카드', '현대카드', '신한카드', '삼성카드'];

export function CheckoutScreen({
  space,
  placedItems,
  onBackEditor,
  onCompleteOrder,
}: CheckoutScreenProps) {
  const [isVerifying, setIsVerifying] = useState(true);
  const [isApproving, setIsApproving] = useState(false);
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('tosspay');
  const [selectedCard, setSelectedCard] = useState<string>(CARD_ISSUERS[0]);
  const [address, setAddress] = useState<ShippingAddress>({
    recipient: '김룸핏',
    phone: '010-4821-9032',
    addressMain: '서울특별시 강남구 테헤란로 142',
    addressDetail: '역삼아르누보 1204호',
    memo: DELIVERY_MEMOS[0],
  });

  // Pre-checkout live price/stock sync shimmer (Section 3.7)
  useEffect(() => {
    const t = window.setTimeout(() => setIsVerifying(false), 580);
    return () => window.clearTimeout(t);
  }, []);

  // Split integrated-checkout items vs external-link items (Section 3.7 & Section 9)
  const payableItems = useMemo(
    () =>
      placedItems.filter((item) => item.product.fulfillmentType !== 'EXTERNAL_LINK'),
    [placedItems]
  );

  const externalItems = useMemo(
    () =>
      placedItems.filter((item) => item.product.fulfillmentType === 'EXTERNAL_LINK'),
    [placedItems]
  );

  // Simulate realistic live price drop on the first payable item during pre-checkout sync
  const discountMap = useMemo(() => {
    const map: Record<string, number> = {};
    const first = payableItems[0];
    if (first && first.product.price >= 50000) {
      map[first.instanceId] = 5000;
    }
    return map;
  }, [payableItems]);

  const totalDiscount = useMemo(
    () => Object.values(discountMap).reduce((a, b) => a + b, 0),
    [discountMap]
  );

  const discountedItemName = payableItems[0]?.product.shortName ?? null;

  // Group payable items by merchant
  const merchantGroups = useMemo(() => {
    const map: Record<
      string,
      {
        merchant: string;
        badgeBg: string;
        badgeText: string;
        items: PlacedItem[];
        productSum: number;
        shippingSum: number;
        maxDeliveryDays: number;
      }
    > = {};

    for (const item of payableItems) {
      const m = item.product.merchant;
      if (!map[m]) {
        map[m] = {
          merchant: m,
          badgeBg: item.product.merchantBadgeBg,
          badgeText: item.product.merchantBadgeText,
          items: [],
          productSum: 0,
          shippingSum: 0,
          maxDeliveryDays: item.product.deliveryDays,
        };
      }
      const discount = discountMap[item.instanceId] ?? 0;
      map[m].items.push(item);
      map[m].productSum += Math.max(0, item.product.price - discount);
      map[m].shippingSum += item.product.shippingFee;
      map[m].maxDeliveryDays = Math.max(
        map[m].maxDeliveryDays,
        item.product.deliveryDays
      );
    }
    return Object.values(map);
  }, [payableItems, discountMap]);

  const payableProductSum = merchantGroups.reduce((s, g) => s + g.productSum, 0);
  const payableShippingSum = merchantGroups.reduce((s, g) => s + g.shippingSum, 0);
  const finalPayableTotal = payableProductSum + payableShippingSum;

  const maxArrivalDays = payableItems.reduce(
    (max, i) => Math.max(max, i.product.deliveryDays),
    2
  );
  const budgetDiff = space.budget - finalPayableTotal;

  const handlePay = () => {
    if (payableItems.length === 0 || isApproving) return;
    setIsApproving(true);
    window.setTimeout(() => {
      const order = createOrderFromCheckout({
        space,
        payableItems,
        externalItems,
        discountMap,
        paymentMethod,
        shippingAddress: address,
      });
      setIsApproving(false);
      onCompleteOrder(order);
    }, 900);
  };

  return (
    <div className="relative flex flex-col h-full bg-[#F2F4F6] animate-screen-in">
      {/* Top Bar */}
      <header className="px-4 pt-4 pb-3 bg-white flex items-center justify-between shrink-0 border-b border-[#F2F4F6]">
        <button
          type="button"
          onClick={onBackEditor}
          aria-label="에디터로 돌아가기"
          className="w-9 h-9 rounded-full hover:bg-[#F2F4F6] flex items-center justify-center text-[#191F28] cursor-pointer transition-colors"
        >
          <ArrowLeft className="w-5 h-5" />
        </button>
        <h1 className="text-[17px] font-bold text-[#191F28]">원스톱 통합 결제</h1>
        <div className="w-9" />
      </header>

      {/* Scrollable Checkout Body */}
      <main className="flex-1 overflow-y-auto px-5 pt-4 pb-32 space-y-3.5 no-scrollbar">
        {/* Pre-Checkout Price & Stock Verification Banner */}
        {isVerifying ? (
          <TossCard padding="md" className="space-y-2.5">
            <div className="flex items-center gap-2 text-[13px] font-bold text-[#3182F6]">
              <Sparkles className="w-4 h-4 animate-pulse" />
              <span>판매처별 최신 가격과 재고를 실시간으로 확인하고 있어요...</span>
            </div>
            <div className="h-3 w-4/5 rounded-full skeleton-shimmer" />
            <div className="h-3 w-1/2 rounded-full skeleton-shimmer" />
          </TossCard>
        ) : (
          totalDiscount > 0 &&
          discountedItemName && (
            <div className="bg-[#E6F8F0] rounded-[18px] px-4 py-3 flex items-start gap-2.5">
              <CheckCircle2 className="w-4 h-4 text-[#03B26C] shrink-0 mt-0.5" />
              <div className="text-[13px] font-semibold text-[#191F28] leading-snug">
                <span className="text-[#03B26C] font-bold">
                  {discountedItemName} 가격이 {formatKrw(totalDiscount)} 내려갔어요!
                </span>
                <p className="text-[12px] text-[#4E5968] mt-0.5">
                  결제 직전 동기화로 최신 할인가와 재고 상태를 자동 반영했어요.
                </p>
              </div>
            </div>
          )
        )}

        {/* Project & Budget Summary Card */}
        <TossCard padding="md">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <img
                src={space.imageUrl || '/sample-attic.jpg'}
                alt={space.name}
                className="w-12 h-12 rounded-[14px] object-cover shrink-0"
              />
              <div className="min-w-0">
                <p className="text-[12px] font-semibold text-[#8B95A1]">
                  공간 프로젝트 통합 주문
                </p>
                <h2 className="text-[16px] font-bold text-[#191F28] truncate">
                  {space.name || '2층 다락방'} 꾸미기
                </h2>
                <p className="text-[12px] font-semibold text-[#4E5968] tabular-nums">
                  앱 통합결제 {payableItems.length}개 ({merchantGroups.length}개 판매처)
                </p>
              </div>
            </div>
          </div>

          <div
            className={`mt-3.5 px-3.5 py-2.5 rounded-[14px] flex items-center justify-between text-[13px] font-bold tabular-nums ${
              budgetDiff >= 0
                ? 'bg-[#E8F3FF] text-[#3182F6]'
                : 'bg-[#FFEBEE] text-[#F04452]'
            }`}
          >
            <span>
              {budgetDiff >= 0
                ? `예산보다 ${formatKrw(budgetDiff)} 아꼈어요`
                : `예산보다 ${formatKrw(Math.abs(budgetDiff))} 초과됐어요`}
            </span>
            <span className="text-[11px] font-semibold opacity-90">
              {formatArrivalDate(maxArrivalDays)} 완성 예정
            </span>
          </div>
        </TossCard>

        {/* Merchant Grouped Payable Items */}
        <TossCard padding="md" className="space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-[16px] font-bold text-[#191F28]">
              한 번에 결제할 상품 ({payableItems.length})
            </h3>
            <span className="text-[12px] font-semibold text-[#03B26C] inline-flex items-center gap-1">
              <Truck className="w-3.5 h-3.5" />
              송장 통합 추적
            </span>
          </div>

          {merchantGroups.length === 0 ? (
            <div className="py-6 text-center text-[13px] text-[#8B95A1]">
              앱에서 바로 결제할 상품이 없어요.
            </div>
          ) : (
            <div className="space-y-3">
              {merchantGroups.map((group) => (
                <div
                  key={group.merchant}
                  className="p-3.5 rounded-[16px] bg-[#F9FAFB] space-y-3"
                >
                  <div className="flex items-center justify-between gap-2 pb-2 border-b border-[#E5E8EB]/70">
                    <div className="flex items-center gap-1.5">
                      <span
                        className="text-[11px] font-bold px-2 py-0.5 rounded-md"
                        style={{
                          backgroundColor: group.badgeBg,
                          color: group.badgeText,
                        }}
                      >
                        {group.merchant}
                      </span>
                      <span className="text-[11px] font-semibold text-[#4E5968]">
                        {formatArrivalDate(group.maxDeliveryDays)} 도착 예정
                      </span>
                    </div>
                    <span className="text-[11px] font-semibold text-[#8B95A1] tabular-nums">
                      배송비{' '}
                      {group.shippingSum === 0
                        ? '무료'
                        : formatKrw(group.shippingSum)}
                    </span>
                  </div>

                  {group.items.map((item) => {
                    const discount = discountMap[item.instanceId] ?? 0;
                    const finalUnit = Math.max(0, item.product.price - discount);
                    const fulfillment =
                      FULFILLMENT_LABELS[item.product.fulfillmentType];
                    return (
                      <div
                        key={item.instanceId}
                        className="flex items-center justify-between gap-2.5"
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <ProductThumb
                            imageUrl={item.product.imageUrl}
                            alt={item.product.name}
                            size="sm"
                          />
                          <div className="min-w-0">
                            <p className="text-[13px] font-bold text-[#191F28] truncate">
                              {item.product.name}
                            </p>
                            <div className="flex items-center gap-1.5 mt-0.5">
                              <span
                                className="text-[10px] font-bold px-1.5 py-0.5 rounded"
                                style={{
                                  backgroundColor: fulfillment.bg,
                                  color: fulfillment.text,
                                }}
                              >
                                {fulfillment.label}
                              </span>
                              <span className="text-[11px] text-[#8B95A1] tabular-nums">
                                {item.product.widthCm}×{item.product.heightCm}cm
                              </span>
                            </div>
                          </div>
                        </div>

                        <div className="text-right shrink-0 tabular-nums">
                          {discount > 0 && (
                            <div className="text-[11px] text-[#8B95A1] line-through">
                              {formatKrw(item.product.price)}
                            </div>
                          )}
                          <div className="text-[13px] font-bold text-[#191F28]">
                            {formatKrw(finalUnit)}
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              ))}
            </div>
          )}
        </TossCard>

        {/* Separate Section for EXTERNAL_LINK Products (Section 3.7 & Section 9) */}
        {externalItems.length > 0 && (
          <TossCard padding="md" className="space-y-3 border border-[#FFE0B2]">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-[15px] font-bold text-[#191F28]">
                  직접 구매가 필요한 {externalItems.length}개 상품
                </h3>
                <p className="text-[12px] font-medium text-[#8B95A1] mt-0.5">
                  외부 URL로 담은 상품은 통합 결제 금액에 합산되지 않아요.
                </p>
              </div>
              <span className="text-[11px] font-bold text-[#E67E00] bg-[#FFF4E5] px-2.5 py-1 rounded-full shrink-0">
                별도 구매
              </span>
            </div>

            <div className="space-y-2">
              {externalItems.map((item) => (
                <div
                  key={item.instanceId}
                  className="p-3 rounded-[14px] bg-[#FFFDF9] border border-[#FFE8C8] flex items-center justify-between gap-2.5"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <ProductThumb
                      imageUrl={item.product.imageUrl}
                      alt={item.product.name}
                      size="sm"
                    />
                    <div className="min-w-0">
                      <p className="text-[13px] font-bold text-[#191F28] truncate">
                        {item.product.name}
                      </p>
                      <p className="text-[12px] font-semibold text-[#4E5968] tabular-nums">
                        {item.product.merchant} · {formatKrw(item.product.price)}
                      </p>
                    </div>
                  </div>
                  <a
                    href={item.product.productUrl || '#'}
                    target="_blank"
                    rel="noreferrer"
                    className="shrink-0 h-8 px-2.5 rounded-[10px] bg-[#FFF4E5] hover:bg-[#FFE6C2] text-[#E67E00] text-[11px] font-bold inline-flex items-center gap-1 transition-colors"
                  >
                    이동
                    <ExternalLink className="w-3 h-3" />
                  </a>
                </div>
              ))}
            </div>
          </TossCard>
        )}

        {/* Shipping Address Card */}
        <TossCard padding="md" className="space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-[16px] font-bold text-[#191F28] inline-flex items-center gap-1.5">
              <MapPin className="w-4 h-4 text-[#3182F6]" />
              배송지
            </h3>
            <span className="text-[12px] font-semibold text-[#3182F6]">
              기본 배송지
            </span>
          </div>

          <div className="p-3.5 rounded-[14px] bg-[#F9FAFB] space-y-1">
            <div className="text-[14px] font-bold text-[#191F28]">
              {address.recipient} ·{' '}
              <span className="font-semibold text-[#4E5968] tabular-nums">
                {address.phone}
              </span>
            </div>
            <p className="text-[13px] font-medium text-[#4E5968]">
              {address.addressMain}, {address.addressDetail}
            </p>
          </div>

          <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
            {DELIVERY_MEMOS.map((memo) => {
              const active = address.memo === memo;
              return (
                <button
                  key={memo}
                  type="button"
                  onClick={() => setAddress((prev) => ({ ...prev, memo }))}
                  className={`shrink-0 px-3 py-1.5 rounded-full text-[12px] font-semibold transition-all cursor-pointer ${
                    active
                      ? 'bg-[#191F28] text-white'
                      : 'bg-[#F2F4F6] text-[#4E5968] hover:bg-[#E5E8EB]'
                  }`}
                >
                  {memo}
                </button>
              );
            })}
          </div>
        </TossCard>

        {/* Toss Payments SDK v2 Style Payment Method Card */}
        <TossCard padding="md" className="space-y-3.5">
          <div className="flex items-center justify-between">
            <h3 className="text-[16px] font-bold text-[#191F28]">결제 수단</h3>
            <span className="inline-flex items-center gap-1 text-[11px] font-bold text-[#3182F6] bg-[#E8F3FF] px-2 py-0.5 rounded-full">
              <ShieldCheck className="w-3 h-3" />
              토스페이먼츠
            </span>
          </div>

          <div className="grid grid-cols-2 gap-2">
            {[
              {
                id: 'tosspay' as const,
                label: '토스페이',
                sub: '2% 즉시 적립',
                icon: Wallet,
              },
              {
                id: 'card' as const,
                label: '신용·체크카드',
                sub: '무이자 최대 6개월',
                icon: CreditCard,
              },
              {
                id: 'transfer' as const,
                label: '계좌이체',
                sub: '수수료 0원',
                icon: Building2,
              },
              {
                id: 'easy_pay' as const,
                label: '간편결제',
                sub: '네이버·카카오페이',
                icon: Sparkles,
              },
            ].map((m) => {
              const Icon = m.icon;
              const active = paymentMethod === m.id;
              return (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => setPaymentMethod(m.id)}
                  className={`p-3 rounded-[15px] text-left transition-all cursor-pointer border ${
                    active
                      ? 'bg-[#E8F3FF] border-[#3182F6]'
                      : 'bg-[#F9FAFB] border-transparent hover:bg-[#F2F4F6]'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <Icon
                      className={`w-4 h-4 ${
                        active ? 'text-[#3182F6]' : 'text-[#4E5968]'
                      }`}
                    />
                    {active && <Check className="w-4 h-4 text-[#3182F6]" />}
                  </div>
                  <div className="mt-2 text-[14px] font-bold text-[#191F28]">
                    {m.label}
                  </div>
                  <div
                    className={`text-[11px] font-semibold mt-0.5 ${
                      active ? 'text-[#3182F6]' : 'text-[#8B95A1]'
                    }`}
                  >
                    {m.sub}
                  </div>
                </button>
              );
            })}
          </div>

          {paymentMethod === 'card' && (
            <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pt-1">
              {CARD_ISSUERS.map((issuer) => {
                const active = selectedCard === issuer;
                return (
                  <button
                    key={issuer}
                    type="button"
                    onClick={() => setSelectedCard(issuer)}
                    className={`shrink-0 px-3 py-1.5 rounded-full text-[12px] font-bold cursor-pointer transition-colors ${
                      active
                        ? 'bg-[#3182F6] text-white'
                        : 'bg-[#F2F4F6] text-[#4E5968]'
                    }`}
                  >
                    {issuer}
                  </button>
                );
              })}
            </div>
          )}
        </TossCard>

        {/* Final Price Breakdown */}
        <TossCard padding="md" className="space-y-2 text-[14px] tabular-nums">
          <div className="flex justify-between text-[#4E5968]">
            <span>상품 금액</span>
            <span className="font-semibold text-[#191F28]">
              {formatKrw(payableProductSum + totalDiscount)}
            </span>
          </div>
          {totalDiscount > 0 && (
            <div className="flex justify-between text-[#03B26C]">
              <span>실시간 최저가 변동 할인</span>
              <span className="font-bold">-{formatKrw(totalDiscount)}</span>
            </div>
          )}
          <div className="flex justify-between text-[#4E5968]">
            <span>판매처 묶음 배송비</span>
            <span className="font-semibold text-[#191F28]">
              {payableShippingSum === 0 ? '무료' : formatKrw(payableShippingSum)}
            </span>
          </div>
          <div className="pt-2.5 mt-1 border-t border-[#F2F4F6] flex justify-between items-baseline">
            <span className="text-[15px] font-bold text-[#191F28]">
              최종 통합 결제 금액
            </span>
            <span className="text-[22px] font-bold text-[#3182F6]">
              {formatKrw(finalPayableTotal)}
            </span>
          </div>
        </TossCard>
      </main>

      {/* Bottom Fixed Checkout CTA */}
      <div className="absolute inset-x-0 bottom-0 z-20 px-5 pt-6 pb-5 bg-gradient-to-t from-[#F2F4F6] via-[#F2F4F6]/95 to-transparent pointer-events-none">
        <div className="pointer-events-auto">
          <TossButton
            fullWidth
            disabled={isVerifying || isApproving || payableItems.length === 0}
            onClick={handlePay}
          >
            <span className="tabular-nums">
              {formatKrw(finalPayableTotal)} {PAYMENT_METHOD_LABELS[paymentMethod]}로
              결제하기
            </span>
          </TossButton>
        </div>
      </div>

      {/* Toss Payments Approval Overlay */}
      {isApproving && (
        <div className="absolute inset-0 z-50 bg-white/95 backdrop-blur-md flex flex-col items-center justify-center px-8 text-center">
          <div className="w-16 h-16 rounded-[22px] bg-[#E8F3FF] text-[#3182F6] flex items-center justify-center mb-5 animate-pulse">
            <ShieldCheck className="w-8 h-8" />
          </div>
          <h2 className="text-[20px] font-bold text-[#191F28]">
            토스페이먼츠로 결제하고 있어요
          </h2>
          <p className="mt-2 text-[14px] font-medium text-[#4E5968]">
            {merchantGroups.length}개 판매처에 주문을 한 번에 전달하고 송장을 연결해요.
          </p>
          <div className="mt-6 w-48 h-1.5 rounded-full bg-[#F2F4F6] overflow-hidden">
            <div className="h-full w-2/3 bg-[#3182F6] rounded-full animate-pulse" />
          </div>
        </div>
      )}
    </div>
  );
}
