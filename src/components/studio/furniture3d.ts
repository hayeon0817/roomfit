import * as THREE from 'three';
import type { Product } from '../../types/interior';

// Cache generated procedural PBR textures for crisp performance
const textureCache = new Map<string, THREE.CanvasTexture>();

function getCachedTexture(
  key: string,
  builder: () => THREE.CanvasTexture
): THREE.CanvasTexture {
  const existing = textureCache.get(key);
  if (existing) return existing;
  const tex = builder();
  textureCache.set(key, tex);
  return tex;
}

/**
 * Rich realistic wood grain texture for oak / walnut / birch furniture.
 */
function createWoodGrainTexture(
  key: string,
  baseHex: string,
  grainHex: string,
  highlightHex: string
): THREE.CanvasTexture {
  return getCachedTexture(`wood-${key}`, () => {
    const canvas = document.createElement('canvas');
    canvas.width = 512;
    canvas.height = 512;
    const ctx = canvas.getContext('2d')!;

    ctx.fillStyle = baseHex;
    ctx.fillRect(0, 0, 512, 512);

    // Subtle organic wood fibers
    for (let i = 0; i < 160; i++) {
      const y = (i / 160) * 512;
      ctx.strokeStyle = i % 3 === 0 ? highlightHex : grainHex;
      ctx.globalAlpha = i % 5 === 0 ? 0.22 : 0.12;
      ctx.lineWidth = 1 + (i % 3);
      ctx.beginPath();
      ctx.moveTo(0, y);
      const amp = 4 + (i % 6);
      ctx.bezierCurveTo(170, y + amp, 340, y - amp, 512, y + (i % 2 === 0 ? 2 : -2));
      ctx.stroke();
    }
    ctx.globalAlpha = 1;

    const tex = new THREE.CanvasTexture(canvas);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  });
}

/**
 * Procedural ribbed corduroy / woven fabric texture + bump look.
 */
function createFabricTexture(
  key: string,
  baseHex: string,
  ribHex: string,
  ribSpacing = 6
): THREE.CanvasTexture {
  return getCachedTexture(`fabric-${key}`, () => {
    const canvas = document.createElement('canvas');
    canvas.width = 256;
    canvas.height = 256;
    const ctx = canvas.getContext('2d')!;

    ctx.fillStyle = baseHex;
    ctx.fillRect(0, 0, 256, 256);

    for (let x = 0; x < 256; x += ribSpacing) {
      ctx.fillStyle = ribHex;
      ctx.globalAlpha = 0.24;
      ctx.fillRect(x, 0, Math.max(1.5, ribSpacing * 0.4), 256);
    }

    // Fine cross-weave noise for photoreal fabric feel
    ctx.globalAlpha = 0.08;
    ctx.fillStyle = '#FFFFFF';
    for (let y = 0; y < 256; y += 3) {
      ctx.fillRect(0, y, 256, 1);
    }
    ctx.globalAlpha = 1;

    const tex = new THREE.CanvasTexture(canvas);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(3, 3);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  });
}

/**
 * Procedural oak floor plank texture for full 360° 3D cutaway mode.
 */
export function createOakFloorTexture(): THREE.CanvasTexture {
  return getCachedTexture('oak-floor-planks', () => {
    const canvas = document.createElement('canvas');
    canvas.width = 512;
    canvas.height = 512;
    const ctx = canvas.getContext('2d')!;

    ctx.fillStyle = '#D9BE9B';
    ctx.fillRect(0, 0, 512, 512);

    const plankH = 64;
    const shades = ['#DEC4A2', '#D5B790', '#E2CAA9', '#CFAF86', '#D9BC96'];

    for (let row = 0; row < 8; row++) {
      const y = row * plankH;
      const offset = (row % 2) * 128;
      for (let col = -1; col < 3; col++) {
        const x = col * 256 + offset;
        ctx.fillStyle = shades[(row * 3 + col + 4) % shades.length];
        ctx.fillRect(x, y, 255, plankH - 1.5);

        ctx.strokeStyle = 'rgba(138, 98, 56, 0.14)';
        ctx.lineWidth = 1.2;
        for (let g = 0; g < 6; g++) {
          const gy = y + 8 + g * 9;
          ctx.beginPath();
          ctx.moveTo(x, gy);
          ctx.bezierCurveTo(x + 80, gy + 2, x + 170, gy - 2, x + 255, gy);
          ctx.stroke();
        }

        ctx.strokeStyle = 'rgba(110, 78, 46, 0.25)';
        ctx.strokeRect(x, y, 256, plankH);
      }
    }

    const tex = new THREE.CanvasTexture(canvas);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(3, 3);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  });
}

function createCreamRugTexture(): THREE.CanvasTexture {
  return getCachedTexture('rug-cream-weave', () => {
    const canvas = document.createElement('canvas');
    canvas.width = 512;
    canvas.height = 512;
    const ctx = canvas.getContext('2d')!;

    ctx.fillStyle = '#F3ECE1';
    ctx.fillRect(0, 0, 512, 512);

    // Subtle plush woven yarn fibers
    for (let y = 0; y < 512; y += 4) {
      ctx.fillStyle = y % 8 === 0 ? 'rgba(205,190,170,0.22)' : 'rgba(255,255,255,0.26)';
      ctx.fillRect(0, y, 512, 2);
    }

    ctx.strokeStyle = 'rgba(196, 180, 158, 0.55)';
    ctx.lineWidth = 3;
    for (let i = 64; i < 512; i += 96) {
      ctx.beginPath();
      ctx.moveTo(20, i);
      ctx.lineTo(492, i);
      ctx.stroke();
    }
    for (let i = 96; i < 512; i += 128) {
      ctx.beginPath();
      ctx.moveTo(i, 20);
      ctx.lineTo(i, 492);
      ctx.stroke();
    }

    ctx.strokeStyle = '#DFD4C3';
    ctx.lineWidth = 14;
    ctx.strokeRect(8, 8, 496, 496);

    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  });
}

function createJuteRugTexture(): THREE.CanvasTexture {
  return getCachedTexture('rug-jute-braid', () => {
    const canvas = document.createElement('canvas');
    canvas.width = 512;
    canvas.height = 512;
    const ctx = canvas.getContext('2d')!;

    ctx.fillStyle = '#CFAF82';
    ctx.fillRect(0, 0, 512, 512);

    for (let r = 18; r < 252; r += 14) {
      ctx.beginPath();
      ctx.arc(256, 256, r, 0, Math.PI * 2);
      ctx.strokeStyle = r % 28 === 0 ? '#A88150' : '#E3C9A3';
      ctx.lineWidth = 5;
      ctx.stroke();
    }

    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  });
}

/**
 * Helper to create smoothly beveled plush cushion geometry (instead of sharp boxes).
 */
function createRoundedBoxGeo(
  width: number,
  height: number,
  depth: number,
  radius = 0.045
): THREE.ExtrudeGeometry {
  const r = Math.min(radius, width * 0.28, height * 0.28);
  const x = -width / 2;
  const y = -height / 2;
  const shape = new THREE.Shape();
  shape.moveTo(x + r, y);
  shape.lineTo(x + width - r, y);
  shape.quadraticCurveTo(x + width, y, x + width, y + r);
  shape.lineTo(x + width, y + height - r);
  shape.quadraticCurveTo(x + width, y + height, x + width - r, y + height);
  shape.lineTo(x + r, y + height);
  shape.quadraticCurveTo(x, y + height, x, y + height - r);
  shape.lineTo(x, y + r);
  shape.quadraticCurveTo(x, y, x + r, y);

  const bevel = Math.min(0.032, depth * 0.22);
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: Math.max(0.02, depth - bevel * 2),
    bevelEnabled: true,
    bevelSegments: 4,
    steps: 1,
    bevelSize: bevel,
    bevelThickness: bevel,
  });
  geo.center();
  return geo;
}

function enableShadows(obj: THREE.Object3D, cast = true, receive = true) {
  obj.traverse((child) => {
    if ((child as THREE.Mesh).isMesh) {
      child.castShadow = cast;
      child.receiveShadow = receive;
    }
  });
}

/**
 * Photorealistic 3D-grounded Real Product Photo mesh (used for genuine studio cutout PNGs
 * like the olive corduroy beanbag, frosted glass mushroom lamp, and user-uploaded real store images
 * when viewed in Real-Photo AR mode). Includes a hidden 3D shadow volume so it casts real shadows
 * onto the actual room photo's floor!
 */
function buildPhotorealProductCard3D(
  product: Product,
  isPhotoreal: boolean
): THREE.Group {
  const group = new THREE.Group();
  const w = Math.max(0.28, product.widthCm / 100);
  const h = Math.max(0.32, product.heightCm / 100);

  const loader = new THREE.TextureLoader();
  const tex = loader.load(product.imageUrl);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;

  const photoMat = new THREE.MeshStandardMaterial({
    map: tex,
    transparent: true,
    alphaTest: 0.12,
    side: THREE.DoubleSide,
    roughness: product.category === 'lighting' ? 0.35 : 0.85,
    metalness: 0.02,
    emissive:
      product.category === 'lighting'
        ? new THREE.Color(0xffb85c)
        : new THREE.Color(0x000000),
    emissiveIntensity:
      product.category === 'lighting' ? (isPhotoreal ? 0.32 : 0.14) : 0,
  });

  // Main real-photo upright product surface
  const plane = new THREE.Mesh(new THREE.PlaneGeometry(w, h), photoMat);
  plane.position.y = h / 2;
  plane.castShadow = true;
  plane.receiveShadow = false;
  group.add(plane);

  // Subtle floor ambient-occlusion contact ellipse right beneath the real product
  const aoGeo = new THREE.CircleGeometry(w * 0.44, 28);
  const aoMat = new THREE.MeshBasicMaterial({
    color: 0x161b22,
    transparent: true,
    opacity: isPhotoreal ? 0.28 : 0.2,
    depthWrite: false,
  });
  const ao = new THREE.Mesh(aoGeo, aoMat);
  ao.rotation.x = -Math.PI / 2;
  ao.scale.set(1, 0.55, 1);
  ao.position.y = 0.004;
  group.add(ao);

  // Real warm 3D light emission for lamps
  if (product.category === 'lighting') {
    const glow = new THREE.PointLight(0xffbd66, isPhotoreal ? 2.4 : 0.9, 2.8);
    glow.position.set(0, h * 0.65, 0.12);
    group.add(glow);
  }

  return group;
}

function buildBookshelf3D(product: Product): THREE.Group {
  const group = new THREE.Group();
  const w = product.widthCm / 100;
  const d = Math.max(0.28, product.depthCm / 100);
  const h = product.heightCm / 100;

  const isWalnut = product.id.includes('walnut');
  const isBirch = product.id.includes('ohouse');

  const woodTex = isWalnut
    ? createWoodGrainTexture('walnut', '#734F35', '#4E3320', '#8F6748')
    : isBirch
      ? createWoodGrainTexture('birch', '#E8D6BA', '#C9B18D', '#F6EBDA')
      : createWoodGrainTexture('oak', '#CFA574', '#A67C4E', '#E3C298');

  const woodMat = new THREE.MeshStandardMaterial({
    map: woodTex,
    roughness: 0.62,
    metalness: 0.04,
  });
  const backMat = new THREE.MeshStandardMaterial({
    map: woodTex,
    color: 0xd8c8b6,
    roughness: 0.78,
  });

  const t = 0.026;

  // Side panels
  const sideGeo = new THREE.BoxGeometry(t, h, d);
  const leftSide = new THREE.Mesh(sideGeo, woodMat);
  leftSide.position.set(-w / 2 + t / 2, h / 2, 0);
  const rightSide = new THREE.Mesh(sideGeo, woodMat);
  rightSide.position.set(w / 2 - t / 2, h / 2, 0);
  group.add(leftSide, rightSide);

  // Back panel
  const back = new THREE.Mesh(new THREE.BoxGeometry(w - t * 2, h - t, 0.014), backMat);
  back.position.set(0, h / 2, -d / 2 + 0.008);
  group.add(back);

  // Shelves
  const tiers = isWalnut ? 2 : 3;
  const shelfGeo = new THREE.BoxGeometry(w, t, d);
  for (let i = 0; i <= tiers; i++) {
    const sy = i === 0 ? 0.045 : (i / tiers) * (h - 0.045) + 0.025;
    const plank = new THREE.Mesh(shelfGeo, woodMat);
    plank.position.set(0, Math.min(h - t / 2, sy), 0);
    group.add(plank);
  }

  // Realistic detailed manga volumes with spine color bands
  const bookPalette = [
    0xf8f6f0, 0x3182f6, 0xe63946, 0xf4a261, 0x2a9d8f, 0x264653, 0xe9c46a, 0x457b9d,
    0xfffdf8, 0xd4a373,
  ];
  const innerW = w - t * 2 - 0.04;
  const bookCount = Math.max(10, Math.floor(innerW / 0.038));

  for (let tier = 0; tier < tiers; tier++) {
    const shelfBottom =
      (tier === 0 ? 0.045 : (tier / tiers) * (h - 0.045) + 0.025) + t / 2;
    const tierHeight = (h - 0.045) / tiers - t;

    if (tier === 0) {
      const basketW = innerW * 0.42;
      const basketTex = createFabricTexture('basket', '#E8DFD1', '#C8BA9F', 5);
      const basket = new THREE.Mesh(
        createRoundedBoxGeo(basketW, tierHeight * 0.72, d * 0.76, 0.02),
        new THREE.MeshStandardMaterial({ map: basketTex, roughness: 0.92 })
      );
      basket.position.set(
        -innerW / 2 + basketW / 2 + 0.012,
        shelfBottom + tierHeight * 0.36,
        0.01
      );
      group.add(basket);
    }

    for (let b = 0; b < bookCount; b++) {
      if (tier === 0 && b < Math.floor(bookCount * 0.48)) continue;
      const bw = 0.026 + ((b * 7) % 3) * 0.004;
      const bh = tierHeight * (0.7 + ((b + tier * 3) % 4) * 0.045);
      const bd = d * 0.64;
      const bookMat = new THREE.MeshStandardMaterial({
        color: bookPalette[(b + tier * 5) % bookPalette.length],
        roughness: 0.55,
      });
      const book = new THREE.Mesh(new THREE.BoxGeometry(bw, bh, bd), bookMat);
      const bx = -innerW / 2 + 0.02 + (b / bookCount) * (innerW - 0.04);
      book.position.set(bx, shelfBottom + bh / 2, 0.02);
      group.add(book);
    }
  }

  if (isBirch) {
    const rail = new THREE.Mesh(
      new THREE.BoxGeometry(w * 0.44, h - 0.08, 0.075),
      woodMat
    );
    rail.position.set(-w * 0.24, h / 2, d / 2 + 0.038);
    group.add(rail);
  }

  enableShadows(group);
  return group;
}

function buildBeanbagOrSofa3D(product: Product): THREE.Group {
  const group = new THREE.Group();
  const w = product.widthCm / 100;
  const d = product.depthCm / 100;
  const h = product.heightCm / 100;

  if (product.id === 'prod-modular-floor-sofa') {
    const boucleTex = createFabricTexture('sofa-oatmeal', '#EAE2D7', '#D3C7B8', 4);
    const fabricMat = new THREE.MeshStandardMaterial({
      map: boucleTex,
      roughness: 0.94,
    });

    // Twin plush beveled cloud seat cushions
    const seatGeo = createRoundedBoxGeo(w * 0.44, h * 0.42, d * 0.86, 0.08);
    const seatL = new THREE.Mesh(seatGeo, fabricMat);
    seatL.position.set(-w * 0.22, h * 0.22, 0.05);
    const seatR = new THREE.Mesh(seatGeo, fabricMat);
    seatR.position.set(w * 0.22, h * 0.22, 0.05);
    group.add(seatL, seatR);

    // Twin beveled cloud backrest cushions
    const backGeo = createRoundedBoxGeo(w * 0.42, h * 0.62, d * 0.3, 0.09);
    const backL = new THREE.Mesh(backGeo, fabricMat);
    backL.position.set(-w * 0.22, h * 0.62, -d * 0.32);
    backL.rotation.x = -0.14;
    const backR = new THREE.Mesh(backGeo, fabricMat);
    backR.position.set(w * 0.22, h * 0.62, -d * 0.32);
    backR.rotation.x = -0.14;
    group.add(backL, backR);

    // Rounded cloud armrests
    const armGeo = createRoundedBoxGeo(0.2, h * 0.56, d * 0.86, 0.075);
    const armL = new THREE.Mesh(armGeo, fabricMat);
    armL.position.set(-w / 2 + 0.1, h * 0.36, 0.02);
    const armR = new THREE.Mesh(armGeo, fabricMat);
    armR.position.set(w / 2 - 0.1, h * 0.36, 0.02);
    group.add(armL, armR);

    // Sculpted throw pillows
    const p1 = new THREE.Mesh(
      createRoundedBoxGeo(0.28, 0.26, 0.11, 0.05),
      new THREE.MeshStandardMaterial({ color: 0x8ea18d, roughness: 0.92 })
    );
    p1.position.set(-w * 0.28, h * 0.54, -d * 0.12);
    p1.rotation.set(-0.18, 0.22, -0.1);
    const p2 = new THREE.Mesh(
      createRoundedBoxGeo(0.26, 0.24, 0.11, 0.05),
      new THREE.MeshStandardMaterial({ color: 0xd6b694, roughness: 0.92 })
    );
    p2.position.set(w * 0.28, h * 0.53, -d * 0.12);
    p2.rotation.set(-0.16, -0.22, 0.08);
    group.add(p1, p2);
  } else if (product.id === 'prod-beanbag-beige') {
    const boucleTex = createFabricTexture('bean-boucle', '#ECE1D3', '#D4C5B2', 4);
    const boucleMat = new THREE.MeshStandardMaterial({
      map: boucleTex,
      roughness: 0.96,
    });
    const base = new THREE.Mesh(
      new THREE.SphereGeometry(w * 0.52, 28, 20),
      boucleMat
    );
    base.scale.set(1.0, 0.72, 1.05);
    base.position.set(0, h * 0.42, 0);
    const top = new THREE.Mesh(
      new THREE.SphereGeometry(w * 0.34, 24, 18),
      boucleMat
    );
    top.scale.set(0.95, 1.0, 0.85);
    top.position.set(0, h * 0.68, -d * 0.16);
    group.add(base, top);
  } else {
    // Sculpted ribbed olive corduroy reclining beanbag chair (for full 360° 3D view)
    const cordTex = createFabricTexture('corduroy-olive', '#6F7F66', '#4E5C47', 6);
    const oliveMat = new THREE.MeshStandardMaterial({
      map: cordTex,
      bumpMap: cordTex,
      bumpScale: 0.015,
      roughness: 0.95,
    });

    const seat = new THREE.Mesh(
      createRoundedBoxGeo(w * 0.82, h * 0.46, d * 0.84, 0.11),
      oliveMat
    );
    seat.position.set(0, h * 0.23, 0.04);
    group.add(seat);

    const back = new THREE.Mesh(
      createRoundedBoxGeo(w * 0.8, h * 0.72, d * 0.32, 0.12),
      oliveMat
    );
    back.position.set(0, h * 0.61, -d * 0.26);
    back.rotation.x = -0.24;
    group.add(back);

    const armGeo = createRoundedBoxGeo(w * 0.22, h * 0.54, d * 0.74, 0.08);
    const armL = new THREE.Mesh(armGeo, oliveMat);
    armL.position.set(-w * 0.38, h * 0.34, -0.02);
    const armR = new THREE.Mesh(armGeo, oliveMat);
    armR.position.set(w * 0.38, h * 0.34, -0.02);
    group.add(armL, armR);
  }

  enableShadows(group);
  return group;
}

function buildTable3D(product: Product): THREE.Group {
  const group = new THREE.Group();
  const radius = product.widthCm / 200;
  const h = product.heightCm / 100;

  if (product.id === 'prod-side-table-white') {
    const topMat = new THREE.MeshStandardMaterial({
      color: 0xf9fafb,
      roughness: 0.24,
      metalness: 0.06,
    });
    const chromeMat = new THREE.MeshStandardMaterial({
      color: 0xd8dee4,
      roughness: 0.14,
      metalness: 0.92,
    });

    const top = new THREE.Mesh(
      new THREE.CylinderGeometry(radius, radius * 0.98, 0.028, 36),
      topMat
    );
    top.position.set(0, h - 0.014, 0);
    group.add(top);

    for (let i = 0; i < 3; i++) {
      const ang = (i * Math.PI * 2) / 3;
      const leg = new THREE.Mesh(
        new THREE.CylinderGeometry(0.012, 0.012, h - 0.02, 12),
        chromeMat
      );
      leg.position.set(
        Math.cos(ang) * radius * 0.68,
        (h - 0.02) / 2,
        Math.sin(ang) * radius * 0.68
      );
      group.add(leg);
    }
    const baseRing = new THREE.Mesh(
      new THREE.TorusGeometry(radius * 0.68, 0.011, 12, 32),
      chromeMat
    );
    baseRing.rotation.x = Math.PI / 2;
    baseRing.position.y = 0.02;
    group.add(baseRing);
  } else {
    const oakTex = createWoodGrainTexture('oak-table', '#CB9A65', '#9C6D3D', '#E2BC8E');
    const oakMat = new THREE.MeshStandardMaterial({
      map: oakTex,
      roughness: 0.48,
      metalness: 0.04,
    });
    const legMat = new THREE.MeshStandardMaterial({
      map: oakTex,
      color: 0xd8c0a8,
      roughness: 0.58,
    });

    const top = new THREE.Mesh(
      new THREE.CylinderGeometry(radius, radius * 0.96, 0.032, 42),
      oakMat
    );
    top.position.set(0, h - 0.016, 0);
    group.add(top);

    for (let i = 0; i < 4; i++) {
      const ang = (i * Math.PI) / 2 + Math.PI / 4;
      const leg = new THREE.Mesh(
        new THREE.CylinderGeometry(0.022, 0.014, h, 14),
        legMat
      );
      leg.position.set(
        Math.cos(ang) * radius * 0.62,
        h / 2 - 0.01,
        Math.sin(ang) * radius * 0.62
      );
      leg.rotation.z = -Math.cos(ang) * 0.16;
      leg.rotation.x = Math.sin(ang) * 0.16;
      group.add(leg);
    }

    const mug = new THREE.Mesh(
      new THREE.CylinderGeometry(0.04, 0.036, 0.08, 18),
      new THREE.MeshStandardMaterial({ color: 0xfaf8f4, roughness: 0.25 })
    );
    mug.position.set(radius * 0.34, h + 0.04, 0.05);
    group.add(mug);
  }

  enableShadows(group);
  return group;
}

function buildLighting3D(product: Product, isPhotoreal: boolean): THREE.Group {
  const group = new THREE.Group();
  const h = product.heightCm / 100;

  if (product.id.includes('floor') || h > 0.9) {
    const brassMat = new THREE.MeshStandardMaterial({
      color: 0xd0b074,
      roughness: 0.28,
      metalness: 0.78,
    });
    const base = new THREE.Mesh(
      new THREE.CylinderGeometry(0.16, 0.17, 0.03, 28),
      brassMat
    );
    base.position.y = 0.015;
    const pole = new THREE.Mesh(
      new THREE.CylinderGeometry(0.014, 0.016, h - 0.22, 14),
      brassMat
    );
    pole.position.y = (h - 0.22) / 2;

    const shadeTex = createFabricTexture('linen-shade', '#FBF2DD', '#DFC89C', 5);
    const shade = new THREE.Mesh(
      new THREE.CylinderGeometry(0.15, 0.22, 0.28, 28),
      new THREE.MeshStandardMaterial({
        map: shadeTex,
        emissive: 0xffc670,
        emissiveIntensity: isPhotoreal ? 0.85 : 0.42,
        roughness: 0.85,
      })
    );
    shade.position.y = h - 0.14;
    group.add(base, pole, shade);

    const bulb = new THREE.PointLight(0xffcf86, isPhotoreal ? 2.4 : 0.85, 3.2);
    bulb.position.set(0, h - 0.16, 0);
    group.add(bulb);
  } else {
    const pts = [
      new THREE.Vector2(0.0, 0.0),
      new THREE.Vector2(0.085, 0.0),
      new THREE.Vector2(0.055, h * 0.38),
      new THREE.Vector2(0.062, h * 0.56),
      new THREE.Vector2(0.155, h * 0.62),
      new THREE.Vector2(0.15, h * 0.78),
      new THREE.Vector2(0.095, h * 0.94),
      new THREE.Vector2(0.0, h),
    ];
    const lampGeo = new THREE.LatheGeometry(pts, 32);
    const glassMat = new THREE.MeshPhysicalMaterial({
      color: 0xf6c478,
      emissive: 0xffae42,
      emissiveIntensity: isPhotoreal ? 0.92 : 0.48,
      roughness: 0.22,
      clearcoat: 0.8,
      clearcoatRoughness: 0.15,
    });
    const lampMesh = new THREE.Mesh(lampGeo, glassMat);
    group.add(lampMesh);

    const glow = new THREE.PointLight(0xffbd66, isPhotoreal ? 2.2 : 0.8, 2.6);
    glow.position.set(0, h * 0.68, 0);
    group.add(glow);
  }

  enableShadows(group, true, true);
  return group;
}

function buildRug3D(product: Product): THREE.Group {
  const group = new THREE.Group();
  const w = product.widthCm / 100;
  const d = product.depthCm / 100;

  // Map the ACTUAL real rug photograph onto the flat 3D floor rug!
  const loader = new THREE.TextureLoader();
  const realRugTex = product.imageUrl.endsWith('.png')
    ? loader.load(product.imageUrl)
    : product.id === 'prod-jute-rug'
      ? createJuteRugTexture()
      : createCreamRugTexture();
  realRugTex.colorSpace = THREE.SRGBColorSpace;
  realRugTex.anisotropy = 8;

  const rug = new THREE.Mesh(
    new THREE.PlaneGeometry(w, d),
    new THREE.MeshStandardMaterial({
      map: realRugTex,
      roughness: 0.94,
    })
  );
  rug.rotation.x = -Math.PI / 2;
  rug.position.y = 0.004;
  group.add(rug);

  enableShadows(group, false, true);
  return group;
}

/**
 * Checks whether this product has a genuine photorealistic PNG/uploaded cutout
 * that renders as an actual 3D-grounded real product photograph in Real-Photo AR mode.
 * (Rugs are always flat 3D floor meshes textured with their real rug photo!)
 */
function hasRealPhotoCutout(product: Product): boolean {
  if (product.category === 'rug') return false;
  if (product.isCustom && product.imageUrl.startsWith('data:')) return true;
  return product.imageUrl.endsWith('.png');
}

export function buildFurniture3DMesh(
  product: Product,
  isPhotoreal: boolean,
  preferRealPhotoCard = false
): THREE.Group {
  // In Real-Photo AR mode (front eye-level view), render genuine studio PNG cutouts
  // and user-uploaded store photos as 3D-grounded photorealistic product surfaces with real shadows!
  if (preferRealPhotoCard && hasRealPhotoCutout(product)) {
    return buildPhotorealProductCard3D(product, isPhotoreal);
  }

  if (product.isCustom && product.imageUrl.startsWith('data:')) {
    return buildPhotorealProductCard3D(product, isPhotoreal);
  }

  switch (product.category) {
    case 'bookshelf':
      return buildBookshelf3D(product);
    case 'sofa':
      return buildBeanbagOrSofa3D(product);
    case 'table':
      return buildTable3D(product);
    case 'lighting':
      return buildLighting3D(product, isPhotoreal);
    case 'rug':
      return buildRug3D(product);
    default:
      return buildTable3D(product);
  }
}
