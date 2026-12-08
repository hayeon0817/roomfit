export type RoomType = 'attic' | 'studio' | 'living' | 'bedroom' | 'office' | 'veranda';

export type AllocationMode = 'balanced' | 'anchor_focus' | 'saver';

export type CalibrationMode = 'auto' | 'width' | 'door';

export type ScreenName =
  | 'home'
  | 'editor'
  | 'compare'
  | 'mypage'
  | 'checkout'
  | 'orders';

export interface UserProfile {
  id: string;
  name: string;
  email: string;
  provider: 'toss' | 'kakao' | 'email' | 'guest';
  avatarInitial: string;
  points: number;
}

export type BottomSheetSnap = 'peek' | 'half' | 'full';

export type EditorTab = 'ai' | 'catalog' | 'compare';

export type ProductCategory = 'bookshelf' | 'sofa' | 'table' | 'lighting' | 'rug';

export type FulfillmentType = 'DIRECT_PARTNER' | 'CONCIERGE_ORDER' | 'EXTERNAL_LINK';

export interface SpaceAnalysis {
  features: string[];
  palette: string[];
  hasSlopedCeiling: boolean;
  lightingDirection: string;
  floorMaterial: string;
}

export interface SpaceConfig {
  name: string;
  roomType: RoomType;
  imageUrl: string | null;
  imageName: string;
  isSample: boolean;
  budget: number;
  allocationMode: AllocationMode;
  estimatedWidthCm: number;
  estimatedCeilingCm: number;
  calibrationMode: CalibrationMode;
  isScaleCalibrated: boolean;
  analysis: SpaceAnalysis;
}

export interface Product {
  id: string;
  merchant: string;
  merchantBadgeBg: string;
  merchantBadgeText: string;
  fulfillmentType: FulfillmentType;
  name: string;
  shortName: string;
  category: ProductCategory;
  styleTags: string[];
  price: number;
  shippingFee: number;
  widthCm: number;
  depthCm: number;
  heightCm: number;
  rating: number;
  reviewCount: number;
  deliveryDays: number;
  accentColor: string;
  imageUrl: string;
  fitStatus: 'optimal' | 'spacious' | 'tight';
  fitLabel: string;
  defaultPos: { x: number; y: number }; // normalized 0..1
  defaultFlipX?: boolean;
  defaultZIndex: number;
  productUrl?: string;
  isCustom?: boolean;
}

export interface PlacedItem {
  instanceId: string;
  product: Product;
  x: number; // normalized 0.0 ~ 1.0
  y: number; // normalized 0.0 ~ 1.0 (base/anchor point)
  scale: number; // user scale multiplier (default 1.0)
  rotation: number; // degrees
  flipX: boolean;
  zIndex: number;
}

export interface DesignVersion {
  id: string;
  name: string;
  items: PlacedItem[];
}

export type PaymentMethod = 'tosspay' | 'card' | 'transfer' | 'easy_pay';

export type OrderFulfillmentStatus =
  | 'ORDER_RECEIVED'
  | 'PREPARING'
  | 'SHIPPED'
  | 'IN_TRANSIT'
  | 'DELIVERED';

export interface ShippingAddress {
  recipient: string;
  phone: string;
  addressMain: string;
  addressDetail: string;
  memo: string;
}

export interface TrackingEvent {
  time: string;
  location: string;
  description: string;
}

export interface OrderSubItem {
  id: string;
  product: Product;
  unitPrice: number;
  shippingFee: number;
  status: OrderFulfillmentStatus;
  courierName: string;
  trackingNumber: string;
  estimatedArrivalLabel: string;
  estimatedDays: number;
  events: TrackingEvent[];
}

export interface OrderRecord {
  id: string;
  orderNumber: string;
  spaceName: string;
  spaceImageUrl: string;
  budget: number;
  totalAmount: number;
  discountSaved: number;
  paymentMethod: PaymentMethod;
  paidAtLabel: string;
  shippingAddress: ShippingAddress;
  items: OrderSubItem[];
  externalItems: PlacedItem[];
}
