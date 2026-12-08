import { useState, type FormEvent } from 'react';
import { Check, ExternalLink, Link2, Sparkles, X } from 'lucide-react';
import type { Product } from '../../types/interior';
import { formatKrw } from '../../data/mockProducts';
import { ProductThumb } from '../ui/ProductThumb';
import { TossButton } from '../ui/TossButton';

interface UrlImportModalProps {
  isOpen: boolean;
  onClose: () => void;
  onImportProduct: (product: Product, placeImmediately: boolean) => void;
}

const SAMPLE_URLS: {
  label: string;
  url: string;
  parsed: Omit<Product, 'id'>;
}[] = [
  {
    label: '이케아 책장 링크',
    url: 'https://www.ikea.com/kr/ko/p/kallax-shelf-unit-oak-80360145/',
    parsed: {
      merchant: '이케아',
      merchantBadgeBg: '#E8F3FF',
      merchantBadgeText: '#1B64DA',
      fulfillmentType: 'EXTERNAL_LINK',
      name: '칼락스 2×2 낮은 선반유닛 오크',
      shortName: '칼락스 2×2 선반',
      category: 'bookshelf',
      styleTags: ['만화방', '우드', 'URL등록'],
      price: 59900,
      shippingFee: 10000,
      widthCm: 77,
      depthCm: 39,
      heightCm: 77,
      rating: 4.8,
      reviewCount: 2140,
      deliveryDays: 3,
      accentColor: '#B68A57',
      imageUrl: '/furniture/bookshelf-walnut.png',
      fitStatus: 'spacious',
      fitLabel: '경사 천장 여유',
      defaultPos: { x: 0.26, y: 0.59 },
      defaultFlipX: false,
      defaultZIndex: 2,
      productUrl: 'https://www.ikea.com/kr/ko/p/kallax-shelf-unit-oak-80360145/',
    },
  },
  {
    label: '29CM 장스탠드 링크',
    url: 'https://product.29cm.co.kr/catalog/2491820',
    parsed: {
      merchant: '29CM',
      merchantBadgeBg: '#191F28',
      merchantBadgeText: '#FFFFFF',
      fulfillmentType: 'EXTERNAL_LINK',
      name: '아르떼 웜글로우 린넨 플로어 램프',
      shortName: '아르떼 플로어 램프',
      category: 'lighting',
      styleTags: ['미니멀', '웜톤', 'URL등록'],
      price: 109000,
      shippingFee: 0,
      widthCm: 36,
      depthCm: 36,
      heightCm: 138,
      rating: 4.9,
      reviewCount: 382,
      deliveryDays: 2,
      accentColor: '#DEC08A',
      imageUrl: '/furniture/lamp-floor.png',
      fitStatus: 'optimal',
      fitLabel: '창가 코너 적합',
      defaultPos: { x: 0.84, y: 0.56 },
      defaultFlipX: false,
      defaultZIndex: 5,
      productUrl: 'https://product.29cm.co.kr/catalog/2491820',
    },
  },
  {
    label: '오늘의집 빈백 링크',
    url: 'https://ohou.se/productions/1928374/selling',
    parsed: {
      merchant: '오늘의집',
      merchantBadgeBg: '#E6F7FF',
      merchantBadgeText: '#0082B3',
      fulfillmentType: 'DIRECT_PARTNER',
      name: '코지 부클레 라운지 빈백 체어',
      shortName: '코지 라운지 빈백',
      category: 'sofa',
      styleTags: ['코지', '빈백', 'URL등록'],
      price: 129000,
      shippingFee: 0,
      widthCm: 82,
      depthCm: 86,
      heightCm: 70,
      rating: 4.8,
      reviewCount: 745,
      deliveryDays: 2,
      accentColor: '#D7C7B2',
      imageUrl: '/furniture/beanbag-beige.png',
      fitStatus: 'optimal',
      fitLabel: '저상형 최적',
      defaultPos: { x: 0.70, y: 0.67 },
      defaultFlipX: false,
      defaultZIndex: 3,
      productUrl: 'https://ohou.se/productions/1928374/selling',
    },
  },
];

function parseArbitraryUrl(rawUrl: string): Omit<Product, 'id'> {
  const matched = SAMPLE_URLS.find((s) => rawUrl.includes(new URL(s.url).hostname));
  if (matched) {
    return { ...matched.parsed, productUrl: rawUrl };
  }

  let host = '외부 쇼핑몰';
  try {
    host = new URL(rawUrl).hostname.replace(/^www\./, '');
  } catch {
    // keep fallback
  }

  return {
    merchant: host.slice(0, 12),
    merchantBadgeBg: '#FFF4E5',
    merchantBadgeText: '#E67E00',
    fulfillmentType: 'EXTERNAL_LINK',
    name: `${host} 미드센추리 사이드 테이블`,
    shortName: '외부몰 사이드테이블',
    category: 'table',
    styleTags: ['URL등록', '모던'],
    price: 74000,
    shippingFee: 3000,
    widthCm: 55,
    depthCm: 55,
    heightCm: 44,
    rating: 4.7,
    reviewCount: 128,
    deliveryDays: 3,
    accentColor: '#3182F6',
    imageUrl: '/furniture/table-side.svg',
    fitStatus: 'optimal',
    fitLabel: '자동 치수 추출',
    defaultPos: { x: 0.48, y: 0.73 },
    defaultFlipX: false,
    defaultZIndex: 4,
    productUrl: rawUrl,
  };
}

export function UrlImportModal({
  isOpen,
  onClose,
  onImportProduct,
}: UrlImportModalProps) {
  const [urlInput, setUrlInput] = useState('');
  const [isParsing, setIsParsing] = useState(false);
  const [preview, setPreview] = useState<Omit<Product, 'id'> | null>(null);

  if (!isOpen) return null;

  const runParse = (targetUrl: string) => {
    const clean = targetUrl.trim();
    if (!clean) return;
    setUrlInput(clean);
    setIsParsing(true);
    setPreview(null);

    window.setTimeout(() => {
      setPreview(parseArbitraryUrl(clean));
      setIsParsing(false);
    }, 520);
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    runParse(urlInput);
  };

  const handleConfirm = (placeNow: boolean) => {
    if (!preview) return;
    const newProduct: Product = {
      ...preview,
      id: `url-${Date.now()}`,
      isCustom: true,
    };
    onImportProduct(newProduct, placeNow);
    setUrlInput('');
    setPreview(null);
    onClose();
  };

  return (
    <div
      onClick={onClose}
      className="absolute inset-0 z-50 bg-black/45 backdrop-blur-[2px] flex items-end justify-center"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full bg-white rounded-t-[24px] p-5 pb-7 shadow-2xl space-y-4"
      >
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-[10px] bg-[#E8F3FF] text-[#3182F6] flex items-center justify-center">
              <Link2 className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-[17px] font-bold text-[#191F28]">
                외부 쇼핑몰 링크로 담기
              </h3>
              <p className="text-[12px] font-medium text-[#8B95A1]">
                오늘의집 · 이케아 · 쿠팡 · 29CM 상품 URL 지원
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-full bg-[#F2F4F6] flex items-center justify-center text-[#4E5968] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* URL Input Form */}
        <form onSubmit={handleSubmit} className="flex items-center gap-2">
          <input
            type="url"
            value={urlInput}
            onChange={(e) => setUrlInput(e.target.value)}
            placeholder="https://ohou.se/productions/..."
            className="flex-1 h-[46px] px-3.5 rounded-[14px] bg-[#F2F4F6] text-[13px] font-medium text-[#191F28] placeholder:text-[#8B95A1] outline-none focus:ring-2 focus:ring-[#3182F6]/30 focus:bg-white transition-all"
          />
          <button
            type="submit"
            disabled={!urlInput.trim() || isParsing}
            className="h-[46px] px-4 rounded-[14px] bg-[#191F28] hover:bg-[#333D4B] disabled:opacity-40 text-white text-[13px] font-bold shrink-0 cursor-pointer transition-colors"
          >
            불러오기
          </button>
        </form>

        {/* Quick Example Links */}
        <div className="space-y-1.5">
          <span className="text-[11px] font-semibold text-[#8B95A1]">
            샘플 쇼핑몰 링크로 바로 테스트해 보세요
          </span>
          <div className="flex flex-wrap gap-1.5">
            {SAMPLE_URLS.map((sample) => (
              <button
                key={sample.label}
                type="button"
                onClick={() => runParse(sample.url)}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-[#F2F4F6] hover:bg-[#E8F3FF] hover:text-[#3182F6] text-[12px] font-semibold text-[#4E5968] transition-colors cursor-pointer"
              >
                <ExternalLink className="w-3 h-3" />
                {sample.label}
              </button>
            ))}
          </div>
        </div>

        {/* Parsing Shimmer */}
        {isParsing && (
          <div className="p-4 rounded-[18px] bg-[#F9FAFB] space-y-2.5">
            <div className="flex items-center gap-2 text-[13px] font-bold text-[#3182F6]">
              <Sparkles className="w-4 h-4 animate-pulse" />
              <span>가격·치수 정보를 추출하고 자동 누끼를 만들고 있어요...</span>
            </div>
            <div className="h-3 w-3/4 rounded-full skeleton-shimmer" />
            <div className="h-3 w-1/2 rounded-full skeleton-shimmer" />
          </div>
        )}

        {/* Parsed Preview Card */}
        {preview && !isParsing && (
          <div className="p-4 rounded-[18px] bg-[#F9FAFB] border border-[#E5E8EB] space-y-3">
            <div className="flex items-center justify-between">
              <span className="inline-flex items-center gap-1 text-[11px] font-bold text-[#03B26C]">
                <Check className="w-3.5 h-3.5" />
                상품 정보·누끼 추출 완료
              </span>
              <span
                className="text-[10px] font-bold px-2 py-0.5 rounded-md"
                style={{
                  backgroundColor: preview.merchantBadgeBg,
                  color: preview.merchantBadgeText,
                }}
              >
                {preview.merchant}
              </span>
            </div>

            <div className="flex items-center gap-3">
              <ProductThumb imageUrl={preview.imageUrl} alt={preview.name} size="md" />
              <div className="min-w-0">
                <p className="text-[14px] font-bold text-[#191F28] truncate">
                  {preview.name}
                </p>
                <p className="mt-0.5 text-[13px] font-bold text-[#3182F6] tabular-nums">
                  {formatKrw(preview.price)}
                  <span className="text-[11px] text-[#8B95A1] font-medium ml-1.5">
                    {preview.shippingFee === 0
                      ? '무료배송'
                      : `배송 ${formatKrw(preview.shippingFee)}`}
                  </span>
                </p>
                <p className="mt-0.5 text-[11px] font-medium text-[#4E5968] tabular-nums">
                  규격 {preview.widthCm}×{preview.depthCm}×{preview.heightCm}cm ·{' '}
                  {preview.fitLabel}
                </p>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2 pt-1">
              <TossButton
                variant="soft"
                size="md"
                onClick={() => handleConfirm(false)}
              >
                비교함에만 담기
              </TossButton>
              <TossButton size="md" onClick={() => handleConfirm(true)}>
                방에 바로 놓기
              </TossButton>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
