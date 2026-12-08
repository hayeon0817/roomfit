import { useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import {
  ArrowLeftRight,
  CopyPlus,
  RotateCw,
  Trash2,
} from 'lucide-react';
import type { PlacedItem, Product, SpaceConfig } from '../../types/interior';
import { formatKrw } from '../../data/mockProducts';
import { buildFurniture3DMesh, createOakFloorTexture } from './furniture3d';

interface StudioThreeCanvasProps {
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
}

type ThreeBackdropMode = 'photo_ar' | 'orbit_room' | 'top_plan';

interface ProjectedHover {
  instanceId: string;
  xPx: number;
  yPx: number;
}

interface ProjectedHotspot {
  item: PlacedItem;
  xPx: number;
  yPx: number;
}

function normToWorld(
  nx: number,
  ny: number,
  roomW: number,
  roomD: number
): { wx: number; wz: number } {
  const halfW = roomW / 2 - 0.34;
  const halfD = roomD / 2 - 0.32;
  const wx = ((nx - 0.5) / 0.42) * halfW;
  const wz = ((ny - 0.64) / 0.22) * halfD;
  return {
    wx: Math.max(-halfW, Math.min(halfW, wx)),
    wz: Math.max(-halfD, Math.min(halfD, wz)),
  };
}

function worldToNorm(
  wx: number,
  wz: number,
  roomW: number,
  roomD: number
): { x: number; y: number } {
  const halfW = roomW / 2 - 0.34;
  const halfD = roomD / 2 - 0.32;
  const x = 0.5 + (wx / halfW) * 0.42;
  const y = 0.64 + (wz / halfD) * 0.22;
  return {
    x: Number(Math.max(0.08, Math.min(0.92, x)).toFixed(3)),
    y: Number(Math.max(0.28, Math.min(0.86, y)).toFixed(3)),
  };
}

export function StudioThreeCanvas({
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
}: StudioThreeCanvasProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const [backdropMode, setBackdropMode] = useState<ThreeBackdropMode>('photo_ar');
  const [hoverInfo, setHoverInfo] = useState<ProjectedHover | null>(null);
  const [hotspots, setHotspots] = useState<ProjectedHotspot[]>([]);

  const sceneRef = useRef<THREE.Scene | null>(null);
  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);
  const controlsRef = useRef<OrbitControls | null>(null);
  const furnitureRootRef = useRef<THREE.Group | null>(null);
  const roomRootRef = useRef<THREE.Group | null>(null);
  const shadowCatcherRef = useRef<THREE.Mesh | null>(null);
  const lightsRef = useRef<{
    ambient: THREE.AmbientLight;
    hemi: THREE.HemisphereLight;
    sun: THREE.DirectionalLight;
  } | null>(null);
  const meshMapRef = useRef<Map<string, THREE.Group>>(new Map());
  const selectionRingRef = useRef<THREE.Mesh | null>(null);

  const placedItemsRef = useRef(placedItems);
  placedItemsRef.current = placedItems;
  const isPhotorealRef = useRef(isPhotoreal);
  isPhotorealRef.current = isPhotoreal;
  const selectedIdRef = useRef(selectedInstanceId);
  selectedIdRef.current = selectedInstanceId;
  const backdropModeRef = useRef(backdropMode);
  backdropModeRef.current = backdropMode;

  const callbacksRef = useRef({
    onSelect,
    onHotspotSelect,
    onUpdateTransform,
  });
  callbacksRef.current = { onSelect, onHotspotSelect, onUpdateTransform };

  const hoverCloseTimerRef = useRef<number | null>(null);
  const hoverIdRef = useRef<string | null>(null);

  const roomW = Math.max(2.6, space.estimatedWidthCm / 100);
  const roomD = 3.2;
  const roomH = Math.max(1.9, space.estimatedCeilingCm / 100);
  const roomDimsRef = useRef({ roomW, roomD, roomH });
  roomDimsRef.current = { roomW, roomD, roomH };

  const cancelHoverClose = () => {
    if (hoverCloseTimerRef.current) {
      window.clearTimeout(hoverCloseTimerRef.current);
      hoverCloseTimerRef.current = null;
    }
  };

  const scheduleHoverClose = () => {
    cancelHoverClose();
    hoverCloseTimerRef.current = window.setTimeout(() => {
      hoverIdRef.current = null;
      setHoverInfo(null);
    }, 240);
  };

  // Initialize transparent WebGL scene (alpha: true so real room photo shows through!)
  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const width = container.clientWidth || 430;
    const height = container.clientHeight || 780;

    const scene = new THREE.Scene();
    scene.background = null; // Transparent by default for Real-Photo AR mode!
    sceneRef.current = scene;

    // Eye-level interior camera perspective calibrated to room floor photographs
    const camera = new THREE.PerspectiveCamera(47, width / height, 0.1, 40);
    camera.position.set(0, 1.62, 5.45);
    cameraRef.current = camera;

    const renderer = new THREE.WebGLRenderer({
      alpha: true,
      antialias: true,
      powerPreference: 'high-performance',
    });
    renderer.setClearColor(0x000000, 0);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(width, height);
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;

    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.08;
    controls.target.set(0, 0.42, -0.25);
    controls.minDistance = 2.0;
    controls.maxDistance = 7.2;
    controls.maxPolarAngle = Math.PI * 0.48;
    controls.minPolarAngle = 0.18;
    controls.update();
    controlsRef.current = controls;

    // Realistic sunlit window + soft interior bounce lighting
    const ambient = new THREE.AmbientLight(0xfffaf2, 0.72);
    const hemi = new THREE.HemisphereLight(0xfffcf5, 0xd8c3a5, 0.78);
    const sun = new THREE.DirectionalLight(0xfff1dc, 1.45);
    // Right-window daylight angle matching attic photo light direction
    sun.position.set(3.6, 3.4, 1.6);
    sun.castShadow = true;
    sun.shadow.mapSize.width = 1024;
    sun.shadow.mapSize.height = 1024;
    sun.shadow.camera.near = 0.5;
    sun.shadow.camera.far = 14;
    sun.shadow.camera.left = -3.4;
    sun.shadow.camera.right = 3.4;
    sun.shadow.camera.top = 3.4;
    sun.shadow.camera.bottom = -3.4;
    sun.shadow.bias = -0.0005;

    scene.add(ambient, hemi, sun);
    lightsRef.current = { ambient, hemi, sun };

    // Invisible Shadow-Catcher Floor for Real-Photo AR mode!
    const shadowCatcher = new THREE.Mesh(
      new THREE.PlaneGeometry(14, 14),
      new THREE.ShadowMaterial({ opacity: 0.34 })
    );
    shadowCatcher.rotation.x = -Math.PI / 2;
    shadowCatcher.position.y = 0.001;
    shadowCatcher.receiveShadow = true;
    scene.add(shadowCatcher);
    shadowCatcherRef.current = shadowCatcher;

    // 3D Dollhouse Room & Furniture Containers
    const roomRoot = new THREE.Group();
    roomRoot.visible = false; // Hidden in Real-Photo AR mode so real photo shines!
    const furnitureRoot = new THREE.Group();
    scene.add(roomRoot, furnitureRoot);
    roomRootRef.current = roomRoot;
    furnitureRootRef.current = furnitureRoot;

    // Toss Blue Selection Floor Ring
    const ringGeo = new THREE.RingGeometry(0.4, 0.47, 40);
    const ringMat = new THREE.MeshBasicMaterial({
      color: 0x3182f6,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.9,
    });
    const ring = new THREE.Mesh(ringGeo, ringMat);
    ring.rotation.x = -Math.PI / 2;
    ring.position.y = 0.018;
    ring.visible = false;
    scene.add(ring);
    selectionRingRef.current = ring;

    // Raycaster & Floor Dragging
    const raycaster = new THREE.Raycaster();
    const floorPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
    const pointer = new THREE.Vector2();
    const intersectPt = new THREE.Vector3();

    let draggingId: string | null = null;
    let dragOffset = new THREE.Vector3();
    let didDragMove = false;
    let pointerDownPos = { x: 0, y: 0 };

    const getPointerNDC = (clientX: number, clientY: number) => {
      const rect = renderer.domElement.getBoundingClientRect();
      pointer.x = ((clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((clientY - rect.top) / rect.height) * 2 + 1;
    };

    const hitTestFurniture = (): { instanceId: string; group: THREE.Group } | null => {
      const hits = raycaster.intersectObjects(furnitureRoot.children, true);
      for (const hit of hits) {
        let obj: THREE.Object3D | null = hit.object;
        while (obj && obj.parent !== furnitureRoot) {
          obj = obj.parent;
        }
        if (obj && obj.userData.instanceId) {
          return {
            instanceId: obj.userData.instanceId as string,
            group: obj as THREE.Group,
          };
        }
      }
      return null;
    };

    const projectMeshTop = (group: THREE.Group): { xPx: number; yPx: number } => {
      const rect = renderer.domElement.getBoundingClientRect();
      const box = new THREE.Box3().setFromObject(group);
      const topCenter = new THREE.Vector3(
        (box.min.x + box.max.x) / 2,
        box.max.y + 0.08,
        (box.min.z + box.max.z) / 2
      );
      topCenter.project(camera);
      return {
        xPx: ((topCenter.x + 1) / 2) * rect.width,
        yPx: ((-topCenter.y + 1) / 2) * rect.height,
      };
    };

    const handlePointerDown = (e: PointerEvent) => {
      pointerDownPos = { x: e.clientX, y: e.clientY };
      didDragMove = false;
      getPointerNDC(e.clientX, e.clientY);
      raycaster.setFromCamera(pointer, camera);

      const hit = hitTestFurniture();
      if (hit) {
        if (isPhotorealRef.current) {
          const found = placedItemsRef.current.find(
            (i) => i.instanceId === hit.instanceId
          );
          if (found) callbacksRef.current.onHotspotSelect(found);
          return;
        }

        draggingId = hit.instanceId;
        callbacksRef.current.onSelect(hit.instanceId);
        controls.enabled = false;
        hoverIdRef.current = null;
        setHoverInfo(null);

        if (raycaster.ray.intersectPlane(floorPlane, intersectPt)) {
          dragOffset.copy(hit.group.position).sub(intersectPt);
        }
      }
    };

    const handlePointerMove = (e: PointerEvent) => {
      getPointerNDC(e.clientX, e.clientY);
      raycaster.setFromCamera(pointer, camera);

      if (draggingId) {
        const distPx = Math.hypot(
          e.clientX - pointerDownPos.x,
          e.clientY - pointerDownPos.y
        );
        if (distPx > 4) didDragMove = true;

        const meshGroup = meshMapRef.current.get(draggingId);
        if (meshGroup && raycaster.ray.intersectPlane(floorPlane, intersectPt)) {
          const { roomW: rw, roomD: rd } = roomDimsRef.current;
          const halfW = rw / 2 - 0.18;
          const halfD = rd / 2 - 0.22;
          const nx = Math.max(-halfW, Math.min(halfW, intersectPt.x + dragOffset.x));
          const nz = Math.max(-halfD, Math.min(halfD, intersectPt.z + dragOffset.z));
          meshGroup.position.x = nx;
          meshGroup.position.z = nz;
        }
        return;
      }

      const hit = hitTestFurniture();
      if (hit) {
        renderer.domElement.style.cursor = isPhotorealRef.current ? 'pointer' : 'grab';
        cancelHoverClose();
        hoverIdRef.current = hit.instanceId;
        const pos = projectMeshTop(hit.group);
        setHoverInfo({
          instanceId: hit.instanceId,
          xPx: pos.xPx,
          yPx: pos.yPx,
        });
      } else {
        renderer.domElement.style.cursor = 'default';
        if (hoverIdRef.current) {
          scheduleHoverClose();
        }
      }
    };

    const handlePointerUp = (e: PointerEvent) => {
      if (draggingId) {
        const id = draggingId;
        draggingId = null;
        controls.enabled = backdropModeRef.current !== 'photo_ar';

        if (didDragMove) {
          const meshGroup = meshMapRef.current.get(id);
          if (meshGroup) {
            const { roomW: rw, roomD: rd } = roomDimsRef.current;
            const norm = worldToNorm(meshGroup.position.x, meshGroup.position.z, rw, rd);
            callbacksRef.current.onUpdateTransform(id, norm);
          }
        }
        return;
      }

      const moved = Math.hypot(
        e.clientX - pointerDownPos.x,
        e.clientY - pointerDownPos.y
      );
      if (moved < 5) {
        getPointerNDC(e.clientX, e.clientY);
        raycaster.setFromCamera(pointer, camera);
        if (!hitTestFurniture()) {
          callbacksRef.current.onSelect(null);
        }
      }
    };

    renderer.domElement.addEventListener('pointerdown', handlePointerDown);
    window.addEventListener('pointermove', handlePointerMove);
    window.addEventListener('pointerup', handlePointerUp);

    const resizeObserver = new ResizeObserver(() => {
      const nw = container.clientWidth;
      const nh = container.clientHeight;
      if (nw > 0 && nh > 0) {
        camera.aspect = nw / nh;
        camera.updateProjectionMatrix();
        renderer.setSize(nw, nh);
      }
    });
    resizeObserver.observe(container);

    let animFrameId = 0;
    let frameCounter = 0;

    const animate = () => {
      animFrameId = window.requestAnimationFrame(animate);
      controls.update();

      const selId = selectedIdRef.current;
      if (selId && !isPhotorealRef.current) {
        const selGroup = meshMapRef.current.get(selId);
        if (selGroup) {
          ring.visible = true;
          ring.position.x = selGroup.position.x;
          ring.position.z = selGroup.position.z;
          const pulse = 1 + Math.sin(performance.now() * 0.005) * 0.04;
          ring.scale.set(pulse, pulse, 1);
        } else {
          ring.visible = false;
        }
      } else {
        ring.visible = false;
      }

      frameCounter++;
      if (isPhotorealRef.current && frameCounter % 4 === 0) {
        const nextHotspots: ProjectedHotspot[] = [];
        for (const item of placedItemsRef.current) {
          const g = meshMapRef.current.get(item.instanceId);
          if (!g) continue;
          const p = projectMeshTop(g);
          nextHotspots.push({ item, xPx: p.xPx, yPx: p.yPx + 18 });
        }
        setHotspots(nextHotspots);
      }

      renderer.render(scene, camera);
    };
    animate();

    return () => {
      window.cancelAnimationFrame(animFrameId);
      resizeObserver.disconnect();
      renderer.domElement.removeEventListener('pointerdown', handlePointerDown);
      window.removeEventListener('pointermove', handlePointerMove);
      window.removeEventListener('pointerup', handlePointerUp);
      controls.dispose();
      renderer.dispose();
    };
  }, []);

  // Build 3D Cutaway Dollhouse Room (shown when user switches to '3D 회전' or '위에서')
  useEffect(() => {
    const roomRoot = roomRootRef.current;
    if (!roomRoot) return;
    roomRoot.clear();

    const floorTex = createOakFloorTexture();
    const floor = new THREE.Mesh(
      new THREE.BoxGeometry(roomW, 0.08, roomD),
      new THREE.MeshStandardMaterial({
        map: floorTex,
        roughness: 0.72,
        metalness: 0.02,
      })
    );
    floor.position.set(0, -0.04, 0);
    floor.receiveShadow = true;
    roomRoot.add(floor);

    const wallMat = new THREE.MeshStandardMaterial({
      color: 0xf7f5f0,
      roughness: 0.88,
      side: THREE.FrontSide,
    });
    const trimMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      roughness: 0.65,
    });

    const backWall = new THREE.Mesh(new THREE.PlaneGeometry(roomW, roomH), wallMat);
    backWall.position.set(0, roomH / 2, -roomD / 2);
    backWall.receiveShadow = true;
    roomRoot.add(backWall);

    const baseboard = new THREE.Mesh(new THREE.BoxGeometry(roomW, 0.09, 0.02), trimMat);
    baseboard.position.set(0, 0.045, -roomD / 2 + 0.01);
    roomRoot.add(baseboard);

    const hasSlope = space.analysis.hasSlopedCeiling;
    const leftKneeH = hasSlope ? roomH * 0.56 : roomH;
    const leftWall = new THREE.Mesh(new THREE.PlaneGeometry(roomD, leftKneeH), wallMat);
    leftWall.rotation.y = Math.PI / 2;
    leftWall.position.set(-roomW / 2, leftKneeH / 2, 0);
    leftWall.receiveShadow = true;
    roomRoot.add(leftWall);

    if (hasSlope) {
      const rise = roomH - leftKneeH;
      const run = roomW * 0.48;
      const slopeLen = Math.hypot(rise, run);
      const slopeAngle = Math.atan2(rise, run);

      const slopePanel = new THREE.Mesh(
        new THREE.PlaneGeometry(slopeLen, roomD),
        new THREE.MeshStandardMaterial({
          color: 0xfbfaf7,
          roughness: 0.86,
          side: THREE.FrontSide,
        })
      );
      slopePanel.position.set(-roomW / 2 + run / 2, leftKneeH + rise / 2, 0);
      slopePanel.rotation.x = Math.PI / 2;
      slopePanel.rotation.y = -slopeAngle;
      slopePanel.receiveShadow = true;
      roomRoot.add(slopePanel);
    }

    const rightWall = new THREE.Mesh(new THREE.PlaneGeometry(roomD, roomH), wallMat);
    rightWall.rotation.y = -Math.PI / 2;
    rightWall.position.set(roomW / 2, roomH / 2, 0);
    rightWall.receiveShadow = true;
    roomRoot.add(rightWall);

    const winW = 1.05;
    const winH = Math.min(1.05, roomH * 0.52);
    const windowGlass = new THREE.Mesh(
      new THREE.PlaneGeometry(winW, winH),
      new THREE.MeshBasicMaterial({ color: 0xfff8e7 })
    );
    windowGlass.rotation.y = -Math.PI / 2;
    windowGlass.position.set(roomW / 2 - 0.005, roomH * 0.54, -0.15);
    roomRoot.add(windowGlass);
  }, [roomW, roomD, roomH, space.analysis.hasSlopedCeiling]);

  // Switch between Real-Photo AR Backdrop vs 360° 3D Room vs Top-Down Plan
  useEffect(() => {
    const scene = sceneRef.current;
    const cam = cameraRef.current;
    const ctrl = controlsRef.current;
    const roomRoot = roomRootRef.current;
    const shadowCatcher = shadowCatcherRef.current;
    if (!scene || !cam || !ctrl || !roomRoot || !shadowCatcher) return;

    if (backdropMode === 'photo_ar') {
      // Transparent WebGL over the real room photograph, scaling camera depth gracefully for wide rooms
      scene.background = null;
      roomRoot.visible = false;
      shadowCatcher.visible = true;
      const arDist = Math.max(5.45, roomW * 1.48);
      cam.fov = 47;
      cam.updateProjectionMatrix();
      cam.position.set(0, 1.62, arDist);
      ctrl.target.set(0, 0.38, -0.25);
      // Lock camera angle to real photo horizon so furniture stays grounded on the real floor
      ctrl.enabled = false;
      ctrl.update();
    } else if (backdropMode === 'top_plan') {
      scene.background = new THREE.Color(isPhotoreal ? '#DCE3EC' : '#E9EEF4');
      roomRoot.visible = true;
      shadowCatcher.visible = false;
      cam.fov = 46;
      cam.updateProjectionMatrix();
      cam.position.set(0, 5.5, 0.8);
      ctrl.target.set(0, 0, 0);
      ctrl.enabled = true;
      ctrl.update();
    } else {
      scene.background = new THREE.Color(isPhotoreal ? '#DCE3EC' : '#E9EEF4');
      roomRoot.visible = true;
      shadowCatcher.visible = false;
      cam.fov = 48;
      cam.updateProjectionMatrix();
      cam.position.set(0.15, 2.55, 5.35);
      ctrl.target.set(0, 0.45, 0.05);
      ctrl.enabled = true;
      ctrl.update();
    }
  }, [backdropMode, isPhotoreal]);

  // Lighting mood for Photoreal mode
  useEffect(() => {
    const lights = lightsRef.current;
    if (!lights) return;

    if (isPhotoreal) {
      lights.ambient.intensity = 0.42;
      lights.hemi.intensity = 0.5;
      lights.sun.color.setHex(0xffd7a1);
      lights.sun.intensity = 1.7;
    } else {
      lights.ambient.intensity = 0.72;
      lights.hemi.intensity = 0.78;
      lights.sun.color.setHex(0xfff1dc);
      lights.sun.intensity = 1.45;
      setHotspots([]);
    }
  }, [isPhotoreal]);

  // Sync Placed Items -> Photoreal Real-Product 3D Models
  useEffect(() => {
    const root = furnitureRootRef.current;
    if (!root) return;

    root.clear();
    meshMapRef.current.clear();

    const preferRealPhotoCard = backdropMode === 'photo_ar';

    for (const item of placedItems) {
      const meshGroup = buildFurniture3DMesh(
        item.product,
        isPhotoreal,
        preferRealPhotoCard
      );
      meshGroup.userData.instanceId = item.instanceId;

      const { wx, wz } = normToWorld(item.x, item.y, roomW, roomD);
      meshGroup.position.set(wx, 0, wz);

      // Horizontal flip for real-photo cards vs natural 3D yaw orientation
      const isPhotoCard =
        preferRealPhotoCard &&
        (item.product.imageUrl.endsWith('.png') ||
          (item.product.isCustom && item.product.imageUrl.startsWith('data:')));

      if (isPhotoCard) {
        meshGroup.scale.set(
          item.flipX ? -item.scale : item.scale,
          item.scale,
          item.scale
        );
        meshGroup.rotation.y = -THREE.MathUtils.degToRad(item.rotation);
      } else {
        meshGroup.scale.set(item.scale, item.scale, item.scale);
        const baseYaw = item.flipX ? -Math.PI * 0.32 : 0;
        meshGroup.rotation.y = baseYaw - THREE.MathUtils.degToRad(item.rotation);
      }

      root.add(meshGroup);
      meshMapRef.current.set(item.instanceId, meshGroup);
    }
  }, [placedItems, roomW, roomD, isPhotoreal, backdropMode]);

  const hoveredItem = useMemo(
    () =>
      hoverInfo
        ? placedItems.find((i) => i.instanceId === hoverInfo.instanceId) ?? null
        : null,
    [hoverInfo, placedItems]
  );

  const clampedHoverPos = useMemo(() => {
    if (!hoverInfo || !mountRef.current) return null;
    const w = mountRef.current.clientWidth || 430;
    const h = mountRef.current.clientHeight || 780;
    return {
      left: Math.max(136, Math.min(w - 136, hoverInfo.xPx)),
      top: Math.max(335, Math.min(h - 220, hoverInfo.yPx)),
    };
  }, [hoverInfo]);

  return (
    <div className="absolute inset-0 overflow-hidden bg-[#191F28] select-none">
      {/* Real Room Photograph Backdrop (visible behind transparent WebGL in '실사 방' mode!) */}
      {backdropMode === 'photo_ar' && (
        <>
          <img
            src={space.imageUrl || '/sample-attic.jpg'}
            alt={space.name || '실사 공간 배경'}
            draggable={false}
            className={`absolute inset-0 w-full h-full object-cover transition-all duration-500 ${
              isPhotoreal ? 'brightness-[0.94] contrast-[1.06] saturate-[1.08]' : ''
            }`}
          />
          {isPhotoreal && (
            <div
              className="pointer-events-none absolute inset-0"
              style={{
                background:
                  'radial-gradient(circle at 72% 48%, rgba(255,204,128,0.18), rgba(18,24,34,0.28))',
              }}
            />
          )}
        </>
      )}

      {/* Transparent Three.js WebGL Viewport */}
      <div ref={mountRef} className="relative z-10 w-full h-full touch-none" />

      {/* Top Scrim for Floating Header Legibility */}
      <div className="pointer-events-none absolute inset-x-0 top-0 z-10 h-40 bg-gradient-to-b from-black/40 via-black/10 to-transparent" />

      {/* 3D Backdrop & Camera Mode Pills */}
      <div className="absolute right-4 top-[210px] z-20 flex flex-col items-end gap-1.5 pointer-events-auto">
        <div className="inline-flex items-center gap-1 bg-white/94 backdrop-blur-md p-1 rounded-full shadow-[0_4px_14px_rgba(25,31,40,0.14)]">
          {(
            [
              { id: 'photo_ar', label: '실사 방' },
              { id: 'orbit_room', label: '3D 회전' },
              { id: 'top_plan', label: '위에서' },
            ] as const
          ).map((mode) => (
            <button
              key={mode.id}
              type="button"
              onClick={() => setBackdropMode(mode.id)}
              className={`px-2.5 py-1 rounded-full text-[11px] font-bold transition-all cursor-pointer ${
                backdropMode === mode.id
                  ? 'bg-[#3182F6] text-white'
                  : 'text-[#4E5968] hover:text-[#191F28]'
              }`}
            >
              {mode.label}
            </button>
          ))}
        </div>
        <span className="text-[10px] font-semibold text-[#191F28] bg-white/85 backdrop-blur-sm px-2.5 py-1 rounded-full shadow-sm">
          {backdropMode === 'photo_ar'
            ? '실사 방 바닥 위로 3D 가구 끌어 배치 · 360° 회전'
            : '드래그로 3D 방 회전 · 가구 끌어 이동'}
        </span>
      </div>

      {/* Photoreal Mode 3D-Projected Hotspot Dots */}
      {isPhotoreal &&
        hotspots.map((hs) => (
          <button
            key={hs.item.instanceId}
            type="button"
            onClick={() => onHotspotSelect(hs.item)}
            style={{ left: `${hs.xPx}px`, top: `${hs.yPx}px` }}
            aria-label={`${hs.item.product.shortName} 정보 보기`}
            className="absolute -translate-x-1/2 -translate-y-1/2 z-20 w-6 h-6 rounded-full bg-white/45 flex items-center justify-center cursor-pointer hover:scale-110 transition-transform"
          >
            <span className="w-3.5 h-3.5 rounded-full bg-white border-[2.5px] border-[#3182F6] shadow" />
          </button>
        ))}

      {/* 3D Hover Quick-Info & Action Card */}
      {hoveredItem && clampedHoverPos && (
        <div
          onMouseEnter={cancelHoverClose}
          onMouseLeave={scheduleHoverClose}
          style={{
            left: `${clampedHoverPos.left}px`,
            top: `${clampedHoverPos.top}px`,
          }}
          className="absolute -translate-x-1/2 -translate-y-full z-30 w-[248px] bg-white/96 backdrop-blur-md rounded-[18px] p-3 shadow-[0_12px_32px_rgba(25,31,40,0.20)] border border-white/80"
        >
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

          <div className="mt-2.5 pt-2 border-t border-[#F2F4F6] grid grid-cols-4 gap-1">
            <button
              type="button"
              onClick={() =>
                onUpdateTransform(hoveredItem.instanceId, {
                  rotation: hoveredItem.rotation + 45,
                })
              }
              className="flex flex-col items-center justify-center gap-0.5 py-1.5 rounded-[10px] bg-[#F2F4F6] hover:bg-[#E5E8EB] text-[#191F28] text-[10px] font-bold transition-colors cursor-pointer"
            >
              <RotateCw className="w-3.5 h-3.5 text-[#4E5968]" />
              45°회전
            </button>

            <button
              type="button"
              onClick={() => {
                onDuplicateProduct(hoveredItem.product);
                setHoverInfo(null);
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
                setHoverInfo(null);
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
                setHoverInfo(null);
              }}
              className="flex flex-col items-center justify-center gap-0.5 py-1.5 rounded-[10px] bg-[#FFEBEE] hover:bg-[#FFD6DB] text-[#F04452] text-[10px] font-bold transition-colors cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5" />
              삭제
            </button>
          </div>
        </div>
      )}

      {/* Empty Canvas Guide */}
      {placedItems.length === 0 && (
        <div className="pointer-events-none absolute inset-x-0 top-[38%] z-20 flex justify-center px-6">
          <div className="bg-[#191F28]/78 backdrop-blur-md text-white text-[13px] font-semibold px-4 py-2.5 rounded-full shadow-lg">
            아래 시트에서 가구를 눌러 실사 3D 방에 배치해 보세요
          </div>
        </div>
      )}
    </div>
  );
}
