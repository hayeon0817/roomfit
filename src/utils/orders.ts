import type {
  OrderFulfillmentStatus,
  OrderRecord,
  OrderSubItem,
  PaymentMethod,
  PlacedItem,
  ShippingAddress,
  SpaceConfig,
} from '../types/interior';

export const STATUS_STEPS: {
  key: OrderFulfillmentStatus;
  label: string;
  progress: number;
}[] = [
  { key: 'ORDER_RECEIVED', label: '결제완료', progress: 20 },
  { key: 'PREPARING', label: '출고준비', progress: 45 },
  { key: 'SHIPPED', label: '집하완료', progress: 65 },
  { key: 'IN_TRANSIT', label: '배송중', progress: 82 },
  { key: 'DELIVERED', label: '배송완료', progress: 100 },
];

const COURIERS: Record<string, string> = {
  쿠팡: '쿠팡 로켓배송',
  오늘의집: 'CJ대한통운',
  이케아: '이케아 홈딜리버리',
  무신사홈: '한진택배',
  '29CM': '로젠택배',
};

const WEEKDAYS = ['일', '월', '화', '수', '목', '금', '토'];

export function formatArrivalDate(daysFromNow: number): string {
  const base = new Date(2026, 11, 8); // 2026-12-08
  base.setDate(base.getDate() + Math.max(1, daysFromNow));
  const m = base.getMonth() + 1;
  const d = base.getDate();
  const w = WEEKDAYS[base.getDay()];
  return `${m}월 ${d}일(${w})`;
}

export function getStatusIndex(status: OrderFulfillmentStatus): number {
  return STATUS_STEPS.findIndex((s) => s.key === status);
}

export function createOrderFromCheckout(params: {
  space: SpaceConfig;
  payableItems: PlacedItem[];
  externalItems: PlacedItem[];
  discountMap: Record<string, number>;
  paymentMethod: PaymentMethod;
  shippingAddress: ShippingAddress;
}): OrderRecord {
  const {
    space,
    payableItems,
    externalItems,
    discountMap,
    paymentMethod,
    shippingAddress,
  } = params;

  const orderSeq = String(Math.floor(1000 + Math.random() * 9000));
  const orderNumber = `RF-20261208-${orderSeq}`;

  // Build sub-orders with realistic staggered initial statuses so timeline looks alive
  const items: OrderSubItem[] = payableItems.map((placed, idx) => {
    const discount = discountMap[placed.instanceId] ?? 0;
    const unitPrice = Math.max(0, placed.product.price - discount);
    const courierName = COURIERS[placed.product.merchant] ?? 'CJ대한통운';
    const trackingNumber = `${6400 + idx * 137}-${1820 + idx * 91}-${4410 + idx * 63}`;
    const initialStatus: OrderFulfillmentStatus =
      placed.product.deliveryDays <= 1
        ? 'IN_TRANSIT'
        : placed.product.deliveryDays <= 2
          ? 'SHIPPED'
          : 'PREPARING';

    const events = [
      {
        time: '12.08 11:20',
        location: '룸핏 통합결제',
        description: '토스페이먼츠 결제 승인 및 판매처 주문 전송 완료',
      },
      {
        time: '12.08 12:05',
        location: `${placed.product.merchant} 물류센터`,
        description: '판매처 주문 확인 및 상품 포장 시작',
      },
    ];

    if (initialStatus === 'SHIPPED' || initialStatus === 'IN_TRANSIT') {
      events.push({
        time: '12.08 15:40',
        location: `${courierName} 집하점`,
        description: '택배사 상품 인수 및 송장 등록 완료',
      });
    }
    if (initialStatus === 'IN_TRANSIT') {
      events.push({
        time: '12.08 19:15',
        location: '수도권 허브 터미널',
        description: '배송 지역 터미널로 이동 중이에요',
      });
    }

    return {
      id: `sub-${placed.instanceId}`,
      product: placed.product,
      unitPrice,
      shippingFee: placed.product.shippingFee,
      status: initialStatus,
      courierName,
      trackingNumber,
      estimatedArrivalLabel: formatArrivalDate(placed.product.deliveryDays),
      estimatedDays: placed.product.deliveryDays,
      events,
    };
  });

  const totalAmount = items.reduce(
    (sum, item) => sum + item.unitPrice + item.shippingFee,
    0
  );
  const discountSaved = Object.values(discountMap).reduce((a, b) => a + b, 0);

  return {
    id: `order-${Date.now()}`,
    orderNumber,
    spaceName: space.name || '2층 다락방',
    spaceImageUrl: space.imageUrl || '/sample-attic.jpg',
    budget: space.budget,
    totalAmount,
    discountSaved,
    paymentMethod,
    paidAtLabel: '2026.12.08 11:20',
    shippingAddress,
    items,
    externalItems,
  };
}

export function advanceOrderStatuses(order: OrderRecord): OrderRecord {
  const nextItems = order.items.map((item) => {
    const idx = getStatusIndex(item.status);
    if (idx >= STATUS_STEPS.length - 1) return item;
    const nextStatus = STATUS_STEPS[idx + 1].key;

    const extraEvent =
      nextStatus === 'SHIPPED'
        ? {
            time: '12.09 09:10',
            location: `${item.courierName} 물류센터`,
            description: '상품이 출고되어 택배사에 전달됐어요',
          }
        : nextStatus === 'IN_TRANSIT'
          ? {
              time: '12.09 14:30',
              location: '강남 배송 캠프',
              description: '배송 기사님이 고객님 댁으로 출발했어요',
            }
          : {
              time: '12.10 10:45',
              location: order.shippingAddress.addressDetail || '문 앞',
              description: '배송이 완료됐어요! 공간에 배치해 보세요',
            };

    return {
      ...item,
      status: nextStatus,
      events: [...item.events, extraEvent],
    };
  });

  return {
    ...order,
    items: nextItems,
  };
}

export const PAYMENT_METHOD_LABELS: Record<PaymentMethod, string> = {
  tosspay: '토스페이',
  card: '신용·체크카드',
  transfer: '계좌이체',
  easy_pay: '간편결제',
};
