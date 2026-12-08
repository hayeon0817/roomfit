import { useMemo, useState } from 'react';
import {
  ArrowLeftRight,
  Bookmark,
  Check,
  Link2,
  Sparkles,
  Star,
  Trash2,
} from 'lucide-react';
import type {
  PlacedItem,
  Product,
  ProductCategory,
  SpaceConfig,
} from '../types/interior';
import {
  CATEGORY_LABELS,
  FULFILLMENT_LABELS,
  formatKrw,
} from '../data/mockProducts';
import { ProductThumb } from '../components/ui/ProductThumb';
import { TossCard } from '../components/ui/TossCard';
import { UrlImportModal } from '../components/compare/UrlImportModal';

interface CompareScreenProps {
  space: SpaceConfig;
  catalog: Product[];
  compareIds: string[];
  placedItems: PlacedItem[];
  onToggleCompare: (productId: string) => void;
  onSwapAndGoEditor: (product: Product) => void;
  onImportUrlProduct: (product: Product, placeImmediately: boolean) => void;
}

export function CompareScreen({
  space,
  catalog,
  compareIds,
  placedItems,
  onToggleCompare,
  onSwapAndGoEditor,
  onImportUrlProduct,
}: CompareScreenProps) {
  const [selectedCategory, setSelectedCategory] = useState<ProductCategory | 'all'>(
    'all'
  );
  const [isUrlModalOpen, setIsUrlModalOpen] = useState(false);

  const compareProducts = useMemo(
    () => catalog.filter((p) => compareIds.includes(p.id)),
    [catalog, compareIds]
  );

  const filtered = useMemo(() => {
    if (selectedCategory === 'all') return compareProducts;
    return compareProducts.filter((p) => p.category === selectedCategory);
  }, [compareProducts, selectedCategory]);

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

  const placedProductIds = useMemo(
    () => new Set(placedItems.map((i) => i.product.id)),
    [placedItems]
  );

  const suggestedExtras = useMemo(
    () => catalog.filter((p) => !compareIds.includes(p.id)).slice(0, 4),
    [catalog, compareIds]
  );

  return (
    <div className="relative flex flex-col h-full bg-[#F2F4F6]">
      {/* Header */}
      <header className="px-5 pt-4 pb-3 bg-white border-b border-[#F2F4F6] flex items-center justify-between shrink-0">
        <div>
          <h1 className="text-[20px] font-bold tracking-[-0.02em] text-[#191F28]">
            멀티 판매처 비교함
          </h1>
          <p className="text-[12px] font-medium text-[#8B95A1]">
            {space.name || '내 공간'} 기준 · 상품가+배송비 최저가 자동 비교
          </p>
        </div>

        <button
          type="button"
          onClick={() => setIsUrlModalOpen(true)}
          className="h-9 px-3 rounded-full bg-[#E8F3FF] hover:bg-[#D7E9FF] text-[#3182F6] text-[12px] font-bold inline-flex items-center gap-1 cursor-pointer transition-colors"
        >
          <Link2 className="w-3.5 h-3.5" />
          URL 담기
        </button>
      </header>

      {/* Main Content */}
      <main className="flex-1 overflow-y-auto px-5 pt-4 pb-8 space-y-4 no-scrollbar">
        {/* Category Filter Pills */}
        <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
          {(['all', 'bookshelf', 'sofa', 'table', 'lighting', 'rug'] as const).map(
            (cat) => {
              const count =
                cat === 'all'
                  ? compareProducts.length
                  : compareProducts.filter((p) => p.category === cat).length;
              const active = selectedCategory === cat;
              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setSelectedCategory(cat)}
                  className={`shrink-0 px-3.5 py-2 rounded-full text-[12px] font-bold transition-all cursor-pointer tabular-nums ${
                    active
                      ? 'bg-[#191F28] text-white'
                      : 'bg-white text-[#4E5968] hover:bg-[#E5E8EB]'
                  }`}
                >
                  {CATEGORY_LABELS[cat]} {count}
                </button>
              );
            }
          )}
        </div>

        {/* Comparison Grid */}
        {filtered.length === 0 ? (
          <TossCard padding="lg" className="text-center space-y-2">
            <div className="w-12 h-12 mx-auto rounded-[16px] bg-[#F2F4F6] text-[#8B95A1] flex items-center justify-center">
              <ArrowLeftRight className="w-5 h-5" />
            </div>
            <p className="text-[15px] font-bold text-[#191F28]">
              이 카테고리에 담긴 후보가 없어요
            </p>
            <p className="text-[13px] text-[#8B95A1]">
              아래 추천 상품이나 외부 쇼핑몰 링크로 후보를 추가해 보세요.
            </p>
          </TossCard>
        ) : (
          <div className="space-y-3">
            {filtered.map((product) => {
              const total = product.price + product.shippingFee;
              const isCheapest = cheapestByCategory[product.category]?.id === product.id;
              const isPlaced = placedProductIds.has(product.id);
              const fulfillment = FULFILLMENT_LABELS[product.fulfillmentType];

              return (
                <TossCard
                  key={product.id}
                  padding="md"
                  className={`space-y-3 border ${
                    isPlaced ? 'border-[#3182F6]' : 'border-transparent'
                  }`}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                      <ProductThumb
                        imageUrl={product.imageUrl}
                        alt={product.name}
                        size="lg"
                      />
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <span
                            className="text-[10px] font-bold px-1.5 py-0.5 rounded-md"
                            style={{
                              backgroundColor: product.merchantBadgeBg,
                              color: product.merchantBadgeText,
                            }}
                          >
                            {product.merchant}
                          </span>
                          <span
                            className="text-[10px] font-bold px-1.5 py-0.5 rounded-md"
                            style={{
                              backgroundColor: fulfillment.bg,
                              color: fulfillment.text,
                            }}
                          >
                            {fulfillment.label}
                          </span>
                          {isCheapest && (
                            <span className="text-[10px] font-bold text-[#3182F6] bg-[#E8F3FF] px-2 py-0.5 rounded-full">
                              가장 저렴해요
                            </span>
                          )}
                        </div>
                        <h3 className="mt-1 text-[15px] font-bold text-[#191F28] truncate">
                          {product.name}
                        </h3>
                        <div className="mt-0.5 flex items-baseline gap-1.5 tabular-nums">
                          <span className="text-[16px] font-bold text-[#191F28]">
                            {formatKrw(total)}
                          </span>
                          <span className="text-[11px] font-medium text-[#8B95A1]">
                            (배송비{' '}
                            {product.shippingFee === 0
                              ? '무료'
                              : formatKrw(product.shippingFee)}
                            )
                          </span>
                        </div>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => onToggleCompare(product.id)}
                      aria-label="비교함에서 삭제"
                      className="w-8 h-8 rounded-full bg-[#F2F4F6] hover:bg-[#FFEBEE] hover:text-[#F04452] text-[#8B95A1] flex items-center justify-center shrink-0 cursor-pointer transition-colors"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  {/* Specs Matrix Strip */}
                  <div className="grid grid-cols-3 gap-2 p-2.5 rounded-[14px] bg-[#F9FAFB] text-center tabular-nums">
                    <div>
                      <div className="text-[10px] font-semibold text-[#8B95A1]">
                        실측 규격
                      </div>
                      <div className="text-[12px] font-bold text-[#191F28] mt-0.5">
                        {product.widthCm}×{product.heightCm}cm
                      </div>
                    </div>
                    <div>
                      <div className="text-[10px] font-semibold text-[#8B95A1]">
                        공간 적합도
                      </div>
                      <div className="text-[12px] font-bold text-[#03B26C] mt-0.5">
                        {product.fitLabel}
                      </div>
                    </div>
                    <div>
                      <div className="text-[10px] font-semibold text-[#8B95A1]">
                        평점 · 배송
                      </div>
                      <div className="text-[12px] font-bold text-[#191F28] mt-0.5 inline-flex items-center justify-center gap-0.5">
                        <Star className="w-3 h-3 text-[#FF9800] fill-[#FF9800]" />
                        {product.rating} · {product.deliveryDays}일
                      </div>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => onSwapAndGoEditor(product)}
                    className={`w-full h-[42px] rounded-[13px] text-[13px] font-bold inline-flex items-center justify-center gap-1.5 transition-all active:scale-[0.985] cursor-pointer ${
                      isPlaced
                        ? 'bg-[#E6F8F0] text-[#03B26C]'
                        : 'bg-[#3182F6] hover:bg-[#1B64DA] text-white'
                    }`}
                  >
                    {isPlaced ? (
                      <>
                        <Check className="w-4 h-4" />
                        스튜디오에 배치 중 · 보러 가기
                      </>
                    ) : (
                      <>
                        <Sparkles className="w-4 h-4" />
                        스튜디오 공간에 바로 놓기
                      </>
                    )}
                  </button>
                </TossCard>
              );
            })}
          </div>
        )}

        {/* Quick Add More Real Products to Compare */}
        {suggestedExtras.length > 0 && (
          <div className="pt-2 space-y-2.5">
            <h2 className="text-[15px] font-bold text-[#191F28] px-1">
              함께 비교해 볼 만한 실제 상품
            </h2>
            <div className="grid grid-cols-2 gap-2.5">
              {suggestedExtras.map((p) => (
                <TossCard key={p.id} padding="sm" className="space-y-2">
                  <div className="flex items-center gap-2">
                    <ProductThumb imageUrl={p.imageUrl} alt={p.shortName} size="sm" />
                    <div className="min-w-0">
                      <span
                        className="text-[10px] font-bold px-1.5 py-0.5 rounded"
                        style={{
                          backgroundColor: p.merchantBadgeBg,
                          color: p.merchantBadgeText,
                        }}
                      >
                        {p.merchant}
                      </span>
                      <p className="mt-0.5 text-[12px] font-bold text-[#191F28] truncate">
                        {p.shortName}
                      </p>
                      <p className="text-[12px] font-bold text-[#3182F6] tabular-nums">
                        {formatKrw(p.price)}
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => onToggleCompare(p.id)}
                    className="w-full h-8 rounded-[10px] bg-[#F2F4F6] hover:bg-[#E8F3FF] hover:text-[#3182F6] text-[#4E5968] text-[12px] font-bold inline-flex items-center justify-center gap-1 cursor-pointer transition-colors"
                  >
                    <Bookmark className="w-3 h-3" />
                    비교함 담기
                  </button>
                </TossCard>
              ))}
            </div>
          </div>
        )}
      </main>

      <UrlImportModal
        isOpen={isUrlModalOpen}
        onClose={() => setIsUrlModalOpen(false)}
        onImportProduct={onImportUrlProduct}
      />
    </div>
  );
}
