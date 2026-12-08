import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Circle,
  Ellipse,
  Group,
  Image as KonvaImage,
  Layer,
  Rect,
  Stage,
  Transformer,
} from 'react-konva';
import type Konva from 'konva';
import {
  AlertTriangle,
  ArrowLeftRight,
  CopyPlus,
  FlipHorizontal2,
  Trash2,
} from 'lucide-react';
import type { PlacedItem, Product, SpaceConfig } from '../../types/interior';
import { formatKrw } from '../../data/mockProducts';
import {
  checkPhysicalFit,
  computeFurnitureDisplaySize,
} from '../../utils/geometry';

interface StudioKonvaCanvasProps {
  space: SpaceConfig;
  placedItems: PlacedItem[];
  selectedInstanceId: string | null;
  isPhotoreal: boolean;
  onSelect: (instanceId: string | null) => void;
  onHotspotSelect: (item: PlacedItem) => void;
  onUpdateTransform: (
    instanceId: string,
    patch: Partial<Pick<PlacedItem, 'x' | 'y' | 'scale' | 'rotation' | 'flipX'>>
  ) => void;
  onDuplicateProduct: (product: Product) => void;
  onSwapRequest: (item: PlacedItem) => void;
  onRemovePlaced: (instanceId: string) => void;
  onCanvasTapEmpty?: () => void;
}

function useLoadedImage(src: string | null): HTMLImageElement | null {
  const [img, setImg] = useState<HTMLImageElement | null>(null);

  useEffect(() => {
    if (!src) {
      setImg(null);
      return;
    }
    let cancelled = false;
    const el = new window.Image();
    if (/^https?:\/\//i.test(src)) {
      el.crossOrigin = 'anonymous';
    }
    el.onload = () => {
      if (!cancelled) setImg(el);
    };
    el.onerror = () => {
      if (!cancelled) setImg(null);
    };
    el.src = src;
    return () => {
      cancelled = true;
    };
  }, [src]);

  return img;
}

interface HoverAnchor {
  instanceId: string;
  xPx: number;
  topPx: number;
}

interface FurnitureNodeProps {
  item: PlacedItem;
  stageWidth: number;
  stageHeight: number;
  space: SpaceConfig;
  isSelected: boolean;
  isHovered: boolean;
  isPhotoreal: boolean;
  onSelect: () => void;
  onHotspotSelect: () => void;
  onHoverEnter: (anchor: HoverAnchor) => void;
  onHoverLeave: () => void;
  onChangeTransform: (
    patch: Partial<Pick<PlacedItem, 'x' | 'y' | 'scale' | 'rotation'>>
  ) => void;
  onRegisterNode: (id: string, node: Konva.Group | null) => void;
}

function FurnitureCutoutNode({
  item,
  stageWidth,
  stageHeight,
  space,
  isSelected,
  isHovered,
  isPhotoreal,
  onSelect,
  onHotspotSelect,
  onHoverEnter,
  onHoverLeave,
  onChangeTransform,
  onRegisterNode,
}: FurnitureNodeProps) {
  const image = useLoadedImage(item.product.imageUrl);
  const groupRef = useRef<Konva.Group | null>(null);

  useEffect(() => {
    onRegisterNode(item.instanceId, groupRef.current);
    return () => onRegisterNode(item.instanceId, null);
  }, [item.instanceId, onRegisterNode]);

  const naturalW = image?.naturalWidth || 300;
  const naturalH = image?.naturalHeight || 300;

  const { width, height } = computeFurnitureDisplaySize(
    item,
    stageWidth,
    space.estimatedWidthCm,
    naturalW,
    naturalH
  );

  const posX = item.x * stageWidth;
  const posY = item.y * stageHeight;
  const fit = checkPhysicalFit(item, space);
  const isRug = item.product.category === 'rug';

  return (
    <Group
      ref={groupRef}
      id={item.instanceId}
      x={posX}
      y={posY}
      rotation={item.rotation}
      draggable={!isPhotoreal}
      onMouseEnter={(e) => {
        const container = e.target.getStage()?.container();
        if (container) {
          container.style.cursor = isPhotoreal ? 'pointer' : 'grab';
        }
        onHoverEnter({
          instanceId: item.instanceId,
          xPx: posX,
          topPx: posY - height / 2,
        });
      }}
      onMouseLeave={(e) => {
        const container = e.target.getStage()?.container();
        if (container) {
          container.style.cursor = 'default';
        }
        onHoverLeave();
      }}
      onClick={(e) => {
        e.cancelBubble = true;
        if (isPhotoreal) onHotspotSelect();
        else onSelect();
      }}
      onTap={(e) => {
        e.cancelBubble = true;
        if (isPhotoreal) onHotspotSelect();
        else onSelect();
      }}
      onDragStart={(e) => {
        e.cancelBubble = true;
        onHoverLeave();
        onSelect();
      }}
      onDragEnd={(e) => {
        const node = e.target;
        const clampedX = Math.max(0.08, Math.min(0.92, node.x() / stageWidth));
        const clampedY = Math.max(0.28, Math.min(0.86, node.y() / stageHeight));
        node.position({
          x: clampedX * stageWidth,
          y: clampedY * stageHeight,
        });
        onChangeTransform({ x: clampedX, y: clampedY });
      }}
      onTransformEnd={() => {
        const node = groupRef.current;
        if (!node) return;
        const avgScale = (Math.abs(node.scaleX()) + Math.abs(node.scaleY())) / 2;
        const nextScale = Math.max(0.55, Math.min(1.65, item.scale * avgScale));
        const nextRotation = Math.round(node.rotation());
        const clampedX = Math.max(0.08, Math.min(0.92, node.x() / stageWidth));
        const clampedY = Math.max(0.28, Math.min(0.86, node.y() / stageHeight));

        node.scaleX(1);
        node.scaleY(1);
        onChangeTransform({
          x: clampedX,
          y: clampedY,
          scale: Number(nextScale.toFixed(2)),
          rotation: nextRotation,
        });
      }}
    >
      {/* Realistic floor contact shadow (Ambient Occlusion) */}
      {!isRug && (
        <Ellipse
          x={0}
          y={height * 0.44}
          radiusX={width * 0.44}
          radiusY={Math.max(5, height * 0.09)}
          fill="#12161D"
          opacity={isPhotoreal ? 0.34 : 0.22}
          listening={false}
        />
      )}

      {/* Actual Furniture Cutout Image */}
      {image && (
        <KonvaImage
          image={image}
          x={0}
          y={0}
          width={width}
          height={height}
          offsetX={width / 2}
          offsetY={height / 2}
          scaleX={item.flipX ? -1 : 1}
          shadowColor={isHovered && !isPhotoreal ? '#3182F6' : '#191F28'}
          shadowBlur={
            isHovered && !isPhotoreal
              ? 16
              : isPhotoreal
                ? 18
                : isSelected
                  ? 12
                  : 6
          }
          shadowOpacity={isHovered && !isPhotoreal ? 0.45 : isPhotoreal ? 0.28 : 0.14}
          shadowOffsetX={isPhotoreal ? -6 : 0}
          shadowOffsetY={isPhotoreal ? 8 : 3}
        />
      )}

      {/* Physical Constraint Warning Dashed Outline (Red) */}
      {fit.isWarning && !isPhotoreal && (
        <Rect
          x={-width / 2 - 4}
          y={-height / 2 - 4}
          width={width + 8}
          height={height + 8}
          cornerRadius={10}
          stroke="#F04452"
          strokeWidth={2}
          dash={[6, 4]}
          fill="rgba(240, 68, 82, 0.08)"
          listening={false}
        />
      )}

      {/* Photoreal Mode Interactive Hotspot Dot */}
      {isPhotoreal && (
        <Group x={0} y={0}>
          <Circle
            radius={12}
            fill="rgba(255,255,255,0.42)"
            listening={false}
          />
          <Circle
            radius={6.5}
            fill="#FFFFFF"
            stroke="#3182F6"
            strokeWidth={2.5}
            shadowColor="#191F28"
            shadowBlur={6}
            shadowOpacity={0.35}
          />
        </Group>
      )}
    </Group>
  );
}

export function StudioKonvaCanvas({
  space,
  placedItems,
  selectedInstanceId,
  isPhotoreal,
  onSelect,
  onHotspotSelect,
  onUpdateTransform,
  onDuplicateProduct,
  onSwapRequest,
  onRemovePlaced,
  onCanvasTapEmpty,
}: StudioKonvaCanvasProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [size, setSize] = useState({ width: 430, height: 780 });
  const transformerRef = useRef<Konva.Transformer | null>(null);
  const nodeMapRef = useRef<Map<string, Konva.Group>>(new Map());

  const [hoverAnchor, setHoverAnchor] = useState<HoverAnchor | null>(null);
  const hoverCloseTimerRef = useRef<number | null>(null);

  const roomImage = useLoadedImage(space.imageUrl || '/sample-attic.jpg');

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const update = () => {
      const rect = el.getBoundingClientRect();
      if (rect.width > 0 && rect.height > 0) {
        setSize({ width: rect.width, height: rect.height });
      }
    };
    update();
    const observer = new ResizeObserver(update);
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const registerNode = useMemo(
    () => (id: string, node: Konva.Group | null) => {
      if (node) nodeMapRef.current.set(id, node);
      else nodeMapRef.current.delete(id);
    },
    []
  );

  // Sync Konva Transformer with currently selected node
  useEffect(() => {
    const tr = transformerRef.current;
    if (!tr) return;
    if (selectedInstanceId && !isPhotoreal) {
      const targetNode = nodeMapRef.current.get(selectedInstanceId);
      if (targetNode) {
        tr.nodes([targetNode]);
        tr.getLayer()?.batchDraw();
        return;
      }
    }
    tr.nodes([]);
    tr.getLayer()?.batchDraw();
  }, [selectedInstanceId, isPhotoreal, placedItems]);

  const cancelHoverClose = () => {
    if (hoverCloseTimerRef.current) {
      window.clearTimeout(hoverCloseTimerRef.current);
      hoverCloseTimerRef.current = null;
    }
  };

  const handleHoverEnter = (anchor: HoverAnchor) => {
    cancelHoverClose();
    setHoverAnchor(anchor);
  };

  const handleHoverLeave = () => {
    cancelHoverClose();
    hoverCloseTimerRef.current = window.setTimeout(() => {
      setHoverAnchor(null);
    }, 220);
  };

  const hoveredItem = useMemo(
    () =>
      hoverAnchor
        ? placedItems.find((i) => i.instanceId === hoverAnchor.instanceId) ?? null
        : null,
    [hoverAnchor, placedItems]
  );

  const roomCoverProps = useMemo(() => {
    if (!roomImage) return null;
    const imgRatio = roomImage.naturalWidth / roomImage.naturalHeight;
    const stageRatio = size.width / size.height;

    let drawWidth = size.width;
    let drawHeight = size.height;
    let offsetX = 0;
    let offsetY = 0;

    if (imgRatio > stageRatio) {
      drawHeight = size.height;
      drawWidth = size.height * imgRatio;
      offsetX = (size.width - drawWidth) / 2;
    } else {
      drawWidth = size.width;
      drawHeight = size.width / imgRatio;
      offsetY = (size.height - drawHeight) / 2;
    }

    return { x: offsetX, y: offsetY, width: drawWidth, height: drawHeight };
  }, [roomImage, size.width, size.height]);

  const sortedItems = useMemo(
    () => [...placedItems].sort((a, b) => a.zIndex - b.zIndex),
    [placedItems]
  );

  const activeWarning = useMemo(() => {
    for (const item of placedItems) {
      const fit = checkPhysicalFit(item, space);
      if (fit.isWarning && fit.reason) {
        return { itemName: item.product.shortName, reason: fit.reason };
      }
    }
    return null;
  }, [placedItems, space]);

  // Clamp Hover Card safely inside the 430px viewport below the top Budget Gauge
  const hoverCardPos = useMemo(() => {
    if (!hoverAnchor) return null;
    const cardW = 248;
    const halfW = cardW / 2;
    const clampedLeft = Math.max(
      halfW + 12,
      Math.min(size.width - halfW - 12, hoverAnchor.xPx)
    );
    const clampedTop = Math.max(210, Math.min(size.height - 230, hoverAnchor.topPx - 12));
    return { left: clampedLeft, top: clampedTop };
  }, [hoverAnchor, size.width, size.height]);

  return (
    <div
      ref={containerRef}
      className="absolute inset-0 overflow-hidden bg-[#191F28] select-none"
    >
      <Stage
        width={size.width}
        height={size.height}
        onMouseDown={(e) => {
          if (e.target === e.target.getStage() || e.target.name() === 'room-bg') {
            onSelect(null);
            setHoverAnchor(null);
            onCanvasTapEmpty?.();
          }
        }}
        onTouchStart={(e) => {
          if (e.target === e.target.getStage() || e.target.name() === 'room-bg') {
            onSelect(null);
            setHoverAnchor(null);
            onCanvasTapEmpty?.();
          }
        }}
      >
        {/* Base Room Photograph Layer */}
        <Layer>
          {roomImage && roomCoverProps && (
            <KonvaImage
              name="room-bg"
              image={roomImage}
              x={roomCoverProps.x}
              y={roomCoverProps.y}
              width={roomCoverProps.width}
              height={roomCoverProps.height}
            />
          )}

          {/* Warm ambient lighting blend in Photoreal Preview Mode */}
          {isPhotoreal && (
            <Rect
              x={0}
              y={0}
              width={size.width}
              height={size.height}
              fillLinearGradientStartPoint={{ x: size.width, y: 0 }}
              fillLinearGradientEndPoint={{ x: 0, y: size.height }}
              fillLinearGradientColorStops={[
                0,
                'rgba(255, 224, 178, 0.16)',
                0.65,
                'rgba(255, 210, 150, 0.04)',
                1,
                'rgba(25, 31, 40, 0.14)',
              ]}
              listening={false}
            />
          )}
        </Layer>

        {/* Real-Scale Furniture Cutout Layer */}
        <Layer>
          {sortedItems.map((item) => (
            <FurnitureCutoutNode
              key={item.instanceId}
              item={item}
              stageWidth={size.width}
              stageHeight={size.height}
              space={space}
              isSelected={selectedInstanceId === item.instanceId}
              isHovered={hoverAnchor?.instanceId === item.instanceId}
              isPhotoreal={isPhotoreal}
              onSelect={() => onSelect(item.instanceId)}
              onHotspotSelect={() => onHotspotSelect(item)}
              onHoverEnter={handleHoverEnter}
              onHoverLeave={handleHoverLeave}
              onChangeTransform={(patch) => onUpdateTransform(item.instanceId, patch)}
              onRegisterNode={registerNode}
            />
          ))}

          {/* Interactive Konva Resize & Rotate Transformer */}
          <Transformer
            ref={transformerRef}
            keepRatio
            enabledAnchors={[
              'top-left',
              'top-right',
              'bottom-left',
              'bottom-right',
            ]}
            borderStroke="#3182F6"
            borderStrokeWidth={2}
            anchorFill="#FFFFFF"
            anchorStroke="#3182F6"
            anchorStrokeWidth={2}
            anchorSize={11}
            anchorCornerRadius={6}
            rotateAnchorOffset={22}
            boundBoxFunc={(oldBox, newBox) => {
              if (newBox.width < 36 || newBox.height < 36) return oldBox;
              return newBox;
            }}
          />
        </Layer>
      </Stage>

      {/* Top Scrim for Floating Header Legibility */}
      <div className="pointer-events-none absolute inset-x-0 top-0 h-44 bg-gradient-to-b from-black/45 via-black/15 to-transparent" />

      {/* Interactive Furniture Hover Info & Quick-Action Card */}
      {hoveredItem && hoverCardPos && (
        <div
          onMouseEnter={cancelHoverClose}
          onMouseLeave={handleHoverLeave}
          style={{
            left: `${hoverCardPos.left}px`,
            top: `${hoverCardPos.top}px`,
          }}
          className="absolute -translate-x-1/2 -translate-y-full z-30 w-[248px] bg-white/96 backdrop-blur-md rounded-[18px] p-3 shadow-[0_12px_32px_rgba(25,31,40,0.20)] border border-white/80"
        >
          {/* Product Summary */}
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <span
                  className="text-[10px] font-bold px-1.5 py-0.5 rounded-md shrink-0"
                  style={{
                    backgroundColor: hoveredItem.product.merchantBadgeBg,
                    color: hoveredItem.product.merchantBadgeText,
                  }}
                >
                  {hoveredItem.product.merchant}
                </span>
                <span className="text-[10px] font-semibold text-[#03B26C] truncate">
                  {hoveredItem.product.fitLabel}
                </span>
              </div>
              <p className="mt-1 text-[13px] font-bold text-[#191F28] truncate">
                {hoveredItem.product.shortName}
              </p>
              <p className="mt-0.5 text-[11px] font-semibold text-[#4E5968] tabular-nums">
                {formatKrw(hoveredItem.product.price)} ·{' '}
                {Math.round(hoveredItem.product.widthCm * hoveredItem.scale)}×
                {Math.round(hoveredItem.product.heightCm * hoveredItem.scale)}cm
              </p>
            </div>
          </div>

          {/* Quick Actions: Flip / Duplicate Place / Swap / Delete */}
          <div className="mt-2.5 pt-2 border-t border-[#F2F4F6] grid grid-cols-4 gap-1">
            <button
              type="button"
              onClick={() =>
                onUpdateTransform(hoveredItem.instanceId, {
                  flipX: !hoveredItem.flipX,
                })
              }
              className="flex flex-col items-center justify-center gap-0.5 py-1.5 rounded-[10px] bg-[#F2F4F6] hover:bg-[#E5E8EB] text-[#191F28] text-[10px] font-bold transition-colors cursor-pointer"
            >
              <FlipHorizontal2 className="w-3.5 h-3.5 text-[#4E5968]" />
              방향
            </button>

            <button
              type="button"
              onClick={() => {
                onDuplicateProduct(hoveredItem.product);
                setHoverAnchor(null);
              }}
              className="flex flex-col items-center justify-center gap-0.5 py-1.5 rounded-[10px] bg-[#E8F3FF] hover:bg-[#D7E9FF] text-[#3182F6] text-[10px] font-bold transition-colors cursor-pointer"
            >
              <CopyPlus className="w-3.5 h-3.5" />
              추가배치
            </button>

            <button
              type="button"
              onClick={() => {
                onSwapRequest(hoveredItem);
                setHoverAnchor(null);
              }}
              className="flex flex-col items-center justify-center gap-0.5 py-1.5 rounded-[10px] bg-[#F2F4F6] hover:bg-[#E5E8EB] text-[#191F28] text-[10px] font-bold transition-colors cursor-pointer"
            >
              <ArrowLeftRight className="w-3.5 h-3.5 text-[#3182F6]" />
              교체
            </button>

            <button
              type="button"
              onClick={() => {
                onRemovePlaced(hoveredItem.instanceId);
                setHoverAnchor(null);
              }}
              className="flex flex-col items-center justify-center gap-0.5 py-1.5 rounded-[10px] bg-[#FFEBEE] hover:bg-[#FFD6DB] text-[#F04452] text-[10px] font-bold transition-colors cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5" />
              삭제
            </button>
          </div>
        </div>
      )}

      {/* Physical Constraint Warning Toast (Red) */}
      {activeWarning && !isPhotoreal && (
        <div className="pointer-events-none absolute inset-x-0 top-[210px] z-20 flex justify-center px-5">
          <div className="inline-flex items-center gap-1.5 bg-[#F04452] text-white text-[12px] font-bold px-3.5 py-2 rounded-full shadow-lg">
            <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
            <span>
              {activeWarning.itemName}: {activeWarning.reason}
            </span>
          </div>
        </div>
      )}

      {/* Empty Canvas Guide */}
      {placedItems.length === 0 && (
        <div className="pointer-events-none absolute inset-x-0 top-[36%] flex justify-center px-6">
          <div className="bg-[#191F28]/78 backdrop-blur-md text-white text-[13px] font-semibold px-4 py-2.5 rounded-full shadow-lg">
            아래 시트에서 실제 가구를 눌러 방에 놓아보세요
          </div>
        </div>
      )}
    </div>
  );
}
