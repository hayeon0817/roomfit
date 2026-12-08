import { useEffect, useState } from 'react';
import { MobileShell } from './components/ui/MobileShell';
import { BottomTabBar } from './components/ui/BottomTabBar';
import { SplashScreen } from './screens/SplashScreen';
import { LoginScreen } from './screens/LoginScreen';
import { HomeSetupScreen } from './screens/HomeSetupScreen';
import { StudioEditorScreen } from './screens/StudioEditorScreen';
import { CompareScreen } from './screens/CompareScreen';
import { MyPageScreen } from './screens/MyPageScreen';
import { CheckoutScreen } from './screens/CheckoutScreen';
import { OrderTrackingScreen } from './screens/OrderTrackingScreen';
import {
  MOCK_PRODUCTS,
  ROOM_ANALYSIS_PRESETS,
  ROOM_SAMPLE_PRESETS,
} from './data/mockProducts';
import { advanceOrderStatuses } from './utils/orders';
import type {
  DesignVersion,
  OrderRecord,
  PlacedItem,
  Product,
  ScreenName,
  SpaceConfig,
  UserProfile,
} from './types/interior';

const USER_STORAGE_KEY = 'roomfit_user_v1';

const INITIAL_SPACE: SpaceConfig = {
  name: ROOM_SAMPLE_PRESETS.attic.defaultName,
  roomType: 'attic',
  imageUrl: ROOM_SAMPLE_PRESETS.attic.imageUrl,
  imageName: '다락방 실사 샘플.jpg',
  isSample: true,
  budget: 1_500_000,
  allocationMode: 'balanced',
  estimatedWidthCm: ROOM_SAMPLE_PRESETS.attic.widthCm,
  estimatedCeilingCm: ROOM_SAMPLE_PRESETS.attic.ceilingCm,
  calibrationMode: 'auto',
  isScaleCalibrated: false,
  analysis: ROOM_ANALYSIS_PRESETS.attic,
};

const INITIAL_VERSIONS: DesignVersion[] = [
  { id: 'ver-a', name: '만화방 A안', items: [] },
  { id: 'ver-b', name: '미니멀 B안', items: [] },
];

const INITIAL_COMPARE_IDS = [
  'prod-billy-low',
  'prod-walnut-low-shelf',
  'prod-ohouse-bookshelf',
  'prod-beanbag-recline',
  'prod-beanbag-beige',
  'prod-modular-floor-sofa',
];

function createPlacedItem(product: Product, offsetIdx = 0): PlacedItem {
  const shift = (offsetIdx % 4) * 0.025;
  return {
    instanceId: `${product.id}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    product,
    x: Math.min(0.86, product.defaultPos.x + shift),
    y: Math.min(0.82, product.defaultPos.y - shift * 0.4),
    scale: 1,
    rotation: 0,
    flipX: product.defaultFlipX ?? false,
    zIndex: product.defaultZIndex,
  };
}

function loadSavedUser(): UserProfile | null {
  try {
    const raw = window.localStorage.getItem(USER_STORAGE_KEY);
    if (!raw) return null;
    return JSON.parse(raw) as UserProfile;
  } catch {
    return null;
  }
}

export default function App() {
  const [showSplash, setShowSplash] = useState(true);
  const [user, setUser] = useState<UserProfile | null>(() => loadSavedUser());
  const [screen, setScreen] = useState<ScreenName>('home');
  const [hasVisitedEditor, setHasVisitedEditor] = useState(false);

  const [space, setSpace] = useState<SpaceConfig>(INITIAL_SPACE);
  const [catalog, setCatalog] = useState<Product[]>(MOCK_PRODUCTS);
  const [compareIds, setCompareIds] = useState<string[]>(INITIAL_COMPARE_IDS);

  const [versions, setVersions] = useState<DesignVersion[]>(INITIAL_VERSIONS);
  const [activeVersionId, setActiveVersionId] = useState<string>('ver-a');
  const [past, setPast] = useState<PlacedItem[][]>([]);
  const [future, setFuture] = useState<PlacedItem[][]>([]);
  const [activeOrder, setActiveOrder] = useState<OrderRecord | null>(null);

  useEffect(() => {
    try {
      if (user) {
        window.localStorage.setItem(USER_STORAGE_KEY, JSON.stringify(user));
      } else {
        window.localStorage.removeItem(USER_STORAGE_KEY);
      }
    } catch {
      // ignore storage errors
    }
  }, [user]);

  const placedItems =
    versions.find((v) => v.id === activeVersionId)?.items ?? [];

  const commitPlacedItems = (
    updater: (prev: PlacedItem[]) => PlacedItem[]
  ) => {
    setVersions((prevVersions) => {
      const current =
        prevVersions.find((v) => v.id === activeVersionId)?.items ?? [];
      const next = updater(current);
      setPast((p) => [...p.slice(-19), current]);
      setFuture([]);
      return prevVersions.map((v) =>
        v.id === activeVersionId ? { ...v, items: next } : v
      );
    });
  };

  const handleUndo = () => {
    if (past.length === 0) return;
    const previous = past[past.length - 1];
    setPast((p) => p.slice(0, -1));
    setFuture((f) => [placedItems, ...f]);
    setVersions((prevVersions) =>
      prevVersions.map((v) =>
        v.id === activeVersionId ? { ...v, items: previous } : v
      )
    );
  };

  const handleRedo = () => {
    if (future.length === 0) return;
    const [next, ...rest] = future;
    setFuture(rest);
    setPast((p) => [...p, placedItems]);
    setVersions((prevVersions) =>
      prevVersions.map((v) =>
        v.id === activeVersionId ? { ...v, items: next } : v
      )
    );
  };

  const handleSelectVersion = (versionId: string) => {
    if (versionId === activeVersionId) return;
    setActiveVersionId(versionId);
    setPast([]);
    setFuture([]);
  };

  const handleNavigate = (target: ScreenName) => {
    if (target === 'editor') {
      if (!space.imageUrl) {
        const preset = ROOM_SAMPLE_PRESETS[space.roomType];
        setSpace((prev) => ({
          ...prev,
          imageUrl: preset.imageUrl,
          imageName: `${preset.label} 실사 샘플.jpg`,
          isSample: true,
        }));
      }
      setHasVisitedEditor(true);
    }
    setScreen(target);
  };

  const handleToggleCompare = (productId: string) => {
    setCompareIds((prev) =>
      prev.includes(productId)
        ? prev.filter((id) => id !== productId)
        : [productId, ...prev]
    );
  };

  const handleAddProduct = (product: Product) => {
    commitPlacedItems((prev) => [...prev, createPlacedItem(product, prev.length)]);
  };

  const handleAddCustomProduct = (product: Product, placeImmediately = true) => {
    setCatalog((prev) => [product, ...prev]);
    if (placeImmediately) {
      commitPlacedItems((prev) => [...prev, createPlacedItem(product, 0)]);
    }
  };

  const handleRemovePlaced = (instanceId: string) => {
    commitPlacedItems((prev) => prev.filter((item) => item.instanceId !== instanceId));
  };

  const handleUpdateTransform = (
    instanceId: string,
    patch: Partial<Pick<PlacedItem, 'x' | 'y' | 'scale' | 'rotation' | 'flipX'>>
  ) => {
    commitPlacedItems((prev) =>
      prev.map((item) =>
        item.instanceId === instanceId ? { ...item, ...patch } : item
      )
    );
  };

  const handleChangeZIndex = (instanceId: string, direction: 'front' | 'back') => {
    commitPlacedItems((prev) => {
      const zValues = prev.map((i) => i.zIndex);
      const maxZ = zValues.length ? Math.max(...zValues) : 1;
      const minZ = zValues.length ? Math.min(...zValues) : 1;
      return prev.map((item) =>
        item.instanceId === instanceId
          ? {
              ...item,
              zIndex: direction === 'front' ? maxZ + 1 : Math.max(0, minZ - 1),
            }
          : item
      );
    });
  };

  const handleApplyBundle = (products: Product[]) => {
    commitPlacedItems(() =>
      products.map((product, index) => ({
        instanceId: `${product.id}-bundle-${index}-${Date.now()}`,
        product,
        x: product.defaultPos.x,
        y: product.defaultPos.y,
        scale: 1,
        rotation: 0,
        flipX: product.defaultFlipX ?? false,
        zIndex: product.defaultZIndex,
      }))
    );
  };

  const handleSwapCategoryProduct = (product: Product) => {
    commitPlacedItems((prev) => {
      const existingIndex = prev.findIndex(
        (item) => item.product.category === product.category
      );
      if (existingIndex === -1) {
        return [...prev, createPlacedItem(product, 0)];
      }
      const existing = prev[existingIndex];
      const updated = [...prev];
      updated[existingIndex] = {
        ...existing,
        product,
        flipX: product.defaultFlipX ?? existing.flipX,
      };
      return updated;
    });
  };

  const handleCompleteOrder = (order: OrderRecord) => {
    setActiveOrder(order);
    setScreen('orders');
  };

  const handleSimulateNextStep = () => {
    setActiveOrder((prev) => (prev ? advanceOrderStatuses(prev) : null));
  };

  // 1. Splash Intro
  if (showSplash) {
    return (
      <MobileShell>
        <SplashScreen onFinish={() => setShowSplash(false)} />
      </MobileShell>
    );
  }

  // 2. Login / Quick Onboarding
  if (!user) {
    return (
      <MobileShell>
        <LoginScreen
          onLogin={(loggedInUser) => {
            setUser(loggedInUser);
            setScreen('home');
          }}
        />
      </MobileShell>
    );
  }

  // Show 4-tab Bottom Navigation Bar on top-level tabs (룸핏, 비교함, 마이페이지)
  const showBottomTabBar =
    screen === 'home' || screen === 'compare' || screen === 'mypage';

  return (
    <MobileShell>
      <div className="flex-1 min-h-0 relative overflow-hidden">
        {screen === 'home' && (
          <HomeSetupScreen
            space={space}
            user={user}
            activeOrder={activeOrder}
            onChangeSpace={setSpace}
            onStartEditor={() => handleNavigate('editor')}
            onOpenOrders={() => setScreen('orders')}
            onOpenMyPage={() => setScreen('mypage')}
            isReturning={hasVisitedEditor}
          />
        )}

        {screen === 'editor' && (
          <StudioEditorScreen
            space={space}
            catalog={catalog}
            compareIds={compareIds}
            placedItems={placedItems}
            versions={versions}
            activeVersionId={activeVersionId}
            canUndo={past.length > 0}
            canRedo={future.length > 0}
            onBackHome={() => setScreen('home')}
            onProceedCheckout={() => setScreen('checkout')}
            onToggleCompare={handleToggleCompare}
            onUpdateBudget={(budget) =>
              setSpace((prev) => ({ ...prev, budget }))
            }
            onAddProduct={handleAddProduct}
            onAddCustomProduct={handleAddCustomProduct}
            onRemovePlaced={handleRemovePlaced}
            onUpdateTransform={handleUpdateTransform}
            onChangeZIndex={handleChangeZIndex}
            onApplyBundle={handleApplyBundle}
            onSwapCategoryProduct={handleSwapCategoryProduct}
            onUndo={handleUndo}
            onRedo={handleRedo}
            onSelectVersion={handleSelectVersion}
          />
        )}

        {screen === 'compare' && (
          <CompareScreen
            space={space}
            catalog={catalog}
            compareIds={compareIds}
            placedItems={placedItems}
            onToggleCompare={handleToggleCompare}
            onSwapAndGoEditor={(product) => {
              handleSwapCategoryProduct(product);
              handleNavigate('editor');
            }}
            onImportUrlProduct={(product, placeNow) => {
              handleAddCustomProduct(product, placeNow);
              handleToggleCompare(product.id);
              if (placeNow) handleNavigate('editor');
            }}
          />
        )}

        {screen === 'mypage' && (
          <MyPageScreen
            user={user}
            space={space}
            placedItems={placedItems}
            activeOrder={activeOrder}
            onOpenEditor={() => handleNavigate('editor')}
            onOpenOrders={() => setScreen('orders')}
            onOpenCheckout={() => setScreen('checkout')}
            onRequestLogin={() => setUser(null)}
            onLogout={() => {
              setUser(null);
              setScreen('home');
            }}
            onReplaySplash={() => setShowSplash(true)}
          />
        )}

        {screen === 'checkout' && (
          <CheckoutScreen
            space={space}
            placedItems={placedItems}
            onBackEditor={() => setScreen('editor')}
            onCompleteOrder={handleCompleteOrder}
          />
        )}

        {screen === 'orders' && (
          <OrderTrackingScreen
            order={activeOrder}
            onGoHome={() => setScreen('home')}
            onGoEditor={() => setScreen('editor')}
            onSimulateNextStep={handleSimulateNextStep}
          />
        )}
      </div>

      {showBottomTabBar && (
        <BottomTabBar
          activeScreen={screen}
          placedCount={placedItems.length}
          compareCount={compareIds.length}
          hasActiveOrder={Boolean(activeOrder)}
          onNavigate={handleNavigate}
        />
      )}
    </MobileShell>
  );
}
