import { useState, type FormEvent } from 'react';
import {
  ArrowRight,
  Box,
  CheckCircle2,
  Mail,
  MessageCircle,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import type { UserProfile } from '../types/interior';
import { TossButton } from '../components/ui/TossButton';
import { RoomFitLogoLockup } from '../components/ui/RoomFitLogo';

interface LoginScreenProps {
  onLogin: (user: UserProfile) => void;
}

export function LoginScreen({ onLogin }: LoginScreenProps) {
  const [showEmailForm, setShowEmailForm] = useState(false);
  const [nameInput, setNameInput] = useState('김룸핏');
  const [emailInput, setEmailInput] = useState('roomfit@toss.im');
  const [passwordInput, setPasswordInput] = useState('••••••••');

  const handleQuickLogin = (provider: 'toss' | 'kakao' | 'guest') => {
    if (provider === 'toss') {
      onLogin({
        id: 'user-toss-01',
        name: '김룸핏',
        email: 'roomfit@toss.im',
        provider: 'toss',
        avatarInitial: '룸',
        points: 12500,
      });
      return;
    }
    if (provider === 'kakao') {
      onLogin({
        id: 'user-kakao-01',
        name: '이하연',
        email: 'hayeon@kakao.com',
        provider: 'kakao',
        avatarInitial: '하',
        points: 8000,
      });
      return;
    }
    onLogin({
      id: 'user-guest',
      name: '게스트',
      email: '비회원 둘러보기 중',
      provider: 'guest',
      avatarInitial: 'G',
      points: 0,
    });
  };

  const handleEmailSubmit = (e: FormEvent) => {
    e.preventDefault();
    const cleanName = nameInput.trim() || '룸핏 유저';
    const cleanEmail = emailInput.trim() || 'hello@roomfit.kr';
    onLogin({
      id: `user-email-${Date.now()}`,
      name: cleanName,
      email: cleanEmail,
      provider: 'email',
      avatarInitial: cleanName.slice(0, 1),
      points: 5000,
    });
  };

  return (
    <div className="h-full w-full bg-white flex flex-col justify-between px-6 pt-12 pb-8 overflow-y-auto no-scrollbar animate-screen-in">
      {/* Top Brand & Value Prop */}
      <div>
        <RoomFitLogoLockup size="lg" />

        <h1 className="mt-5 text-[26px] font-extrabold leading-[1.35] tracking-[-0.025em] text-[#191F28]">
          내 방 사진 그대로,
          <br />
          실제 가구를 놓아보세요
        </h1>
        <p className="mt-2 text-[14px] font-medium text-[#4E5968] leading-[1.5]">
          로그인하면 꾸민 공간 시안과 비교함, 통합 배송 현황을 안전하게 저장해 드려요.
        </p>

        {/* 3 Toss Feature Rows */}
        <div className="mt-7 space-y-3">
          {[
            {
              icon: Box,
              title: '실사 방 위 2D · 3D 실측 배치',
              desc: '예산과 방 크기에 딱 맞는 실제 판매 가구를 바로 확인해요',
            },
            {
              icon: CheckCircle2,
              title: '여러 판매처 최저가 한눈에 비교',
              desc: '이케아·오늘의집·무신사홈·쿠팡·29CM 상품을 한 번에 비교해요',
            },
            {
              icon: ShieldCheck,
              title: '원스톱 결제 & 통합 배송 추적',
              desc: '여러 쇼핑몰 가구도 한 번에 결제하고 도착일을 같이 확인해요',
            },
          ].map((item) => {
            const Icon = item.icon;
            return (
              <div
                key={item.title}
                className="flex items-start gap-3 p-3.5 rounded-[18px] bg-[#F9FAFB]"
              >
                <div className="w-9 h-9 rounded-[12px] bg-[#E8F3FF] text-[#3182F6] flex items-center justify-center shrink-0 mt-0.5">
                  <Icon className="w-4 h-4" />
                </div>
                <div className="min-w-0">
                  <p className="text-[14px] font-bold text-[#191F28]">
                    {item.title}
                  </p>
                  <p className="mt-0.5 text-[12px] font-medium text-[#4E5968] leading-snug">
                    {item.desc}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Bottom Auth Controls */}
      <div className="mt-7 space-y-2.5">
        {!showEmailForm ? (
          <>
            <TossButton fullWidth onClick={() => handleQuickLogin('toss')}>
              <Sparkles className="w-4 h-4" />
              토스 아이디로 3초 만에 시작하기
            </TossButton>

            <button
              type="button"
              onClick={() => handleQuickLogin('kakao')}
              className="w-full h-[54px] rounded-[16px] bg-[#FEE500] hover:bg-[#F5DC00] active:scale-[0.985] text-[#191F28] text-[15px] font-bold inline-flex items-center justify-center gap-2 transition-all cursor-pointer"
            >
              <MessageCircle className="w-4 h-4 fill-[#191F28]" />
              카카오로 계속하기
            </button>

            <button
              type="button"
              onClick={() => setShowEmailForm(true)}
              className="w-full h-[50px] rounded-[16px] bg-[#F2F4F6] hover:bg-[#E5E8EB] active:scale-[0.985] text-[#4E5968] text-[14px] font-bold inline-flex items-center justify-center gap-2 transition-all cursor-pointer"
            >
              <Mail className="w-4 h-4" />
              이메일로 로그인
            </button>
          </>
        ) : (
          <form
            onSubmit={handleEmailSubmit}
            className="p-4 rounded-[20px] bg-[#F9FAFB] space-y-2.5"
          >
            <div className="flex items-center justify-between mb-1">
              <span className="text-[14px] font-bold text-[#191F28]">
                이메일 로그인
              </span>
              <button
                type="button"
                onClick={() => setShowEmailForm(false)}
                className="text-[12px] font-semibold text-[#8B95A1] cursor-pointer"
              >
                간편 로그인으로
              </button>
            </div>
            <input
              type="text"
              value={nameInput}
              onChange={(e) => setNameInput(e.target.value)}
              placeholder="이름"
              className="w-full h-[44px] px-3.5 rounded-[12px] bg-white border border-[#E5E8EB] text-[14px] font-semibold text-[#191F28] outline-none focus:border-[#3182F6]"
            />
            <input
              type="email"
              value={emailInput}
              onChange={(e) => setEmailInput(e.target.value)}
              placeholder="이메일 주소"
              className="w-full h-[44px] px-3.5 rounded-[12px] bg-white border border-[#E5E8EB] text-[14px] font-medium text-[#191F28] outline-none focus:border-[#3182F6]"
            />
            <input
              type="password"
              value={passwordInput}
              onChange={(e) => setPasswordInput(e.target.value)}
              placeholder="비밀번호"
              className="w-full h-[44px] px-3.5 rounded-[12px] bg-white border border-[#E5E8EB] text-[14px] font-medium text-[#191F28] outline-none focus:border-[#3182F6]"
            />
            <TossButton fullWidth size="md" type="submit">
              <span>로그인하고 시작하기</span>
              <ArrowRight className="w-4 h-4" />
            </TossButton>
          </form>
        )}

        <button
          type="button"
          onClick={() => handleQuickLogin('guest')}
          className="w-full py-2.5 text-center text-[13px] font-semibold text-[#8B95A1] hover:text-[#4E5968] cursor-pointer transition-colors"
        >
          비회원으로 먼저 둘러보기
        </button>
      </div>
    </div>
  );
}
