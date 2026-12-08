import {
  Bell,
  ChevronRight,
  CreditCard,
  LogIn,
  LogOut,
  MapPin,
  Package,
  ShieldCheck,
  Truck,
} from 'lucide-react';
import type {
  OrderRecord,
  PlacedItem,
  SpaceConfig,
  UserProfile,
} from '../types/interior';
import { formatKrw } from '../data/mockProducts';
import { TossCard } from '../components/ui/TossCard';
import { RoomFitLogoLockup } from '../components/ui/RoomFitLogo';

interface MyPageScreenProps {
  user: UserProfile;
  space: SpaceConfig;
  placedItems: PlacedItem[];
  activeOrder: OrderRecord | null;
  onOpenEditor: () => void;
  onOpenOrders: () => void;
  onOpenCheckout: () => void;
  onRequestLogin: () => void;
  onLogout: () => void;
  onReplaySplash: () => void;
}

const PROVIDER_LABELS: Record<UserProfile['provider'], string> = {
  toss: '토스 아이디 연동',
  kakao: '카카오 간편 로그인',
  email: '이메일 회원',
  guest: '비회원 체험 중',
};

export function MyPageScreen({
  user,
  space,
  placedItems,
  activeOrder,
  onOpenEditor,
  onOpenOrders,
  onOpenCheckout,
  onRequestLogin,
  onLogout,
  onReplaySplash,
}: MyPageScreenProps) {
  const isGuest = user.provider === 'guest';
  const placedTotal = placedItems.reduce(
    (sum, i) => sum + i.product.price + i.product.shippingFee,
    0
  );

  return (
    <div className="flex flex-col h-full bg-[#F2F4F6]">
      {/* Header */}
      <header className="px-5 pt-4 pb-3 bg-white border-b border-[#F2F4F6] flex items-center justify-between shrink-0">
        <h1 className="text-[20px] font-bold tracking-[-0.02em] text-[#191F28]">
          마이페이지
        </h1>
        <span className="text-[12px] font-semibold text-[#8B95A1]">
          v1.0 RoomFit
        </span>
      </header>

      <main className="flex-1 overflow-y-auto px-5 pt-4 pb-8 space-y-4 no-scrollbar">
        {/* User Profile Card */}
        <TossCard padding="md">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-3.5 min-w-0">
              <div className="w-14 h-14 rounded-full bg-[#E8F3FF] text-[#3182F6] text-[20px] font-extrabold flex items-center justify-center shrink-0">
                {user.avatarInitial}
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-1.5">
                  <h2 className="text-[18px] font-bold text-[#191F28] truncate">
                    {user.name}님
                  </h2>
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-[#F2F4F6] text-[#4E5968] shrink-0">
                    {PROVIDER_LABELS[user.provider]}
                  </span>
                </div>
                <p className="mt-0.5 text-[13px] font-medium text-[#8B95A1] truncate">
                  {user.email}
                </p>
              </div>
            </div>

            {isGuest ? (
              <button
                type="button"
                onClick={onRequestLogin}
                className="shrink-0 h-9 px-3.5 rounded-full bg-[#3182F6] hover:bg-[#1B64DA] text-white text-[12px] font-bold inline-flex items-center gap-1 cursor-pointer transition-colors"
              >
                <LogIn className="w-3.5 h-3.5" />
                로그인
              </button>
            ) : (
              <button
                type="button"
                onClick={onLogout}
                className="shrink-0 h-9 px-3 rounded-full bg-[#F2F4F6] hover:bg-[#E5E8EB] text-[#4E5968] text-[12px] font-bold inline-flex items-center gap-1 cursor-pointer transition-colors"
              >
                <LogOut className="w-3.5 h-3.5" />
                로그아웃
              </button>
            )}
          </div>

          {/* Quick Stats Row */}
          <div className="mt-4 pt-4 border-t border-[#F2F4F6] grid grid-cols-3 gap-2 text-center tabular-nums">
            <div className="p-2.5 rounded-[14px] bg-[#F9FAFB]">
              <div className="text-[11px] font-semibold text-[#8B95A1]">
                룸핏 포인트
              </div>
              <div className="mt-0.5 text-[15px] font-bold text-[#3182F6]">
                {user.points.toLocaleString('ko-KR')}P
              </div>
            </div>
            <div className="p-2.5 rounded-[14px] bg-[#F9FAFB]">
              <div className="text-[11px] font-semibold text-[#8B95A1]">
                배치한 가구
              </div>
              <div className="mt-0.5 text-[15px] font-bold text-[#191F28]">
                {placedItems.length}개
              </div>
            </div>
            <div className="p-2.5 rounded-[14px] bg-[#F9FAFB]">
              <div className="text-[11px] font-semibold text-[#8B95A1]">
                진행 주문
              </div>
              <div className="mt-0.5 text-[15px] font-bold text-[#03B26C]">
                {activeOrder ? '1건' : '0건'}
              </div>
            </div>
          </div>
        </TossCard>

        {/* Saved Current Space Project Card */}
        <TossCard padding="md" className="space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-[16px] font-bold text-[#191F28]">
              내 공간 프로젝트
            </h3>
            <span className="text-[12px] font-semibold text-[#3182F6]">
              자동 저장됨
            </span>
          </div>

          <div
            onClick={onOpenEditor}
            className="p-3 rounded-[16px] bg-[#F9FAFB] hover:bg-[#F2F4F6] flex items-center justify-between gap-3 cursor-pointer transition-colors"
          >
            <div className="flex items-center gap-3 min-w-0">
              <img
                src={space.imageUrl || '/rooms/sample-attic.jpg'}
                alt={space.name}
                className="w-14 h-14 rounded-[14px] object-cover shrink-0"
              />
              <div className="min-w-0">
                <p className="text-[15px] font-bold text-[#191F28] truncate">
                  {space.name || '2층 다락방'}
                </p>
                <p className="text-[12px] font-semibold text-[#4E5968] tabular-nums mt-0.5">
                  예산 {formatKrw(space.budget)} · 배치 {placedItems.length}개
                </p>
                <p className="text-[11px] font-medium text-[#8B95A1] tabular-nums">
                  현재 예상 합계 {formatKrw(placedTotal)}
                </p>
              </div>
            </div>
            <ChevronRight className="w-4 h-4 text-[#8B95A1] shrink-0" />
          </div>
        </TossCard>

        {/* Order & Delivery Tracking Card */}
        <TossCard padding="md" className="space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-[16px] font-bold text-[#191F28]">
              주문 · 배송 현황
            </h3>
            {activeOrder && (
              <span className="text-[11px] font-bold text-[#03B26C] bg-[#E6F8F0] px-2 py-0.5 rounded-full">
                배송 추적 가능
              </span>
            )}
          </div>

          {activeOrder ? (
            <button
              type="button"
              onClick={onOpenOrders}
              className="w-full p-3.5 rounded-[16px] bg-[#E8F3FF]/60 hover:bg-[#E8F3FF] flex items-center justify-between gap-3 text-left transition-colors cursor-pointer"
            >
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-10 h-10 rounded-[12px] bg-[#3182F6] text-white flex items-center justify-center shrink-0">
                  <Truck className="w-5 h-5" />
                </div>
                <div className="min-w-0">
                  <p className="text-[14px] font-bold text-[#191F28] truncate">
                    {activeOrder.spaceName} ({activeOrder.items.length}개 상품)
                  </p>
                  <p className="text-[12px] font-semibold text-[#3182F6] tabular-nums">
                    {activeOrder.orderNumber} · {formatKrw(activeOrder.totalAmount)}
                  </p>
                </div>
              </div>
              <ChevronRight className="w-4 h-4 text-[#3182F6] shrink-0" />
            </button>
          ) : (
            <div className="p-4 rounded-[16px] bg-[#F9FAFB] flex items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-[12px] bg-white text-[#8B95A1] flex items-center justify-center">
                  <Package className="w-5 h-5" />
                </div>
                <div>
                  <p className="text-[13px] font-bold text-[#191F28]">
                    진행 중인 주문이 없어요
                  </p>
                  <p className="text-[11px] font-medium text-[#8B95A1]">
                    {placedItems.length > 0
                      ? `배치한 ${placedItems.length}개 상품을 바로 결제할 수 있어요`
                      : '스튜디오에서 가구를 배치해 보세요'}
                  </p>
                </div>
              </div>
              {placedItems.length > 0 && (
                <button
                  type="button"
                  onClick={onOpenCheckout}
                  className="shrink-0 h-8 px-3 rounded-full bg-[#3182F6] text-white text-[12px] font-bold cursor-pointer"
                >
                  결제하기
                </button>
              )}
            </div>
          )}
        </TossCard>

        {/* Toss-Style Settings Menu List */}
        <TossCard padding="none" className="overflow-hidden divide-y divide-[#F2F4F6]">
          {[
            {
              icon: MapPin,
              label: '기본 배송지 관리',
              value: '서울 강남구 테헤란로 142',
            },
            {
              icon: CreditCard,
              label: '결제 수단 (토스페이먼츠)',
              value: '토스페이 연결됨',
            },
            {
              icon: Bell,
              label: '배송 · 가격 변동 알림',
              value: '켜짐',
            },
            {
              icon: ShieldCheck,
              label: '개인정보 및 계정 보안',
              value: isGuest ? '로그인 필요' : '안전',
            },
          ].map((row) => {
            const Icon = row.icon;
            return (
              <div
                key={row.label}
                className="px-5 py-3.5 flex items-center justify-between gap-3"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <Icon className="w-4 h-4 text-[#4E5968] shrink-0" />
                  <span className="text-[14px] font-semibold text-[#191F28] truncate">
                    {row.label}
                  </span>
                </div>
                <div className="flex items-center gap-1 text-[12px] font-semibold text-[#8B95A1] shrink-0">
                  <span>{row.value}</span>
                  <ChevronRight className="w-3.5 h-3.5" />
                </div>
              </div>
            );
          })}
        </TossCard>

        {/* Promo Footer with 1-tap Splash Replay */}
        <div className="px-2 py-1 flex items-center justify-between text-[12px] font-semibold text-[#8B95A1]">
          <RoomFitLogoLockup size="sm" />
          <button
            type="button"
            onClick={onReplaySplash}
            className="text-[#3182F6] hover:underline cursor-pointer"
          >
            스플래시 다시 보기
          </button>
        </div>
      </main>
    </div>
  );
}
