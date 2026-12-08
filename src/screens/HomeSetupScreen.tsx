import { useEffect, useRef, useState, type ChangeEvent, type DragEvent } from 'react';
import {
  ArrowRight,
  Camera,
  Check,
  ChevronRight,
  ImagePlus,
  Minus,
  Plus,
  RotateCcw,
  Ruler,
  Sparkles,
  Trash2,
  Truck,
  Upload,
} from 'lucide-react';
import {
  ALLOCATION_MODES,
  ROOM_ANALYSIS_PRESETS,
  ROOM_SAMPLE_PRESETS,
  ROOM_TYPE_OPTIONS,
  formatKrw,
  formatShortManwon,
} from '../data/mockProducts';
import type {
  AllocationMode,
  CalibrationMode,
  OrderRecord,
  RoomType,
  SpaceConfig,
  UserProfile,
} from '../types/interior';
import { TossButton } from '../components/ui/TossButton';
import { TossCard } from '../components/ui/TossCard';
import { RoomFitLogoLockup } from '../components/ui/RoomFitLogo';
import { loadNormalizedImageFile } from '../utils/imageUpload';

interface HomeSetupScreenProps {
  space: SpaceConfig;
  user: UserProfile;
  activeOrder?: OrderRecord | null;
  onChangeSpace: (updater: (prev: SpaceConfig) => SpaceConfig) => void;
  onStartEditor: () => void;
  onOpenOrders?: () => void;
  onOpenMyPage?: () => void;
  isReturning?: boolean;
}

const MIN_BUDGET = 300_000;
const MAX_BUDGET = 5_000_000;

export function HomeSetupScreen({
  space,
  user,
  activeOrder = null,
  onChangeSpace,
  onStartEditor,
  onOpenOrders,
  onOpenMyPage,
  isReturning = false,
}: HomeSetupScreenProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [isDragOver, setIsDragOver] = useState(false);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);

  const selectedMode =
    ALLOCATION_MODES.find((m) => m.id === space.allocationMode) ?? ALLOCATION_MODES[0];

  const activePreset = ROOM_SAMPLE_PRESETS[space.roomType];

  const triggerAnalysisShimmer = () => {
    setIsAnalyzing(true);
  };

  useEffect(() => {
    if (!isAnalyzing) return;
    const t = window.setTimeout(() => setIsAnalyzing(false), 550);
    return () => window.clearTimeout(t);
  }, [isAnalyzing]);

  const handleFile = async (file: File | undefined) => {
    if (!file) return;
    setUploadError(null);
    try {
      const { dataUrl } = await loadNormalizedImageFile(file);
      onChangeSpace((prev) => ({
        ...prev,
        imageUrl: dataUrl,
        imageName: file.name,
        isSample: false,
        analysis: ROOM_ANALYSIS_PRESETS[prev.roomType],
      }));
      triggerAnalysisShimmer();
    } catch (err) {
      setUploadError(
        err instanceof Error
          ? err.message
          : '사진을 불러오지 못했어요. JPG 또는 PNG 파일을 선택해 주세요.'
      );
    }
  };

  const handleFileChange = (e: ChangeEvent<HTMLInputElement>) => {
    handleFile(e.target.files?.[0]);
    e.target.value = '';
  };

  const handleDrop = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragOver(false);
    handleFile(e.dataTransfer.files?.[0]);
  };

  const handleApplyRoomSample = (roomType: RoomType) => {
    const preset = ROOM_SAMPLE_PRESETS[roomType];
    setUploadError(null);
    onChangeSpace((prev) => ({
      ...prev,
      name: preset.defaultName,
      roomType,
      imageUrl: preset.imageUrl,
      imageName: `${preset.label} 실사 샘플.jpg`,
      isSample: true,
      estimatedWidthCm: preset.widthCm,
      estimatedCeilingCm: preset.ceilingCm,
      analysis: ROOM_ANALYSIS_PRESETS[roomType],
    }));
    triggerAnalysisShimmer();
  };

  const handleClearPhoto = () => {
    onChangeSpace((prev) => ({
      ...prev,
      imageUrl: null,
      imageName: '',
      isSample: false,
    }));
  };

  const handleAddBudget = (delta: number) => {
    onChangeSpace((prev) => ({
      ...prev,
      budget: Math.min(MAX_BUDGET, Math.max(MIN_BUDGET, prev.budget + delta)),
    }));
  };

  const handleResetBudget = () => {
    onChangeSpace((prev) => ({
      ...prev,
      budget: 1_500_000,
    }));
  };

  const handleSelectRoomType = (roomType: RoomType) => {
    const preset = ROOM_SAMPLE_PRESETS[roomType];
    onChangeSpace((prev) => {
      // If using a sample photo (or no photo yet), seamlessly switch to that room's real sample photo!
      if (prev.isSample || !prev.imageUrl) {
        return {
          ...prev,
          roomType,
          name: preset.defaultName,
          imageUrl: preset.imageUrl,
          imageName: `${preset.label} 실사 샘플.jpg`,
          isSample: true,
          estimatedWidthCm: preset.widthCm,
          estimatedCeilingCm: preset.ceilingCm,
          analysis: ROOM_ANALYSIS_PRESETS[roomType],
        };
      }
      return {
        ...prev,
        roomType,
        estimatedCeilingCm: preset.ceilingCm,
        analysis: ROOM_ANALYSIS_PRESETS[roomType],
      };
    });
    triggerAnalysisShimmer();
  };

  const handleSelectAllocation = (allocationMode: AllocationMode) => {
    onChangeSpace((prev) => ({ ...prev, allocationMode }));
  };

  const handleCalibrationMode = (mode: CalibrationMode) => {
    onChangeSpace((prev) => ({
      ...prev,
      calibrationMode: mode,
      isScaleCalibrated: mode !== 'auto',
      estimatedWidthCm: mode === 'door' ? 310 : prev.estimatedWidthCm,
      estimatedCeilingCm:
        mode === 'door'
          ? prev.roomType === 'attic'
            ? 200
            : 230
          : prev.estimatedCeilingCm,
    }));
  };

  const handleAdjustWidth = (delta: number) => {
    onChangeSpace((prev) => ({
      ...prev,
      calibrationMode: 'width',
      isScaleCalibrated: true,
      estimatedWidthCm: Math.min(600, Math.max(180, prev.estimatedWidthCm + delta)),
    }));
  };

  const handlePrimaryStart = () => {
    if (!space.imageUrl) {
      const preset = ROOM_SAMPLE_PRESETS[space.roomType];
      onChangeSpace((prev) => ({
        ...prev,
        name: prev.name.trim() ? prev.name : preset.defaultName,
        imageUrl: preset.imageUrl,
        imageName: `${preset.label} 실사 샘플.jpg`,
        isSample: true,
        estimatedWidthCm: preset.widthCm,
        estimatedCeilingCm: preset.ceilingCm,
        analysis: ROOM_ANALYSIS_PRESETS[prev.roomType],
      }));
    }
    onStartEditor();
  };

  const sliderProgress =
    ((space.budget - MIN_BUDGET) / (MAX_BUDGET - MIN_BUDGET)) * 100;

  return (
    <div
      className={`relative flex flex-col h-full bg-[#F2F4F6] ${isReturning ? 'animate-screen-back' : ''}`}
    >
      {/* Top App Bar — Symbol + Bold English Wordmark only (no app icon box) */}
      <header className="px-5 pt-4 pb-2 flex items-center justify-between shrink-0 bg-[#F2F4F6]">
        <RoomFitLogoLockup size="md" />

        <button
          type="button"
          onClick={onOpenMyPage}
          className="inline-flex items-center gap-1.5 bg-white hover:bg-[#FAFBFD] pl-1.5 pr-3 py-1 rounded-full shadow-[0_2px_8px_rgba(25,31,40,0.05)] cursor-pointer transition-colors"
        >
          <span className="w-6 h-6 rounded-full bg-[#E8F3FF] text-[#3182F6] text-[11px] font-bold flex items-center justify-center">
            {user.avatarInitial}
          </span>
          <span className="text-[12px] font-bold text-[#191F28]">
            {user.name}님
          </span>
        </button>
      </header>

      {/* Scrollable Content */}
      <main className="flex-1 overflow-y-auto px-5 pt-3 pb-28 space-y-4 no-scrollbar">
        {/* Hero Headline */}
        <div className="pt-1 pb-1">
          <h1 className="text-[24px] font-bold leading-[1.35] tracking-[-0.02em] text-[#191F28]">
            꾸미고 싶은 공간과
            <br />
            예산을 알려주세요
          </h1>
          <p className="mt-1.5 text-[14px] font-medium text-[#4E5968] leading-[1.45]">
            내 사진을 올리거나 공간별 실사 샘플을 골라 바로 가구를 놓아보세요.
          </p>
        </div>

        {/* Active Order Tracking Summary Banner */}
        {activeOrder && onOpenOrders && (
          <button
            type="button"
            onClick={onOpenOrders}
            className="w-full bg-white hover:bg-[#FAFBFD] rounded-[20px] p-4 flex items-center justify-between gap-3 text-left transition-colors cursor-pointer"
          >
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-10 h-10 rounded-[13px] bg-[#E8F3FF] text-[#3182F6] flex items-center justify-center shrink-0">
                <Truck className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-1.5">
                  <span className="text-[11px] font-bold text-[#3182F6]">
                    배송 진행 중
                  </span>
                  <span className="text-[11px] font-semibold text-[#8B95A1] tabular-nums">
                    {activeOrder.orderNumber}
                  </span>
                </div>
                <p className="text-[14px] font-bold text-[#191F28] truncate">
                  {activeOrder.spaceName} · {activeOrder.items.length}개 가구 배송 추적
                </p>
              </div>
            </div>
            <ChevronRight className="w-4 h-4 text-[#8B95A1] shrink-0" />
          </button>
        )}

        {/* Card 1: Space Photo Upload + Per-Room Real Photo Samples */}
        <TossCard padding="md">
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-[17px] font-bold text-[#191F28]">공간 선택 · 사진</h2>
            <span className="text-[12px] font-semibold text-[#8B95A1]">
              공간별 실사 지원
            </span>
          </div>

          <input
            ref={fileInputRef}
            type="file"
            accept="image/jpeg,image/png,image/webp,image/*"
            onChange={handleFileChange}
            className="hidden"
          />

          {uploadError && (
            <div className="mb-3 px-3.5 py-2.5 rounded-[14px] bg-[#FFEBEE] text-[#F04452] text-[12px] font-semibold">
              {uploadError}
            </div>
          )}

          {space.imageUrl ? (
            <div className="space-y-3.5">
              <div className="relative rounded-[18px] overflow-hidden bg-[#191F28] aspect-[4/3]">
                <img
                  src={space.imageUrl}
                  alt={space.name || '업로드한 공간 사진'}
                  className="w-full h-full object-cover"
                />
                <div className="absolute inset-x-0 top-0 p-3 flex items-center justify-between bg-gradient-to-b from-black/45 to-transparent">
                  <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-white bg-black/45 backdrop-blur-md px-2.5 py-1 rounded-full">
                    <Check className="w-3 h-3 text-[#4ADE80]" />
                    {space.isSample
                      ? `${activePreset.label} 실사 샘플 적용됨`
                      : space.imageName}
                  </span>

                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#191F28] bg-white/95 hover:bg-white px-2.5 py-1.5 rounded-full shadow-sm cursor-pointer transition-colors"
                    >
                      <Upload className="w-3 h-3" />
                      내 사진
                    </button>
                    <button
                      type="button"
                      onClick={handleClearPhoto}
                      aria-label="사진 삭제"
                      className="w-7 h-7 rounded-full bg-black/45 hover:bg-black/65 text-white flex items-center justify-center backdrop-blur-md cursor-pointer transition-colors"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                <div className="absolute inset-x-0 bottom-0 px-3.5 py-2.5 bg-gradient-to-t from-black/60 to-transparent flex items-center justify-between text-white">
                  <span className="text-[12px] font-medium text-white/95 tabular-nums">
                    가로 {space.estimatedWidthCm}cm · 천장고 {space.estimatedCeilingCm}cm
                  </span>
                  <span
                    className={`text-[11px] font-bold px-2 py-0.5 rounded-full ${
                      space.isScaleCalibrated
                        ? 'bg-[#03B26C] text-white'
                        : 'bg-white/20 backdrop-blur-sm text-white'
                    }`}
                  >
                    {space.isScaleCalibrated ? '실측 보정됨' : 'AI 추정 크기'}
                  </span>
                </div>
              </div>

              {/* AI Space Analysis Result + 5-Second Scale Calibration */}
              {isAnalyzing ? (
                <div className="p-3.5 rounded-[16px] bg-[#F9FAFB] space-y-2.5">
                  <div className="flex items-center gap-2 text-[13px] font-bold text-[#3182F6]">
                    <Sparkles className="w-4 h-4 animate-pulse" />
                    <span>{activePreset.label} 바닥과 채광 구조를 분석하고 있어요...</span>
                  </div>
                  <div className="h-3 w-3/4 rounded-full skeleton-shimmer" />
                  <div className="h-3 w-1/2 rounded-full skeleton-shimmer" />
                </div>
              ) : (
                <div className="p-3.5 rounded-[16px] bg-[#F9FAFB] space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 text-[12px] font-bold text-[#3182F6]">
                      <Sparkles className="w-3.5 h-3.5" />
                      AI 공간 분석 완료
                    </span>
                    <div className="flex items-center gap-1">
                      {space.analysis.palette.map((hex) => (
                        <span
                          key={hex}
                          title={hex}
                          className="w-3.5 h-3.5 rounded-full border border-black/10"
                          style={{ backgroundColor: hex }}
                        />
                      ))}
                    </div>
                  </div>

                  <div className="flex flex-wrap gap-1.5">
                    {space.analysis.features.map((feat) => (
                      <span
                        key={feat}
                        className="text-[11px] font-semibold text-[#4E5968] bg-white px-2.5 py-1 rounded-full border border-[#E5E8EB]/80"
                      >
                        {feat}
                      </span>
                    ))}
                  </div>

                  {/* 5-Second Quick Scale Calibration UX */}
                  <div className="pt-2.5 border-t border-[#E5E8EB]/70">
                    <div className="flex items-center justify-between mb-2">
                      <span className="inline-flex items-center gap-1 text-[12px] font-bold text-[#191F28]">
                        <Ruler className="w-3.5 h-3.5 text-[#3182F6]" />
                        더 정확한 가구 비율 보정 (선택)
                      </span>
                    </div>

                    <div className="grid grid-cols-2 gap-1.5">
                      <button
                        type="button"
                        onClick={() => handleCalibrationMode('width')}
                        className={`px-3 py-2 rounded-[12px] text-[12px] font-bold text-left transition-all cursor-pointer border ${
                          space.calibrationMode === 'width'
                            ? 'bg-[#E8F3FF] border-[#3182F6] text-[#3182F6]'
                            : 'bg-white border-[#E5E8EB] text-[#4E5968]'
                        }`}
                      >
                        방 가로 폭 입력
                      </button>
                      <button
                        type="button"
                        onClick={() => handleCalibrationMode('door')}
                        className={`px-3 py-2 rounded-[12px] text-[12px] font-bold text-left transition-all cursor-pointer border ${
                          space.calibrationMode === 'door'
                            ? 'bg-[#E8F3FF] border-[#3182F6] text-[#3182F6]'
                            : 'bg-white border-[#E5E8EB] text-[#4E5968]'
                        }`}
                      >
                        문 높이 210cm 기준
                      </button>
                    </div>

                    {space.calibrationMode === 'width' && (
                      <div className="mt-2.5 flex items-center justify-between bg-white rounded-[12px] px-3 py-2 border border-[#E5E8EB]">
                        <span className="text-[12px] font-semibold text-[#4E5968]">
                          방 가로 폭
                        </span>
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => handleAdjustWidth(-20)}
                            aria-label="가로 폭 20cm 줄이기"
                            className="w-7 h-7 rounded-full bg-[#F2F4F6] hover:bg-[#E5E8EB] flex items-center justify-center text-[#191F28] cursor-pointer"
                          >
                            <Minus className="w-3.5 h-3.5" />
                          </button>
                          <span className="text-[14px] font-bold text-[#191F28] tabular-nums min-w-[56px] text-center">
                            {space.estimatedWidthCm}cm
                          </span>
                          <button
                            type="button"
                            onClick={() => handleAdjustWidth(20)}
                            aria-label="가로 폭 20cm 늘리기"
                            className="w-7 h-7 rounded-full bg-[#F2F4F6] hover:bg-[#E5E8EB] flex items-center justify-center text-[#191F28] cursor-pointer"
                          >
                            <Plus className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>
          ) : (
            <div
              onClick={() => fileInputRef.current?.click()}
              onDragOver={(e) => {
                e.preventDefault();
                setIsDragOver(true);
              }}
              onDragLeave={() => setIsDragOver(false)}
              onDrop={handleDrop}
              className={`rounded-[18px] border-2 border-dashed p-5 text-center transition-colors cursor-pointer ${
                isDragOver
                  ? 'border-[#3182F6] bg-[#E8F3FF]/60'
                  : 'border-[#E5E8EB] bg-[#F9FAFB] hover:border-[#3182F6]/50'
              }`}
            >
              <div className="w-12 h-12 mx-auto rounded-[16px] bg-[#E8F3FF] text-[#3182F6] flex items-center justify-center">
                <ImagePlus className="w-6 h-6" />
              </div>
              <p className="mt-3 text-[15px] font-bold text-[#191F28]">
                내 방 사진을 올려주세요
              </p>
              <p className="mt-1 text-[13px] font-medium text-[#8B95A1]">
                JPG, PNG, WebP · 아래에서 공간별 실사 샘플도 고를 수 있어요
              </p>

              <div className="mt-4 flex items-center justify-center gap-2">
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    fileInputRef.current?.click();
                  }}
                  className="inline-flex items-center gap-1.5 h-10 px-4 rounded-[12px] bg-[#3182F6] hover:bg-[#1B64DA] text-white text-[13px] font-semibold transition-all active:scale-[0.98] cursor-pointer"
                >
                  <Camera className="w-4 h-4" />
                  사진 선택
                </button>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    handleApplyRoomSample(space.roomType);
                  }}
                  className="inline-flex items-center gap-1.5 h-10 px-3.5 rounded-[12px] bg-[#E8F3FF] hover:bg-[#D7E9FF] text-[#3182F6] text-[13px] font-semibold transition-all active:scale-[0.98] cursor-pointer"
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  {activePreset.label} 샘플 적용
                </button>
              </div>
            </div>
          )}

          {/* Per-Room Real Photo Sample Gallery (All 6 Room Types!) */}
          <div className="mt-4">
            <div className="flex items-center justify-between mb-2">
              <span className="text-[12px] font-bold text-[#4E5968]">
                공간별 실사 샘플 고르기
              </span>
              <span className="text-[11px] font-semibold text-[#8B95A1]">
                탭하면 바로 적용돼요
              </span>
            </div>
            <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
              {ROOM_TYPE_OPTIONS.map((opt) => {
                const preset = ROOM_SAMPLE_PRESETS[opt.id];
                const isActive = space.roomType === opt.id && space.isSample;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => handleApplyRoomSample(opt.id)}
                    className={`shrink-0 w-[86px] rounded-[14px] overflow-hidden text-left transition-all cursor-pointer border-2 ${
                      isActive
                        ? 'border-[#3182F6] shadow-[0_4px_12px_rgba(49,130,246,0.22)]'
                        : 'border-transparent bg-[#F9FAFB] hover:border-[#D1D6DB]'
                    }`}
                  >
                    <div className="relative h-[58px] w-full bg-[#191F28]">
                      <img
                        src={preset.imageUrl}
                        alt={preset.label}
                        className="w-full h-full object-cover"
                      />
                      {isActive && (
                        <div className="absolute top-1 right-1 w-4 h-4 rounded-full bg-[#3182F6] text-white flex items-center justify-center">
                          <Check className="w-2.5 h-2.5" strokeWidth={3} />
                        </div>
                      )}
                    </div>
                    <div
                      className={`px-2 py-1.5 text-[11px] font-bold text-center ${
                        isActive
                          ? 'bg-[#E8F3FF] text-[#3182F6]'
                          : 'bg-[#F9FAFB] text-[#4E5968]'
                      }`}
                    >
                      {preset.label}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Space Name & Room Type Tags */}
          <div className="mt-4 space-y-3">
            <div>
              <label
                htmlFor="space-name-input"
                className="block text-[12px] font-semibold text-[#8B95A1] mb-1.5"
              >
                공간 이름
              </label>
              <input
                id="space-name-input"
                type="text"
                value={space.name}
                onChange={(e) =>
                  onChangeSpace((prev) => ({ ...prev, name: e.target.value }))
                }
                placeholder="예: 2층 다락방"
                className="w-full h-[46px] px-3.5 rounded-[14px] bg-[#F9FAFB] text-[15px] font-semibold text-[#191F28] placeholder:text-[#B0B8C1] outline-none focus:ring-2 focus:ring-[#3182F6]/30 focus:bg-white transition-all"
              />
            </div>

            <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
              {ROOM_TYPE_OPTIONS.map((option) => {
                const active = space.roomType === option.id;
                return (
                  <button
                    key={option.id}
                    type="button"
                    onClick={() => handleSelectRoomType(option.id)}
                    className={`shrink-0 px-3.5 py-2 rounded-full text-[13px] font-semibold transition-all cursor-pointer ${
                      active
                        ? 'bg-[#191F28] text-white'
                        : 'bg-[#F2F4F6] text-[#4E5968] hover:bg-[#E5E8EB]'
                    }`}
                  >
                    {option.label}
                  </button>
                );
              })}
            </div>
          </div>
        </TossCard>

        {/* Card 2: Toss-Style Budget Setup */}
        <TossCard padding="md">
          <div className="flex items-center justify-between">
            <h2 className="text-[17px] font-bold text-[#191F28]">인테리어 예산</h2>
            <span className="text-[12px] font-semibold text-[#8B95A1]">
              배송비 포함 기준
            </span>
          </div>

          <div className="mt-3.5 flex items-baseline justify-between">
            <div>
              <div className="text-[30px] font-bold tracking-[-0.025em] text-[#191F28] tabular-nums leading-[1.2]">
                {formatKrw(space.budget)}
              </div>
              <p className="mt-1 text-[13px] font-semibold text-[#3182F6] tabular-nums">
                {formatShortManwon(space.budget)} 안에서 가구를 추천해 드려요
              </p>
            </div>
          </div>

          <div className="mt-4 grid grid-cols-4 gap-2">
            {[
              { label: '+10만', delta: 100_000 },
              { label: '+50만', delta: 500_000 },
              { label: '+100만', delta: 1_000_000 },
            ].map((chip) => (
              <button
                key={chip.label}
                type="button"
                onClick={() => handleAddBudget(chip.delta)}
                className="h-[38px] rounded-[12px] bg-[#F2F4F6] hover:bg-[#E5E8EB] active:scale-[0.97] text-[13px] font-bold text-[#191F28] tabular-nums transition-all cursor-pointer"
              >
                {chip.label}
              </button>
            ))}
            <button
              type="button"
              onClick={handleResetBudget}
              className="h-[38px] rounded-[12px] bg-[#F9FAFB] hover:bg-[#F2F4F6] active:scale-[0.97] text-[13px] font-semibold text-[#4E5968] inline-flex items-center justify-center gap-1 transition-all cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              초기화
            </button>
          </div>

          <div className="mt-5">
            <input
              type="range"
              min={MIN_BUDGET}
              max={MAX_BUDGET}
              step={50_000}
              value={space.budget}
              aria-label="인테리어 총 예산 슬라이더"
              onChange={(e) =>
                onChangeSpace((prev) => ({
                  ...prev,
                  budget: Number(e.target.value),
                }))
              }
              className="toss-slider"
              style={{
                background: `linear-gradient(to right, #3182F6 0%, #3182F6 ${sliderProgress}%, #E5E8EB ${sliderProgress}%, #E5E8EB 100%)`,
              }}
            />
            <div className="mt-1.5 flex items-center justify-between text-[11px] font-semibold text-[#8B95A1] tabular-nums">
              <span>30만 원</span>
              <span>250만 원</span>
              <span>500만 원</span>
            </div>
          </div>

          <div className="mt-5 pt-4 border-t border-[#F2F4F6]">
            <p className="text-[13px] font-bold text-[#4E5968] mb-2.5">
              예산 배분 스타일
            </p>
            <div className="grid grid-cols-3 gap-2">
              {ALLOCATION_MODES.map((mode) => {
                const active = space.allocationMode === mode.id;
                return (
                  <button
                    key={mode.id}
                    type="button"
                    onClick={() => handleSelectAllocation(mode.id)}
                    className={`p-2.5 rounded-[14px] text-left transition-all cursor-pointer border ${
                      active
                        ? 'bg-[#E8F3FF] border-[#3182F6] text-[#191F28]'
                        : 'bg-[#F9FAFB] border-transparent text-[#4E5968] hover:bg-[#F2F4F6]'
                    }`}
                  >
                    <div
                      className={`text-[13px] font-bold ${
                        active ? 'text-[#3182F6]' : 'text-[#191F28]'
                      }`}
                    >
                      {mode.title}
                    </div>
                    <div className="mt-0.5 text-[11px] font-medium text-[#8B95A1] leading-[1.3]">
                      {mode.id === 'balanced'
                        ? '가구 60%'
                        : mode.id === 'anchor_focus'
                          ? '가구 75%'
                          : '15% 아끼기'}
                    </div>
                  </button>
                );
              })}
            </div>

            <div className="mt-3.5 bg-[#F9FAFB] rounded-[14px] p-3">
              <div className="h-[7px] w-full rounded-full overflow-hidden flex gap-0.5">
                {selectedMode.splits.map((s) => (
                  <div
                    key={s.label}
                    style={{
                      width: `${s.ratio * 100}%`,
                      backgroundColor: s.color,
                    }}
                    className="h-full first:rounded-l-full last:rounded-r-full transition-all duration-300"
                  />
                ))}
              </div>
              <div className="mt-2.5 flex flex-wrap items-center justify-between gap-y-1 text-[12px] tabular-nums">
                {selectedMode.splits.map((s) => (
                  <div key={s.label} className="flex items-center gap-1.5">
                    <span
                      className="w-2 h-2 rounded-full shrink-0"
                      style={{ backgroundColor: s.color }}
                    />
                    <span className="text-[#4E5968] font-medium">{s.label}</span>
                    <span className="text-[#191F28] font-bold">
                      {formatShortManwon(Math.round(space.budget * s.ratio))}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </TossCard>
      </main>

      {/* Bottom Fixed CTA right above BottomTabBar */}
      <div className="absolute inset-x-0 bottom-0 z-20 px-5 pt-5 pb-3.5 bg-gradient-to-t from-[#F2F4F6] via-[#F2F4F6]/95 to-transparent pointer-events-none">
        <div className="pointer-events-auto">
          <TossButton fullWidth onClick={handlePrimaryStart}>
            <span>
              {space.imageUrl
                ? `${space.name || activePreset.label} 꾸미기 시작`
                : `${activePreset.label} 샘플로 스튜디오 시작`}
            </span>
            <ArrowRight className="w-5 h-5" />
          </TossButton>
        </div>
      </div>
    </div>
  );
}
