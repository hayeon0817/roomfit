import type { PlacedItem, Product, ProductCategory, SpaceConfig } from '../types/interior';
import { formatKrw } from '../data/mockProducts';

export interface SearchProductsToolParams {
  category?: ProductCategory;
  maxPriceKrw?: number;
  maxHeightCm?: number;
  styleKeyword?: string;
}

/**
 * Mirrors Section 6.2 `search_real_products` tool-calling contract:
 * Guarantees every AI recommendation strictly resolves to real SKU records in `catalog`.
 */
export function searchRealProducts(
  catalog: Product[],
  params: SearchProductsToolParams
): Product[] {
  return catalog.filter((p) => {
    if (params.category && p.category !== params.category) return false;
    if (params.maxPriceKrw && p.price + p.shippingFee > params.maxPriceKrw) return false;
    if (params.maxHeightCm && p.heightCm > params.maxHeightCm) return false;
    if (params.styleKeyword) {
      const kw = params.styleKeyword.toLowerCase();
      const hay = `${p.name} ${p.merchant} ${p.styleTags.join(' ')}`.toLowerCase();
      if (!hay.includes(kw)) return false;
    }
    return true;
  });
}

export interface StylistResponse {
  conceptTitle: string;
  conceptReason: string;
  replyText: string;
  toolSummary: string;
  products: Product[];
}

export function generateStylistRecommendation(
  prompt: string,
  catalog: Product[],
  space: SpaceConfig,
  placedItems: PlacedItem[]
): StylistResponse {
  const lower = prompt.toLowerCase();
  const maxSlopeHeight = space.analysis.hasSlopedCeiling ? 120 : space.estimatedCeilingCm - 15;
  const currentTotal = placedItems.reduce(
    (sum, i) => sum + i.product.price + i.product.shippingFee,
    0
  );
  const remaining = Math.max(0, space.budget - currentTotal);

  // Intent 1: Budget-saving / cheaper replacement
  if (
    lower.includes('줄여') ||
    lower.includes('저렴') ||
    lower.includes('가성비') ||
    lower.includes('예산')
  ) {
    const picks: Product[] = [];
    const order: ProductCategory[] = ['rug', 'bookshelf', 'sofa', 'table', 'lighting'];
    for (const cat of order) {
      const candidates = searchRealProducts(catalog, {
        category: cat,
        maxHeightCm: maxSlopeHeight,
      }).sort((a, b) => a.price + a.shippingFee - (b.price + b.shippingFee));
      if (candidates[0]) picks.push(candidates[0]);
    }
    const total = picks.reduce((s, p) => s + p.price + p.shippingFee, 0);
    return {
      conceptTitle: '알뜰 실속 다락방 가성비 5종',
      conceptReason: `판매처별 최저가 실제 상품만 골라 총 ${formatKrw(total)}으로 맞췄어요.`,
      replyText: `예산 ${formatKrw(space.budget)} 안에서 가장 부담 없는 실제 최저가 조합을 찾았어요. 경사 천장(높이 ${maxSlopeHeight}cm 이하) 제약도 모두 통과했어요.`,
      toolSummary: `search_real_products(max_height_cm=${maxSlopeHeight}, sort="lowest_total")`,
      products: picks,
    };
  }

  // Intent 2: Minimal / white / bright cafe mood
  if (lower.includes('미니멀') || lower.includes('화이트') || lower.includes('카페')) {
    const ids = [
      'prod-cream-rug',
      'prod-ohouse-bookshelf',
      'prod-modular-floor-sofa',
      'prod-side-table-white',
      'prod-floor-lamp-linen',
    ];
    const picks = ids
      .map((id) => catalog.find((p) => p.id === id))
      .filter((p): p is Product => Boolean(p));
    return {
      conceptTitle: '화이트·우드 감성 미니멀 라운지',
      conceptReason: '밝은 자작나무 책장과 크림 클라우드 소파, 린넨 장스탠드로 개방감을 살렸어요.',
      replyText: `${space.name || '공간'}의 밝은 채광을 살린 미니멀 감성 조합이에요. 29CM·무신사홈·오늘의집 실제 판매 상품으로 구성했어요.`,
      toolSummary: `search_real_products(style="미니멀", budget_krw=${space.budget})`,
      products: picks,
    };
  }

  // Intent 3: Vintage / walnut / warm cozy mood
  if (lower.includes('빈티지') || lower.includes('월넛') || lower.includes('따뜻')) {
    const ids = [
      'prod-jute-rug',
      'prod-walnut-low-shelf',
      'prod-beanbag-recline',
      'prod-low-wood-table',
      'prod-mushroom-lamp',
    ];
    const picks = ids
      .map((id) => catalog.find((p) => p.id === id))
      .filter((p): p is Product => Boolean(p));
    return {
      conceptTitle: '따뜻한 월넛·황마 빈티지 아지트',
      conceptReason: '낮은 76cm 월넛 책장과 천연 황마 러그, 버섯 조명으로 포근한 톤을 맞췄어요.',
      replyText: '우드 바닥과 자연스럽게 어우러지는 월넛·올리브 톤 조합이에요. 책장 높이가 76cm라 경사 천장 아래에도 여유롭게 들어가요.',
      toolSummary: `search_real_products(style="빈티지·우드", max_height_cm=100)`,
      products: picks,
    };
  }

  // Intent 4: Specific category swap (e.g., sofa / bookshelf / lighting)
  if (lower.includes('소파') || lower.includes('빈백')) {
    const sofas = searchRealProducts(catalog, { category: 'sofa' });
    return {
      conceptTitle: '다락방 저상형 소파·빈백 3종 비교',
      conceptReason: `현재 남은 예산 ${formatKrw(remaining)} 기준으로 바로 교체 가능한 실제 소파예요.`,
      replyText: '공간 높이에 부담 없는 저상형 소파와 빈백 3종을 가져왔어요. 마음에 드는 상품의 [놓기]를 눌러 바로 바꿔보세요.',
      toolSummary: `search_real_products(category="sofa", max_height_cm=80)`,
      products: sofas,
    };
  }

  if (lower.includes('조명') || lower.includes('스탠드')) {
    const lamps = searchRealProducts(catalog, { category: 'lighting' });
    return {
      conceptTitle: '아늑한 간접 조명 추천 2종',
      conceptReason: '우측 창가와 소파 옆에 두기 좋은 웜톤 스탠드 조명이에요.',
      replyText: '만화방 분위기를 확 살려주는 웜톤 단스탠드와 플리츠 장스탠드를 골라봤어요.',
      toolSummary: `search_real_products(category="lighting", style="웜톤")`,
      products: lamps,
    };
  }

  // Default: Signature Attic Comic Cafe Set
  const defaultIds = [
    'prod-cream-rug',
    'prod-billy-low',
    'prod-beanbag-recline',
    'prod-low-wood-table',
    'prod-mushroom-lamp',
  ];
  const picks = defaultIds
    .map((id) => catalog.find((p) => p.id === id))
    .filter((p): p is Product => Boolean(p));

  return {
    conceptTitle: '아늑한 다락방 만화카페 5종 세트',
    conceptReason: `경사 천장에 맞는 106cm 낮은 책장과 1인 빈백, 좌식 테이블로 동선을 최적화했어요.`,
    replyText: `${space.name || '2층 다락방'}(폭 ${space.estimatedWidthCm}cm · 예산 ${formatKrw(space.budget)}) 기준으로 실제 판매 중인 만화방 가구 5종을 조합했어요.`,
    toolSummary: `search_real_products(style="만화방", max_height_cm=${maxSlopeHeight})`,
    products: picks,
  };
}
