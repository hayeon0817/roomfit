import { useMemo, useRef, useState, type ChangeEvent, type FormEvent } from 'react';
import {
  ArrowDown,
  ArrowLeft,
  ArrowLeftRight,
  ArrowRight,
  ArrowUp,
  Bookmark,
  Box,
  BringToFront,
  Check,
  ChevronDown,
  ChevronUp,
  CopyPlus,
  FlipHorizontal2,
  Image as ImageIcon,
  ImagePlus,
  Link2,
  Minus,
  PackagePlus,
  Plus,
  Redo2,
  RotateCcw,
  RotateCw,
  Send,
  SendToBack,
  ShoppingBag,
  Sparkles,
  Star,
  Trash2,
  Undo2,
  Wand2,
  X,
} from 'lucide-react';
import {
  AI_COMIC_CAFE_BUNDLE_IDS,
  CATEGORY_LABELS,
  FULFILLMENT_LABELS,
  formatKrw,
} from '../data/mockProducts';
import type {
  BottomSheetSnap,
  DesignVersion,
  EditorTab,
  PlacedItem,
  Product,
  ProductCategory,
  SpaceConfig,
} from '../types/interior';
import { BottomSheet } from '../components/ui/BottomSheet';
import { BudgetGaugePill } from '../components/ui/BudgetGaugePill';
import { ProductThumb } from '../components/ui/ProductThumb';
import { TossButton } from '../components/ui/TossButton';
import { StudioKonvaCanvas } from '../components/studio/StudioKonvaCanvas';
import { StudioThreeCanvas } from '../components/studio/StudioThreeCanvas';
import { UrlImportModal } from '../components/compare/UrlImportModal';
import { removeBackgroundToCutout } from '../utils/cutout';
import { generateStylistRecommendation } from '../utils/aiStylist';

interface StudioEditorScreenProps {
  space: SpaceConfig;
  catalog: Product[];
  compareIds: string[];
  placedItems: PlacedItem[];
  versions: DesignVersion[];
  activeVersionId: string;
  canUndo: boolean;
  canRedo: boolean;
  onBackHome: () => void;
  onProceedCheckout: () => void;
  onToggleCompare: (productId: string) => void;
  onUpdateBudget: (newBudget: number) => void;
  onAddProduct: (product: Product) => void;
  onAddCustomProduct: (product: Product, placeImmediately?: boolean) => void;
  onRemovePlaced: (instanceId: string) => void;
  onUpdateTransform: (
    instanceId: string,
    patch: Partial<Pick<PlacedItem, 'x' | 'y' | 'scale' | 'rotation' | 'flipX'>>
  ) => void;
  onChangeZIndex: (instanceId: string, direction: 'front' | 'back') => void;
  onApplyBundle: (products: Product[]) => void;
  onSwapCategoryProduct: (product: Product) => void;
  onUndo: () => void;
  onRedo: () => void;
  onSelectVersion: (versionId: string) => void;
}

interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  conceptTitle?: string;
  conceptReason?: string;
  bundleProducts?: Product[];
}

export function StudioEditorScreen({
  space,
  catalog,
  compareIds,
  placedItems,
  versions,
  activeVersionId,
  canUndo,
  canRedo,
  onBackHome,
  onProceedCheckout,
  onToggleCompare,
  onUpdateBudget,
  onAddProduct,
  onAddCustomProduct,
  onRemovePlaced,
  onUpdateTransform,
  onChangeZIndex,
  onApplyBundle,
  onSwapCategoryProduct,
  onUndo,
  onRedo,
  onSelectVersion,
}: StudioEditorScreenProps) {
  const [sheetSnap, setSheetSnap] = useState<BottomSheetSnap>('half');
  const [activeTab, setActiveTab] = useState<EditorTab>('ai');
  const [selectedCategory, setSelectedCategory] = useState<ProductCategory | 'all'>('all');
  const [compareCategory, setCompareCategory] = useState<ProductCategory | 'all'>('all');
  const [selectedInstanceId, setSelectedInstanceId] = useState<string | null>(null);
  const [hotspotItem, setHotspotItem] = useState<PlacedItem | null>(null);
  const [isPhotoreal, setIsPhotoreal] = useState(false);
  const [viewMode, setViewMode] = useState<'2d' | '3d'>('2d');
  const [isUploadingFurniture, setIsUploadingFurniture] = useState(false);
  const [isAiThinking, setIsAiThinking] = useState(false);
  const [isUrlModalOpen, setIsUrlModalOpen] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [isBudgetModalOpen, setIsBudgetModalOpen] = useState(false);
  const [isCheckoutOpen, setIsCheckoutOpen] = useState(false);
  const [chatInput, setChatInput] = useState('');

  const customFileInputRef = useRef<HTMLInputElement | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  const bundleProducts = useMemo(
    () =>
      AI_COMIC_CAFE_BUNDLE_IDS.map((id) =>
        catalog.find((p) => p.id === id)
      ).filter((p): p is Product => Boolean(p)),
    [catalog]
  );

  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: 'msg-welcome',
      role: 'assistant',
      text: `${space.name || '내 공간'}(${space.estimatedWidthCm}cm · 예산 ${formatKrw(space.budget)})에 맞춰 실제 비율로 배치할 추천 가구 5종을 골랐어요.`,
      conceptTitle:
        space.roomType === 'attic'
          ? '아늑한 다락방 만화카페 5종 세트'
          : `${space.name || '내 공간'} 맞춤 우드·코지 5종 세트`,
      conceptReason: space.analysis.hasSlopedCeiling
        ? '좌측 경사 천장에 맞는 낮은 책장과 안쪽을 바라보는 1인 빈백, 원목 테이블 조합이에요.'
        : `${space.analysis.floorMaterial}와 ${space.analysis.lightingDirection}에 잘 어울리는 실제 판매 가구 조합이에요.`,
      bundleProducts,
    },
  ]);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    if (toastTimerRef.current) {
      window.clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = window.setTimeout(() => {
      setToastMessage(null);
    }, 2400);
  };

  // Live totals (product + shipping)
  const productSubtotal = placedItems.reduce((sum, item) => sum + item.product.price, 0);
  const shippingTotal = placedItems.reduce((sum, item) => sum + item.product.shippingFee, 0);
  const grandTotal = productSubtotal + shippingTotal;
  const remainingBudget = Math.max(0, space.budget - grandTotal);

  const placedProductIds = useMemo(
    () => new Set(placedItems.map((i) => i.product.id)),
    [placedItems]
  );

  const selectedPlacedItem = useMemo(
    () => placedItems.find((i) => i.instanceId === selectedInstanceId) ?? null,
    [placedItems, selectedInstanceId]
  );

  const filteredCatalog = useMemo(() => {
    if (selectedCategory === 'all') return catalog;
    return catalog.filter((p) => p.category === selectedCategory);
  }, [catalog, selectedCategory]);

  const compareProducts = useMemo(
    () => catalog.filter((p) => compareIds.includes(p.id)),
    [catalog, compareIds]
  );

  const filteredCompareProducts = useMemo(() => {
    if (compareCategory === 'all') return compareProducts;
    return compareProducts.filter((p) => p.category === compareCategory);
  }, [compareProducts, compareCategory]);

  const cheapestByCategory = useMemo(() => {
    const map: Record<string, { id: string; total: number }> = {};
    for (const p of compareProducts) {
      const total = p.price + p.shippingFee;
      if (!map[p.category] || total < map[p.category].total) {
        map[p.category] = { id: p.id, total };
      }
    }
    return map;
  }, [compareProducts]);

  const merchantGroups = useMemo(() => {
    const groups: Record<
      string,
      { merchant: string; items: PlacedItem[]; subtotal: number; shipping: number }
    > = {};
    for (const item of placedItems) {
      const key = item.product.merchant;
      if (!groups[key]) {
        groups[key] = { merchant: key, items: [], subtotal: 0, shipping: 0 };
      }
      groups[key].items.push(item);
      groups[key].subtotal += item.product.price;
      groups[key].shipping += item.product.shippingFee;
    }
    return Object.values(groups);
  }, [placedItems]);

  const handleToggleCompare = (productId: string) => {
    onToggleCompare(productId);
  };

  const handleFindCheaperAlternative = (product: Product) => {
    const currentTotal = product.price + product.shippingFee;
    const cheaper = catalog
      .filter(
        (p) =>
          p.category === product.category &&
          p.id !== product.id &&
          p.price + p.shippingFee < currentTotal
      )
      .sort((a, b) => a.price + a.shippingFee - (b.price + b.shippingFee))[0];

    if (!cheaper) {
      showToast('이 카테고리에서 이미 가장 저렴한 상품이에요');
      return;
    }

    if (!compareIds.includes(cheaper.id)) {
      onToggleCompare(cheaper.id);
    }
    onSwapCategoryProduct(cheaper);
    const saved = currentTotal - (cheaper.price + cheaper.shippingFee);
    showToast(
      `${cheaper.shortName}(으)로 교체해 ${formatKrw(saved)} 아꼈어요`
    );
  };

  const handleOptimizeOverBudget = () => {
    const rec = generateStylistRecommendation(
      '예산에 맞게 가성비 조합으로 줄여줘',
      catalog,
      space,
      placedItems
    );
    onApplyBundle(rec.products);
    showToast('예산에 맞춘 최저가 실속 조합으로 교체했어요');
  };

  const handleSendChat = (promptText?: string) => {
    const text = (promptText ?? chatInput).trim();
    if (!text || isAiThinking) return;

    const userMsg: ChatMessage = {
      id: `user-${Date.now()}`,
      role: 'user',
      text,
    };
    setMessages((prev) => [...prev, userMsg]);
    setChatInput('');
    setIsAiThinking(true);

    window.setTimeout(() => {
      const rec = generateStylistRecommendation(text, catalog, space, placedItems);
      const aiMsg: ChatMessage = {
        id: `ai-${Date.now() + 1}`,
        role: 'assistant',
        text: rec.replyText,
        conceptTitle: rec.conceptTitle,
        conceptReason: rec.conceptReason,
        bundleProducts: rec.products,
      };
      setMessages((prev) => [...prev, aiMsg]);
      setIsAiThinking(false);
    }, 520);
  };

  const handleChatSubmit = (e: FormEvent) => {
    e.preventDefault();
    handleSendChat();
  };

  const handleUploadCustomFurniture = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    setIsUploadingFurniture(true);
    try {
      const cutoutDataUrl = await removeBackgroundToCutout(file);
      if (!cutoutDataUrl) throw new Error('empty');
      const cleanName = file.name.replace(/\.[^.]+$/, '').slice(0, 18) || '내 가구';
      const customProduct: Product = {
        id: `custom-${Date.now()}`,
        merchant: '직접 등록',
        merchantBadgeBg: '#E8F3FF',
        merchantBadgeText: '#3182F6',
        fulfillmentType: 'EXTERNAL_LINK',
        name: cleanName,
        shortName: cleanName,
        category: 'sofa',
        styleTags: ['직접등록'],
        price: 120000,
        shippingFee: 0,
        widthCm: 85,
        depthCm: 75,
        heightCm: 80,
        rating: 5.0,
        reviewCount: 1,
        deliveryDays: 2,
        accentColor: '#3182F6',
        imageUrl: cutoutDataUrl,
        fitStatus: 'optimal',
        fitLabel: '자동 누끼 완료',
        defaultPos: { x: 0.5, y: 0.62 },
        defaultFlipX: false,
        defaultZIndex: 6,
        isCustom: true,
      };
      onAddCustomProduct(customProduct, true);
      setSheetSnap('peek');
      showToast(`'${cleanName}' 배경을 지우고 공간에 배치했어요`);
    } catch {
      showToast('이미지를 불러오지 못했어요. 다른 사진을 선택해 주세요.');
    } finally {
      setIsUploadingFurniture(false);
    }
  };

  const handleImportUrlProduct = (product: Product, placeImmediately: boolean) => {
    onAddCustomProduct(product, placeImmediately);
    onToggleCompare(product.id);
    if (placeImmediately) {
      setSheetSnap('peek');
      showToast(`${product.merchant} '${product.shortName}'을(를) 방에 놓았어요`);
    } else {
      setActiveTab('compare');
      setCompareCategory(product.category);
      setSheetSnap('half');
      showToast(`'${product.shortName}'을(를) 비교함에 담았어요`);
    }
  };

  const handleNudgeSelected = (dx: number, dy: number) => {
    if (!selectedPlacedItem) return;
    onUpdateTransform(selectedPlacedItem.instanceId, {
      x: Number(Math.max(0.08, Math.min(0.92, selectedPlacedItem.x + dx)).toFixed(3)),
      y: Number(Math.max(0.28, Math.min(0.86, selectedPlacedItem.y + dy)).toFixed(3)),
    });
  };

  const handleScaleSelected = (delta: number) => {
    if (!selectedPlacedItem) return;
    const next = Math.max(0.6, Math.min(1.55, selectedPlacedItem.scale + delta));
    onUpdateTransform(selectedPlacedItem.instanceId, {
      scale: Number(next.toFixed(2)),
    });
  };

  const handleRotateSelected = (deltaDeg: number) => {
    if (!selectedPlacedItem) return;
    const step = viewMode === '3d' ? deltaDeg * 3 : deltaDeg;
    onUpdateTransform(selectedPlacedItem.instanceId, {
      rotation: selectedPlacedItem.rotation + step,
    });
  };

  const handleTogglePhotoreal = () => {
    const next = !isPhotoreal;
    setIsPhotoreal(next);
    if (next) {
      setSelectedInstanceId(null);
      setSheetSnap('peek');
    } else {
      setHotspotItem(null);
    }
    showToast(
      next
        ? '실제 조명·그림자 뷰예요 · 가구 위 흰 점을 눌러 정보를 보세요'
        : '실측 배치 편집 모드로 돌아왔어요'
    );
  };

  const cycleSnap = () => {
    if (sheetSnap === 'peek') setSheetSnap('half');
    else if (sheetSnap === 'half') setSheetSnap('full');
    else setSheetSnap('peek');
  };

  const bundleTotal = (items: Product[]) =>
    items.reduce((acc, p) => acc + p.price + p.shippingFee, 0);

  return (
    <div className="relative h-full w-full overflow-hidden bg-[#191F28] animate-screen-in">
      {/* 2D Real-Photo Canvas OR Three.js 3D Room Canvas */}
      {viewMode === '2d' ? (
        <StudioKonvaCanvas
          space={space}
          placedItems={placedItems}
          selectedInstanceId={selectedInstanceId}
          isPhotoreal={isPhotoreal}
          onSelect={setSelectedInstanceId}
          onHotspotSelect={(item) => setHotspotItem(item)}
          onUpdateTransform={onUpdateTransform}
          onDuplicateProduct={(product) => {
            onAddProduct(product);
            showToast(`${product.shortName}을(를) 하나 더 배치했어요`);
          }}
          onSwapRequest={(item) => {
            setActiveTab('compare');
            setCompareCategory(item.product.category);
            setSheetSnap('half');
            showToast(
              `${CATEGORY_LABELS[item.product.category]} 비교 후보를 보여드려요`
            );
          }}
          onRemovePlaced={(instanceId) => {
            const target = placedItems.find((i) => i.instanceId === instanceId);
            onRemovePlaced(instanceId);
            if (selectedInstanceId === instanceId) setSelectedInstanceId(null);
            if (target) showToast(`${target.product.shortName}을(를) 삭제했어요`);
          }}
          onCanvasTapEmpty={() => {
            if (sheetSnap === 'full') setSheetSnap('half');
          }}
        />
      ) : (
        <StudioThreeCanvas
          space={space}
          placedItems={placedItems}
          selectedInstanceId={selectedInstanceId}
          isPhotoreal={isPhotoreal}
          onSelect={setSelectedInstanceId}
          onHotspotSelect={(item) => setHotspotItem(item)}
          onUpdateTransform={onUpdateTransform}
          onDuplicateProduct={(product) => {
            onAddProduct(product);
            showToast(`${product.shortName}을(를) 3D 방에 하나 더 놓았어요`);
          }}
          onSwapRequest={(item) => {
            setActiveTab('compare');
            setCompareCategory(item.product.category);
            setSheetSnap('half');
            showToast(
              `${CATEGORY_LABELS[item.product.category]} 비교 후보를 보여드려요`
            );
          }}
          onRemovePlaced={(instanceId) => {
            const target = placedItems.find((i) => i.instanceId === instanceId);
            onRemovePlaced(instanceId);
            if (selectedInstanceId === instanceId) setSelectedInstanceId(null);
            if (target) showToast(`${target.product.shortName}을(를) 삭제했어요`);
          }}
        />
      )}

      {/* Top Floating Header & Real-time Budget Gauge */}
      <header className="relative z-20 px-4 pt-3 space-y-2 pointer-events-none">
        <div className="flex items-center justify-between gap-2 pointer-events-auto">
          <button
            type="button"
            onClick={onBackHome}
            aria-label="홈으로 돌아가기"
            className="w-10 h-10 rounded-full bg-white/95 backdrop-blur-md shadow-[0_4px_14px_rgba(25,31,40,0.12)] flex items-center justify-center text-[#191F28] hover:bg-white active:scale-95 transition-all cursor-pointer shrink-0"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>

          {/* 2D Photo / 3D Three.js Mode Switcher Pill */}
          <div className="inline-flex items-center gap-0.5 bg-white/95 backdrop-blur-md p-1 rounded-full shadow-[0_4px_14px_rgba(25,31,40,0.12)]">
            <button
              type="button"
              onClick={() => {
                setViewMode('2d');
                showToast('2D 실제 사진 배치 모드로 전환했어요');
              }}
              className={`h-8 px-3 rounded-full inline-flex items-center gap-1 text-[12px] font-bold transition-all cursor-pointer ${
                viewMode === '2d'
                  ? 'bg-[#191F28] text-white'
                  : 'text-[#4E5968] hover:text-[#191F28]'
              }`}
            >
              <ImageIcon className="w-3.5 h-3.5" />
              2D 사진
            </button>
            <button
              type="button"
              onClick={() => {
                setViewMode('3d');
                showToast('Three.js 3D 공간 배치 모드로 전환했어요');
              }}
              className={`h-8 px-3 rounded-full inline-flex items-center gap-1 text-[12px] font-bold transition-all cursor-pointer ${
                viewMode === '3d'
                  ? 'bg-[#3182F6] text-white'
                  : 'text-[#4E5968] hover:text-[#191F28]'
              }`}
            >
              <Box className="w-3.5 h-3.5" />
              3D 공간
            </button>
          </div>

          <button
            type="button"
            onClick={handleTogglePhotoreal}
            className={`h-10 px-3 rounded-full backdrop-blur-md shadow-[0_4px_14px_rgba(25,31,40,0.12)] inline-flex items-center gap-1.5 text-[12px] font-bold transition-all active:scale-95 cursor-pointer shrink-0 ${
              isPhotoreal
                ? 'bg-[#3182F6] text-white'
                : 'bg-white/95 text-[#191F28] hover:bg-white'
            }`}
          >
            <Wand2 className="w-3.5 h-3.5" />
            <span>{isPhotoreal ? '조명 ON' : '실제처럼'}</span>
          </button>
        </div>

        {/* Floating Budget Guard Pill */}
        <div className="pointer-events-auto">
          <BudgetGaugePill
            currentTotal={grandTotal}
            budget={space.budget}
            itemCount={placedItems.length}
            onEditBudget={() => setIsBudgetModalOpen(true)}
            onOptimizeOverBudget={handleOptimizeOverBudget}
          />
        </div>

        {/* Version Switcher (A안/B안) + Undo/Redo Controls */}
        <div className="flex items-center justify-between gap-2 pointer-events-auto">
          <div className="inline-flex items-center gap-1 bg-white/90 backdrop-blur-md p-1 rounded-full shadow-[0_4px_12px_rgba(25,31,40,0.10)]">
            {versions.map((ver) => {
              const active = ver.id === activeVersionId;
              return (
                <button
                  key={ver.id}
                  type="button"
                  onClick={() => {
                    setSelectedInstanceId(null);
                    onSelectVersion(ver.id);
                    showToast(`${ver.name}으로 전환했어요`);
                  }}
                  className={`px-2.5 py-1 rounded-full text-[11px] font-bold transition-all cursor-pointer ${
                    active
                      ? 'bg-[#191F28] text-white'
                      : 'text-[#4E5968] hover:text-[#191F28]'
                  }`}
                >
                  {ver.name}
                </button>
              );
            })}
          </div>

          <div className="inline-flex items-center gap-1 bg-white/90 backdrop-blur-md p-1 rounded-full shadow-[0_4px_12px_rgba(25,31,40,0.10)]">
            <button
              type="button"
              onClick={onUndo}
              disabled={!canUndo}
              aria-label="실행 취소"
              className="w-7 h-7 rounded-full flex items-center justify-center text-[#191F28] hover:bg-[#F2F4F6] disabled:opacity-35 cursor-pointer disabled:cursor-not-allowed transition-colors"
            >
              <Undo2 className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={onRedo}
              disabled={!canRedo}
              aria-label="다시 실행"
              className="w-7 h-7 rounded-full flex items-center justify-center text-[#191F28] hover:bg-[#F2F4F6] disabled:opacity-35 cursor-pointer disabled:cursor-not-allowed transition-colors"
            >
              <Redo2 className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </header>

      {/* Toss Floating Toast */}
      {toastMessage && (
        <div className="pointer-events-none absolute inset-x-0 top-[210px] z-40 flex justify-center px-5">
          <div className="bg-[#191F28]/90 backdrop-blur-md text-white text-[13px] font-semibold px-4 py-2.5 rounded-full shadow-lg text-center">
            {toastMessage}
          </div>
        </div>
      )}

      {/* Selected Furniture Precision Direction & Position Control Dock (shown cleanly in peek mode) */}
      {selectedPlacedItem && !isPhotoreal && sheetSnap === 'peek' && (
        <div
          className="absolute inset-x-4 z-30 transition-all duration-300"
          style={{
            bottom: 'calc(18% + 10px)',
          }}
        >
          <div className="bg-[#191F28]/95 backdrop-blur-md text-white rounded-[18px] p-2.5 shadow-[0_10px_28px_rgba(25,31,40,0.34)] space-y-2">
            {/* Row 1: Info + Flip / Rotate / Layer / Delete */}
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 min-w-0">
                <div className="w-8 h-8 rounded-[10px] bg-white p-1 flex items-center justify-center shrink-0">
                  <img
                    src={selectedPlacedItem.product.imageUrl}
                    alt={selectedPlacedItem.product.shortName}
                    className="w-full h-full object-contain"
                  />
                </div>
                <div className="min-w-0">
                  <div className="text-[12px] font-bold truncate">
                    {selectedPlacedItem.product.shortName}
                  </div>
                  <div className="text-[10px] text-white/70 tabular-nums">
                    {formatKrw(selectedPlacedItem.product.price)} ·{' '}
                    {Math.round(
                      selectedPlacedItem.product.widthCm * selectedPlacedItem.scale
                    )}
                    ×
                    {Math.round(
                      selectedPlacedItem.product.heightCm * selectedPlacedItem.scale
                    )}
                    cm
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-1 shrink-0">
                <button
                  type="button"
                  title="좌우 방향 반전"
                  onClick={() =>
                    onUpdateTransform(selectedPlacedItem.instanceId, {
                      flipX: !selectedPlacedItem.flipX,
                    })
                  }
                  className="h-7 px-2 rounded-[9px] bg-white/14 hover:bg-white/24 inline-flex items-center gap-1 text-[11px] font-bold cursor-pointer transition-colors"
                >
                  <FlipHorizontal2 className="w-3.5 h-3.5" />
                  방향
                </button>
                <button
                  type="button"
                  title="앞으로 보내기"
                  onClick={() =>
                    onChangeZIndex(selectedPlacedItem.instanceId, 'front')
                  }
                  className="w-7 h-7 rounded-[9px] bg-white/12 hover:bg-white/22 flex items-center justify-center cursor-pointer transition-colors"
                >
                  <BringToFront className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  title="뒤로 보내기"
                  onClick={() =>
                    onChangeZIndex(selectedPlacedItem.instanceId, 'back')
                  }
                  className="w-7 h-7 rounded-[9px] bg-white/12 hover:bg-white/22 flex items-center justify-center cursor-pointer transition-colors"
                >
                  <SendToBack className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  title="삭제"
                  onClick={() => {
                    onRemovePlaced(selectedPlacedItem.instanceId);
                    setSelectedInstanceId(null);
                    showToast(`${selectedPlacedItem.product.shortName}을(를) 뺐어요`);
                  }}
                  className="w-7 h-7 rounded-[9px] bg-[#F04452]/25 hover:bg-[#F04452]/40 text-[#FF8A94] flex items-center justify-center cursor-pointer transition-colors"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            {/* Row 2: Precision Position Nudge + Rotation + Size + Duplicate/Swap */}
            <div className="flex items-center justify-between gap-1.5 pt-1.5 border-t border-white/10">
              {/* Position Nudge Arrows */}
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  aria-label="왼쪽으로 이동"
                  onClick={() => handleNudgeSelected(-0.03, 0)}
                  className="w-7 h-7 rounded-[8px] bg-white/10 hover:bg-white/20 flex items-center justify-center cursor-pointer"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  aria-label="위로 이동"
                  onClick={() => handleNudgeSelected(0, -0.025)}
                  className="w-7 h-7 rounded-[8px] bg-white/10 hover:bg-white/20 flex items-center justify-center cursor-pointer"
                >
                  <ArrowUp className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  aria-label="아래로 이동"
                  onClick={() => handleNudgeSelected(0, 0.025)}
                  className="w-7 h-7 rounded-[8px] bg-white/10 hover:bg-white/20 flex items-center justify-center cursor-pointer"
                >
                  <ArrowDown className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  aria-label="오른쪽으로 이동"
                  onClick={() => handleNudgeSelected(0.03, 0)}
                  className="w-7 h-7 rounded-[8px] bg-white/10 hover:bg-white/20 flex items-center justify-center cursor-pointer"
                >
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>

              {/* Rotate & Scale */}
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  title="왼쪽 회전"
                  onClick={() => handleRotateSelected(-10)}
                  className="w-7 h-7 rounded-[8px] bg-white/10 hover:bg-white/20 flex items-center justify-center cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  title="오른쪽 회전"
                  onClick={() => handleRotateSelected(10)}
                  className="w-7 h-7 rounded-[8px] bg-white/10 hover:bg-white/20 flex items-center justify-center cursor-pointer"
                >
                  <RotateCw className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  title="크기 작게"
                  onClick={() => handleScaleSelected(-0.1)}
                  className="w-7 h-7 rounded-[8px] bg-white/10 hover:bg-white/20 flex items-center justify-center cursor-pointer"
                >
                  <Minus className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  title="크기 크게"
                  onClick={() => handleScaleSelected(0.1)}
                  className="w-7 h-7 rounded-[8px] bg-white/10 hover:bg-white/20 flex items-center justify-center cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                </button>
              </div>

              {/* Duplicate & Swap */}
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  title="하나 더 배치"
                  onClick={() => {
                    onAddProduct(selectedPlacedItem.product);
                    showToast(`${selectedPlacedItem.product.shortName}을(를) 하나 더 놓았어요`);
                  }}
                  className="h-7 px-2 rounded-[8px] bg-[#3182F6] hover:bg-[#1B64DA] inline-flex items-center gap-1 text-[10px] font-bold cursor-pointer"
                >
                  <CopyPlus className="w-3 h-3" />
                  복제
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* 3-Stage Studio Bottom Sheet */}
      <BottomSheet
        snap={sheetSnap}
        onSnapChange={setSheetSnap}
        scrollResetKey={activeTab}
        header={
          <div className="pb-3">
            {/* Compact Live Summary Row */}
            <div className="flex items-center justify-between gap-2 mb-3">
              <div className="flex items-baseline gap-2 min-w-0">
                <span className="text-[15px] font-bold text-[#191F28] tabular-nums">
                  배치 {placedItems.length}개
                </span>
                <span className="text-[14px] font-bold text-[#3182F6] tabular-nums truncate">
                  {formatKrw(grandTotal)}
                </span>
              </div>

              <div className="flex items-center gap-1.5 shrink-0">
                {placedItems.length > 0 && (
                  <button
                    type="button"
                    onClick={() => setIsCheckoutOpen(true)}
                    className="h-8 px-3 rounded-full bg-[#3182F6] hover:bg-[#1B64DA] text-white text-[12px] font-bold inline-flex items-center gap-1 transition-all active:scale-95 cursor-pointer"
                  >
                    <ShoppingBag className="w-3.5 h-3.5" />
                    결제 준비
                  </button>
                )}
                <button
                  type="button"
                  onClick={cycleSnap}
                  aria-label="바텀 시트 높이 조절"
                  className="w-8 h-8 rounded-full bg-[#F2F4F6] hover:bg-[#E5E8EB] text-[#4E5968] flex items-center justify-center cursor-pointer transition-colors"
                >
                  {sheetSnap === 'full' ? (
                    <ChevronDown className="w-4 h-4" />
                  ) : (
                    <ChevronUp className="w-4 h-4" />
                  )}
                </button>
              </div>
            </div>

            {/* 3 Toss-Style Segmented Tabs */}
            <div className="grid grid-cols-3 gap-1 p-1 bg-[#F2F4F6] rounded-[14px]">
              {[
                { id: 'ai' as const, label: 'AI 코디', icon: Sparkles },
                { id: 'catalog' as const, label: '상품 추가', icon: PackagePlus },
                {
                  id: 'compare' as const,
                  label: `비교함 ${compareProducts.length}`,
                  icon: ArrowLeftRight,
                },
              ].map((tab) => {
                const Icon = tab.icon;
                const active = activeTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => {
                      setActiveTab(tab.id);
                      if (sheetSnap === 'peek') setSheetSnap('half');
                    }}
                    className={`h-[36px] rounded-[11px] inline-flex items-center justify-center gap-1.5 text-[13px] font-bold transition-all cursor-pointer ${
                      active
                        ? 'bg-white text-[#191F28] shadow-[0_2px_8px_rgba(25,31,40,0.06)]'
                        : 'text-[#8B95A1] hover:text-[#4E5968]'
                    }`}
                  >
                    <Icon
                      className={`w-3.5 h-3.5 ${active ? 'text-[#3182F6]' : ''}`}
                    />
                    <span>{tab.label}</span>
                  </button>
                );
              })}
            </div>
          </div>
        }
        footer={
          activeTab === 'ai' && sheetSnap !== 'peek' ? (
            <form onSubmit={handleChatSubmit} className="flex items-center gap-2">
              <input
                type="text"
                value={chatInput}
                onChange={(e) => setChatInput(e.target.value)}
                placeholder="예: 미니멀 카페 느낌으로 바꿔줘 / 예산 줄여줘"
                className="flex-1 h-[44px] px-3.5 rounded-[14px] bg-[#F2F4F6] text-[14px] font-medium text-[#191F28] placeholder:text-[#8B95A1] outline-none focus:ring-2 focus:ring-[#3182F6]/30 focus:bg-white transition-all"
              />
              <button
                type="submit"
                disabled={isAiThinking}
                aria-label="메시지 보내기"
                className="w-[44px] h-[44px] rounded-[14px] bg-[#3182F6] hover:bg-[#1B64DA] disabled:opacity-50 text-white flex items-center justify-center shrink-0 active:scale-95 transition-all cursor-pointer"
              >
                <Send className="w-4 h-4" />
              </button>
            </form>
          ) : undefined
        }
      >
        {/* TAB 1: PHASE 4 AI STYLING CHAT */}
        {activeTab === 'ai' && (
          <div className="space-y-3.5 pt-1">
            {/* Automatic Context Pill */}
            <div className="px-3 py-2 rounded-[12px] bg-[#F9FAFB] border border-[#E5E8EB]/70 flex items-center justify-between gap-2 text-[11px] font-semibold text-[#4E5968] tabular-nums">
              <span className="truncate">
                자동 참조 · {space.name || '2층 다락방'} ({space.estimatedWidthCm}cm)
              </span>
              <span className="text-[#3182F6] shrink-0">
                남은 예산 {formatKrw(remainingBudget)}
              </span>
            </div>

            {/* Quick Suggestion Chips */}
            <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
              {[
                '만화방 느낌으로 꾸며줘',
                '미니멀 카페 스타일로',
                '따뜻한 월넛 빈티지로',
                '예산에 맞게 줄여줘',
              ].map((prompt) => (
                <button
                  key={prompt}
                  type="button"
                  onClick={() => handleSendChat(prompt)}
                  className="shrink-0 px-3 py-1.5 rounded-full bg-[#E8F3FF] hover:bg-[#D7E9FF] text-[#3182F6] text-[12px] font-semibold transition-colors cursor-pointer"
                >
                  {prompt}
                </button>
              ))}
            </div>

            {messages.map((msg) => (
              <div
                key={msg.id}
                className={`flex flex-col ${
                  msg.role === 'user' ? 'items-end' : 'items-start'
                }`}
              >
                <div
                  className={`max-w-[92%] px-3.5 py-2.5 rounded-[18px] text-[14px] leading-[1.5] font-medium ${
                    msg.role === 'user'
                      ? 'bg-[#3182F6] text-white rounded-br-[6px]'
                      : 'bg-[#F2F4F6] text-[#191F28] rounded-bl-[6px]'
                  }`}
                >
                  {msg.text}
                </div>

                {/* Recommended Real-SKU Bundle Card */}
                {msg.bundleProducts && msg.bundleProducts.length > 0 && (
                  <div className="mt-2.5 w-full bg-[#F9FAFB] rounded-[20px] p-4 border border-[#E5E8EB]/70">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <span className="text-[11px] font-bold text-[#3182F6]">
                          실제 DB 검증 상품 조합
                        </span>
                        <h3 className="text-[15px] font-bold text-[#191F28]">
                          {msg.conceptTitle ||
                            `추천 세트 ${msg.bundleProducts.length}종`}
                        </h3>
                        {msg.conceptReason && (
                          <p className="mt-0.5 text-[12px] font-medium text-[#4E5968] leading-snug">
                            {msg.conceptReason}
                          </p>
                        )}
                      </div>
                      <div className="text-right tabular-nums shrink-0">
                        <div className="text-[15px] font-bold text-[#191F28]">
                          {formatKrw(bundleTotal(msg.bundleProducts))}
                        </div>
                        <div
                          className={`text-[11px] font-semibold ${
                            bundleTotal(msg.bundleProducts) <= space.budget
                              ? 'text-[#03B26C]'
                              : 'text-[#F04452]'
                          }`}
                        >
                          {bundleTotal(msg.bundleProducts) <= space.budget
                            ? '예산 내 추천'
                            : '예산 초과 주의'}
                        </div>
                      </div>
                    </div>

                    <div className="mt-3 space-y-2">
                      {msg.bundleProducts.map((p) => {
                        const isPlaced = placedProductIds.has(p.id);
                        return (
                          <div
                            key={p.id}
                            className="bg-white rounded-[14px] p-2.5 space-y-2"
                          >
                            <div className="flex items-center justify-between gap-2.5">
                              <div className="flex items-center gap-2.5 min-w-0">
                                <ProductThumb
                                  imageUrl={p.imageUrl}
                                  alt={p.shortName}
                                  size="sm"
                                />
                                <div className="min-w-0">
                                  <div className="flex items-center gap-1.5">
                                    <span
                                      className="text-[10px] font-bold px-1.5 py-0.5 rounded-md shrink-0"
                                      style={{
                                        backgroundColor: p.merchantBadgeBg,
                                        color: p.merchantBadgeText,
                                      }}
                                    >
                                      {p.merchant}
                                    </span>
                                    <span className="text-[13px] font-bold text-[#191F28] truncate">
                                      {p.shortName}
                                    </span>
                                  </div>
                                  <div className="text-[12px] font-semibold text-[#4E5968] tabular-nums mt-0.5">
                                    {formatKrw(p.price)}
                                    <span className="text-[#8B95A1] font-medium ml-1">
                                      · {p.widthCm}×{p.heightCm}cm
                                    </span>
                                  </div>
                                </div>
                              </div>

                              <button
                                type="button"
                                onClick={() => {
                                  if (isPlaced) {
                                    const target = placedItems.find(
                                      (i) => i.product.id === p.id
                                    );
                                    if (target) onRemovePlaced(target.instanceId);
                                  } else {
                                    onAddProduct(p);
                                    showToast(`${p.shortName}을(를) 공간에 놓았어요`);
                                  }
                                }}
                                className={`shrink-0 h-8 px-3 rounded-[10px] text-[12px] font-bold transition-all cursor-pointer ${
                                  isPlaced
                                    ? 'bg-[#E6F8F0] text-[#03B26C]'
                                    : 'bg-[#E8F3FF] text-[#3182F6] hover:bg-[#D7E9FF]'
                                }`}
                              >
                                {isPlaced ? '배치됨' : '놓기'}
                              </button>
                            </div>

                            {/* Individual secondary actions: Compare & Cheaper alternative */}
                            <div className="flex items-center gap-1.5 pl-[54px]">
                              <button
                                type="button"
                                onClick={() => {
                                  handleToggleCompare(p.id);
                                  showToast(
                                    compareIds.includes(p.id)
                                      ? '비교함에서 뺐어요'
                                      : `${p.shortName}을(를) 비교함에 담았어요`
                                  );
                                }}
                                className="text-[11px] font-semibold text-[#4E5968] hover:text-[#3182F6] bg-[#F2F4F6] px-2 py-0.5 rounded-md cursor-pointer transition-colors"
                              >
                                {compareIds.includes(p.id) ? '비교함 담김' : '+ 비교함'}
                              </button>
                              <button
                                type="button"
                                onClick={() => handleFindCheaperAlternative(p)}
                                className="text-[11px] font-semibold text-[#3182F6] bg-[#E8F3FF]/70 hover:bg-[#E8F3FF] px-2 py-0.5 rounded-md cursor-pointer transition-colors"
                              >
                                더 저렴한 상품 보기
                              </button>
                            </div>
                          </div>
                        );
                      })}
                    </div>

                    <TossButton
                      fullWidth
                      size="md"
                      className="mt-3"
                      onClick={() => {
                        onApplyBundle(msg.bundleProducts ?? []);
                        setSheetSnap('peek');
                        showToast(
                          `${msg.bundleProducts?.length ?? 0}개 실제 가구를 공간에 한 번에 배치했어요`
                        );
                      }}
                    >
                      <Sparkles className="w-4 h-4" />
                      추천 세트 한 번에 배치하기
                    </TossButton>
                  </div>
                )}
              </div>
            ))}

            {/* AI Thinking Shimmer */}
            {isAiThinking && (
              <div className="p-3.5 rounded-[18px] bg-[#F9FAFB] space-y-2">
                <div className="flex items-center gap-2 text-[12px] font-bold text-[#3182F6]">
                  <Sparkles className="w-3.5 h-3.5 animate-pulse" />
                  <span>다락방 구조와 예산에 맞는 실제 판매 가구를 찾고 있어요...</span>
                </div>
                <div className="h-3 w-3/4 rounded-full skeleton-shimmer" />
                <div className="h-3 w-1/2 rounded-full skeleton-shimmer" />
              </div>
            )}
          </div>
        )}

        {/* TAB 2: CATALOG (MULTI-STORE REAL SKUs + URL IMPORT + AUTO CUTOUT) */}
        {activeTab === 'catalog' && (
          <div className="space-y-3 pt-1">
            {/* Dual Import Bar: URL Import + Custom Photo Cutout */}
            <input
              ref={customFileInputRef}
              type="file"
              accept="image/*"
              onChange={handleUploadCustomFurniture}
              className="hidden"
            />
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setIsUrlModalOpen(true)}
                className="p-3 rounded-[16px] bg-[#E8F3FF] hover:bg-[#DCEBFF] text-left transition-colors cursor-pointer"
              >
                <div className="flex items-center gap-1.5 text-[#3182F6]">
                  <Link2 className="w-4 h-4" />
                  <span className="text-[12px] font-bold">쇼핑몰 URL 담기</span>
                </div>
                <p className="mt-1 text-[11px] font-medium text-[#4E5968] leading-snug">
                  이케아·오늘의집·29CM 링크 붙여넣기
                </p>
              </button>

              <button
                type="button"
                disabled={isUploadingFurniture}
                onClick={() => customFileInputRef.current?.click()}
                className="p-3 rounded-[16px] bg-[#F9FAFB] hover:bg-[#F2F4F6] border border-[#E5E8EB]/80 text-left transition-colors cursor-pointer"
              >
                <div className="flex items-center gap-1.5 text-[#191F28]">
                  <ImagePlus className="w-4 h-4 text-[#3182F6]" />
                  <span className="text-[12px] font-bold">
                    {isUploadingFurniture ? '배경 지우는 중...' : '사진 자동 누끼'}
                  </span>
                </div>
                <p className="mt-1 text-[11px] font-medium text-[#4E5968] leading-snug">
                  내 가구 이미지 올려서 바로 방에 놓기
                </p>
              </button>
            </div>

            {/* Category Chips */}
            <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
              {(
                ['all', 'bookshelf', 'sofa', 'table', 'lighting', 'rug'] as const
              ).map((cat) => {
                const active = selectedCategory === cat;
                return (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setSelectedCategory(cat)}
                    className={`shrink-0 px-3 py-1.5 rounded-full text-[12px] font-bold transition-all cursor-pointer ${
                      active
                        ? 'bg-[#191F28] text-white'
                        : 'bg-[#F2F4F6] text-[#4E5968] hover:bg-[#E5E8EB]'
                    }`}
                  >
                    {CATEGORY_LABELS[cat]}
                  </button>
                );
              })}
            </div>

            {/* Product List */}
            <div className="space-y-2.5">
              {filteredCatalog.map((product) => {
                const placedEntry = placedItems.find(
                  (i) => i.product.id === product.id
                );
                const isCompared = compareIds.includes(product.id);
                const fulfillment = FULFILLMENT_LABELS[product.fulfillmentType];
                return (
                  <div
                    key={product.id}
                    className="p-3.5 rounded-[18px] bg-[#F9FAFB] flex items-center justify-between gap-3"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <ProductThumb
                        imageUrl={product.imageUrl}
                        alt={product.name}
                        size="md"
                      />
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <span
                            className="text-[10px] font-bold px-1.5 py-0.5 rounded-md shrink-0"
                            style={{
                              backgroundColor: product.merchantBadgeBg,
                              color: product.merchantBadgeText,
                            }}
                          >
                            {product.merchant}
                          </span>
                          <span
                            className="text-[10px] font-bold px-1.5 py-0.5 rounded-md shrink-0"
                            style={{
                              backgroundColor: fulfillment.bg,
                              color: fulfillment.text,
                            }}
                          >
                            {fulfillment.label}
                          </span>
                        </div>
                        <p className="mt-0.5 text-[14px] font-bold text-[#191F28] truncate">
                          {product.name}
                        </p>
                        <div className="mt-1 flex items-center gap-2 text-[12px] tabular-nums">
                          <span className="font-bold text-[#191F28]">
                            {formatKrw(product.price)}
                          </span>
                          <span className="text-[#8B95A1] font-medium">
                            {product.shippingFee === 0
                              ? '무료배송'
                              : `배송 ${formatKrw(product.shippingFee)}`}
                          </span>
                        </div>
                        <div className="mt-0.5 text-[11px] font-medium text-[#8B95A1] tabular-nums">
                          {product.widthCm}×{product.depthCm}×{product.heightCm}cm ·{' '}
                          <span className="text-[#03B26C] font-semibold">
                            {product.fitLabel}
                          </span>
                        </div>
                      </div>
                    </div>

                    <div className="flex flex-col items-end gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => {
                          if (placedEntry) {
                            onRemovePlaced(placedEntry.instanceId);
                            showToast(`${product.shortName} 배치를 취소했어요`);
                          } else {
                            onAddProduct(product);
                            showToast(`${product.shortName}을(를) 공간에 놓았어요`);
                          }
                        }}
                        className={`h-8 px-3 rounded-[10px] text-[12px] font-bold transition-all cursor-pointer inline-flex items-center gap-1 ${
                          placedEntry
                            ? 'bg-[#E6F8F0] text-[#03B26C]'
                            : 'bg-[#3182F6] text-white hover:bg-[#1B64DA]'
                        }`}
                      >
                        {placedEntry ? (
                          <>
                            <Check className="w-3.5 h-3.5" />
                            배치됨
                          </>
                        ) : (
                          '배치하기'
                        )}
                      </button>

                      <button
                        type="button"
                        onClick={() => handleToggleCompare(product.id)}
                        className={`inline-flex items-center gap-1 text-[11px] font-semibold cursor-pointer ${
                          isCompared ? 'text-[#3182F6]' : 'text-[#8B95A1]'
                        }`}
                      >
                        <Bookmark
                          className="w-3 h-3"
                          fill={isCompared ? '#3182F6' : 'none'}
                        />
                        {isCompared ? '비교함' : '비교 담기'}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* TAB 3: PHASE 4 MULTI-STORE COMPARE MATRIX */}
        {activeTab === 'compare' && (
          <div className="space-y-3 pt-1">
            <div className="flex items-center justify-between gap-2">
              <p className="text-[13px] font-semibold text-[#4E5968]">
                상품가+배송비 최저가를 자동 비교해요
              </p>
              <button
                type="button"
                onClick={() => setIsUrlModalOpen(true)}
                className="shrink-0 inline-flex items-center gap-1 text-[11px] font-bold text-[#3182F6] bg-[#E8F3FF] hover:bg-[#D7E9FF] px-2.5 py-1 rounded-full cursor-pointer transition-colors"
              >
                <Link2 className="w-3 h-3" />
                URL 추가
              </button>
            </div>

            {/* Category Filter Pills for Compare Matrix */}
            <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
              {(
                ['all', 'bookshelf', 'sofa', 'table', 'lighting', 'rug'] as const
              ).map((cat) => {
                const count =
                  cat === 'all'
                    ? compareProducts.length
                    : compareProducts.filter((p) => p.category === cat).length;
                const active = compareCategory === cat;
                return (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setCompareCategory(cat)}
                    className={`shrink-0 px-3 py-1.5 rounded-full text-[12px] font-bold transition-all cursor-pointer tabular-nums ${
                      active
                        ? 'bg-[#191F28] text-white'
                        : 'bg-[#F2F4F6] text-[#4E5968] hover:bg-[#E5E8EB]'
                    }`}
                  >
                    {CATEGORY_LABELS[cat]} {count}
                  </button>
                );
              })}
            </div>

            {filteredCompareProducts.length === 0 ? (
              <div className="py-10 text-center bg-[#F9FAFB] rounded-[18px]">
                <p className="text-[14px] font-bold text-[#4E5968]">
                  이 카테고리에 담긴 비교 상품이 없어요
                </p>
                <p className="mt-1 text-[12px] text-[#8B95A1]">
                  상품 추가 탭이나 외부 쇼핑몰 URL로 후보를 담아보세요.
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-2 gap-2.5">
                {filteredCompareProducts.map((product) => {
                  const totalCost = product.price + product.shippingFee;
                  const isCheapest =
                    cheapestByCategory[product.category]?.id === product.id;
                  const isPlaced = placedProductIds.has(product.id);
                  const fulfillment = FULFILLMENT_LABELS[product.fulfillmentType];

                  return (
                    <div
                      key={product.id}
                      className={`p-3.5 rounded-[18px] bg-[#F9FAFB] flex flex-col justify-between border ${
                        isPlaced ? 'border-[#3182F6]' : 'border-transparent'
                      }`}
                    >
                      <div>
                        <div className="flex items-center justify-between gap-1">
                          <span
                            className="text-[10px] font-bold px-1.5 py-0.5 rounded-md"
                            style={{
                              backgroundColor: product.merchantBadgeBg,
                              color: product.merchantBadgeText,
                            }}
                          >
                            {product.merchant}
                          </span>
                          {isCheapest && (
                            <span className="text-[10px] font-bold text-[#3182F6] bg-[#E8F3FF] px-1.5 py-0.5 rounded-full">
                              가장 저렴해요
                            </span>
                          )}
                        </div>

                        <div className="mt-2.5 flex items-center gap-2">
                          <ProductThumb
                            imageUrl={product.imageUrl}
                            alt={product.shortName}
                            size="sm"
                          />
                          <div className="min-w-0">
                            <div className="text-[13px] font-bold text-[#191F28] leading-snug line-clamp-2">
                              {product.shortName}
                            </div>
                            <span
                              className="inline-block mt-0.5 text-[9px] font-bold px-1.5 py-0.5 rounded"
                              style={{
                                backgroundColor: fulfillment.bg,
                                color: fulfillment.text,
                              }}
                            >
                              {fulfillment.label}
                            </span>
                          </div>
                        </div>

                        <div className="mt-3 pt-2.5 border-t border-[#E5E8EB]/70 space-y-1 text-[11.5px] tabular-nums">
                          <div className="flex justify-between">
                            <span className="text-[#8B95A1]">최종 예상가</span>
                            <span className="font-bold text-[#191F28]">
                              {formatKrw(totalCost)}
                            </span>
                          </div>
                          <div className="flex justify-between">
                            <span className="text-[#8B95A1]">규격</span>
                            <span className="font-semibold text-[#4E5968]">
                              {product.widthCm}×{product.heightCm}cm
                            </span>
                          </div>
                          <div className="flex justify-between">
                            <span className="text-[#8B95A1]">적합도</span>
                            <span className="font-semibold text-[#03B26C]">
                              {product.fitLabel}
                            </span>
                          </div>
                          <div className="flex justify-between">
                            <span className="text-[#8B95A1]">평점·배송</span>
                            <span className="font-semibold text-[#4E5968] inline-flex items-center gap-0.5">
                              <Star className="w-3 h-3 text-[#FF9800] fill-[#FF9800]" />
                              {product.rating} · {product.deliveryDays}일
                            </span>
                          </div>
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={() => {
                          onSwapCategoryProduct(product);
                          showToast(`${product.shortName}(으)로 공간에 바꿔 놓았어요`);
                        }}
                        className={`mt-3 w-full h-[34px] rounded-[11px] text-[12px] font-bold transition-all cursor-pointer ${
                          isPlaced
                            ? 'bg-[#E6F8F0] text-[#03B26C]'
                            : 'bg-[#E8F3FF] text-[#3182F6] hover:bg-[#D7E9FF]'
                        }`}
                      >
                        {isPlaced ? '현재 배치 중' : '공간에 바꿔놓기'}
                      </button>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}
      </BottomSheet>

      {/* External Shopping Mall URL Import Modal */}
      <UrlImportModal
        isOpen={isUrlModalOpen}
        onClose={() => setIsUrlModalOpen(false)}
        onImportProduct={handleImportUrlProduct}
      />

      {/* Photoreal Mode Linked SKU Hotspot Detail Sheet */}
      {hotspotItem && (
        <div
          onClick={() => setHotspotItem(null)}
          className="absolute inset-0 z-50 bg-black/40 backdrop-blur-[2px] flex items-end justify-center"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full bg-white rounded-t-[24px] p-5 pb-7 shadow-2xl"
          >
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                <ProductThumb
                  imageUrl={hotspotItem.product.imageUrl}
                  alt={hotspotItem.product.name}
                  size="lg"
                />
                <div className="min-w-0">
                  <span
                    className="inline-block text-[11px] font-bold px-2 py-0.5 rounded-md"
                    style={{
                      backgroundColor: hotspotItem.product.merchantBadgeBg,
                      color: hotspotItem.product.merchantBadgeText,
                    }}
                  >
                    {hotspotItem.product.merchant}
                  </span>
                  <h3 className="mt-1 text-[16px] font-bold text-[#191F28] leading-snug">
                    {hotspotItem.product.name}
                  </h3>
                  <p className="mt-0.5 text-[12px] font-medium text-[#8B95A1] tabular-nums">
                    실측 {hotspotItem.product.widthCm}×{hotspotItem.product.depthCm}×
                    {hotspotItem.product.heightCm}cm · 예상 배송{' '}
                    {hotspotItem.product.deliveryDays}일
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setHotspotItem(null)}
                className="w-8 h-8 rounded-full bg-[#F2F4F6] flex items-center justify-center text-[#4E5968] cursor-pointer shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="mt-4 p-3.5 rounded-[16px] bg-[#F9FAFB] flex items-center justify-between tabular-nums">
              <span className="text-[13px] font-semibold text-[#4E5968]">
                상품가 + 배송비
              </span>
              <span className="text-[18px] font-bold text-[#191F28]">
                {formatKrw(
                  hotspotItem.product.price + hotspotItem.product.shippingFee
                )}
              </span>
            </div>

            <div className="mt-4 grid grid-cols-2 gap-2">
              <TossButton
                variant="soft"
                size="md"
                onClick={() => {
                  setHotspotItem(null);
                  setIsPhotoreal(false);
                  setActiveTab('compare');
                  setCompareCategory(hotspotItem.product.category);
                  setSheetSnap('half');
                }}
              >
                다른 상품 비교
              </TossButton>
              <TossButton
                size="md"
                onClick={() => {
                  setHotspotItem(null);
                  setIsCheckoutOpen(true);
                }}
              >
                결제 요약 보기
              </TossButton>
            </div>
          </div>
        </div>
      )}

      {/* Inline Toss Budget Quick-Edit Modal */}
      {isBudgetModalOpen && (
        <div
          onClick={() => setIsBudgetModalOpen(false)}
          className="absolute inset-0 z-50 bg-black/45 backdrop-blur-[2px] flex items-end justify-center"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full bg-white rounded-t-[24px] p-5 pb-7 shadow-2xl"
          >
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-[18px] font-bold text-[#191F28]">
                총 예산 빠르게 바꾸기
              </h3>
              <button
                type="button"
                onClick={() => setIsBudgetModalOpen(false)}
                className="w-8 h-8 rounded-full bg-[#F2F4F6] flex items-center justify-center text-[#4E5968] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="text-[28px] font-bold text-[#191F28] tabular-nums">
              {formatKrw(space.budget)}
            </div>
            <p className="mt-1 text-[13px] font-medium text-[#4E5968] tabular-nums">
              현재 배치 금액 {formatKrw(grandTotal)}
            </p>

            <div className="mt-4 grid grid-cols-4 gap-2">
              {[500_000, 1_000_000, 1_500_000, 2_500_000].map((preset) => (
                <button
                  key={preset}
                  type="button"
                  onClick={() => onUpdateBudget(preset)}
                  className={`h-10 rounded-[12px] text-[13px] font-bold tabular-nums cursor-pointer transition-colors ${
                    space.budget === preset
                      ? 'bg-[#E8F3FF] text-[#3182F6]'
                      : 'bg-[#F2F4F6] text-[#4E5968]'
                  }`}
                >
                  {preset / 10000}만
                </button>
              ))}
            </div>

            <div className="mt-5">
              <TossButton
                fullWidth
                size="md"
                onClick={() => setIsBudgetModalOpen(false)}
              >
                적용하기
              </TossButton>
            </div>
          </div>
        </div>
      )}

      {/* Toss One-Stop Checkout Preview Sheet */}
      {isCheckoutOpen && (
        <div
          onClick={() => setIsCheckoutOpen(false)}
          className="absolute inset-0 z-50 bg-black/45 backdrop-blur-[2px] flex items-end justify-center"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-h-[82%] bg-white rounded-t-[24px] p-5 pb-6 flex flex-col shadow-2xl"
          >
            <div className="flex items-center justify-between mb-3 shrink-0">
              <div>
                <h3 className="text-[18px] font-bold text-[#191F28]">
                  {space.name || '2층 다락방'} 통합 결제 요약
                </h3>
                <p className="text-[13px] font-medium text-[#4E5968]">
                  총 {placedItems.length}개 상품 ({merchantGroups.length}개 판매처)
                </p>
              </div>
              <button
                type="button"
                onClick={() => setIsCheckoutOpen(false)}
                className="w-8 h-8 rounded-full bg-[#F2F4F6] flex items-center justify-center text-[#4E5968] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div
              className={`mb-3 px-3.5 py-2.5 rounded-[14px] text-[13px] font-bold tabular-nums ${
                grandTotal <= space.budget
                  ? 'bg-[#E6F8F0] text-[#03B26C]'
                  : 'bg-[#FFEBEE] text-[#F04452]'
              }`}
            >
              {grandTotal <= space.budget
                ? `예산보다 ${formatKrw(space.budget - grandTotal)} 아꼈어요`
                : `예산보다 ${formatKrw(grandTotal - space.budget)} 초과됐어요`}
            </div>

            <div className="flex-1 overflow-y-auto space-y-2.5 no-scrollbar">
              {merchantGroups.map((group) => (
                <div
                  key={group.merchant}
                  className="p-3.5 rounded-[16px] bg-[#F9FAFB] space-y-2"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-[13px] font-bold text-[#191F28]">
                      {group.merchant}
                    </span>
                    <span className="text-[12px] font-semibold text-[#8B95A1] tabular-nums">
                      배송비 {group.shipping === 0 ? '무료' : formatKrw(group.shipping)}
                    </span>
                  </div>
                  {group.items.map((item) => (
                    <div
                      key={item.instanceId}
                      className="flex items-center justify-between gap-2 text-[13px] tabular-nums"
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        <ProductThumb
                          imageUrl={item.product.imageUrl}
                          alt={item.product.shortName}
                          size="sm"
                        />
                        <span className="text-[#4E5968] truncate">
                          {item.product.name}
                        </span>
                      </div>
                      <span className="font-bold text-[#191F28] shrink-0">
                        {formatKrw(item.product.price)}
                      </span>
                    </div>
                  ))}
                </div>
              ))}
            </div>

            <div className="mt-4 pt-3 border-t border-[#F2F4F6] shrink-0">
              <div className="flex items-center justify-between mb-3 tabular-nums">
                <span className="text-[14px] font-semibold text-[#4E5968]">
                  최종 결제 예정 금액
                </span>
                <span className="text-[20px] font-bold text-[#191F28]">
                  {formatKrw(grandTotal)}
                </span>
              </div>
              <TossButton
                fullWidth
                onClick={() => {
                  setIsCheckoutOpen(false);
                  onProceedCheckout();
                }}
              >
                {formatKrw(grandTotal)} 통합 결제 진행하기
              </TossButton>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
