/**
 * Browser-side fast studio background remover (border BFS floodfill + edge feathering)
 * with safe fallback when a real photo does not have a uniform studio background.
 */
export async function removeBackgroundToCutout(
  file: File,
  tolerance = 38
): Promise<string> {
  const objectUrl = URL.createObjectURL(file);
  let img: HTMLImageElement;
  try {
    img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error('이미지 디코딩에 실패했어요.'));
      el.src = objectUrl;
    });
  } finally {
    URL.revokeObjectURL(objectUrl);
  }

  const maxDim = 640;
  const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
  const w = Math.max(1, Math.round(img.width * scale));
  const h = Math.max(1, Math.round(img.height * scale));

  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  if (!ctx) return '';

  ctx.drawImage(img, 0, 0, w, h);
  const originalDataUrl = canvas.toDataURL('image/png');
  const imageData = ctx.getImageData(0, 0, w, h);
  const data = imageData.data;

  // Check if the image already has transparency (e.g. PNG cutout uploaded directly)
  let transparentCount = 0;
  for (let i = 3; i < data.length; i += 4) {
    if (data[i] < 240) transparentCount++;
  }
  if (transparentCount > (w * h) * 0.05) {
    return originalDataUrl;
  }

  // Sample average corner background RGB
  const samplePoints = [
    [1, 1],
    [w - 2, 1],
    [1, h - 2],
    [w - 2, h - 2],
  ];
  let sumR = 0;
  let sumG = 0;
  let sumB = 0;
  for (const [sx, sy] of samplePoints) {
    const idx = (sy * w + sx) * 4;
    sumR += data[idx];
    sumG += data[idx + 1];
    sumB += data[idx + 2];
  }
  const bgR = sumR / samplePoints.length;
  const bgG = sumG / samplePoints.length;
  const bgB = sumB / samplePoints.length;

  // Check corner color consistency; if corners vary wildly (non-studio photo), keep intact cleanly
  let maxCornerSpread = 0;
  for (const [sx, sy] of samplePoints) {
    const idx = (sy * w + sx) * 4;
    const d = Math.hypot(data[idx] - bgR, data[idx + 1] - bgG, data[idx + 2] - bgB);
    if (d > maxCornerSpread) maxCornerSpread = d;
  }
  if (maxCornerSpread > 75) {
    return originalDataUrl;
  }

  const dist = (idx: number) =>
    Math.hypot(data[idx] - bgR, data[idx + 1] - bgG, data[idx + 2] - bgB);

  const total = w * h;
  const isBg = new Uint8Array(total);
  const queue = new Int32Array(total);
  let head = 0;
  let tail = 0;

  const enqueue = (x: number, y: number) => {
    const p = y * w + x;
    if (isBg[p]) return;
    if (dist(p * 4) <= tolerance) {
      isBg[p] = 1;
      queue[tail++] = p;
    }
  };

  for (let x = 0; x < w; x++) {
    enqueue(x, 0);
    enqueue(x, h - 1);
  }
  for (let y = 0; y < h; y++) {
    enqueue(0, y);
    enqueue(w - 1, y);
  }

  while (head < tail) {
    const curr = queue[head++];
    const cx = curr % w;
    const cy = Math.floor(curr / w);
    if (cx > 0) enqueue(cx - 1, cy);
    if (cx + 1 < w) enqueue(cx + 1, cy);
    if (cy > 0) enqueue(cx, cy - 1);
    if (cy + 1 < h) enqueue(cx, cy + 1);
  }

  // Safety guard: if floodfill erased >88% of image, fallback to original image
  if (tail > total * 0.88) {
    return originalDataUrl;
  }

  let minX = w;
  let minY = h;
  let maxX = 0;
  let maxY = 0;

  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const p = y * w + x;
      const idx = p * 4;
      if (isBg[p]) {
        data[idx + 3] = 0;
      } else {
        const touchesBg =
          (x > 0 && isBg[p - 1]) ||
          (x + 1 < w && isBg[p + 1]) ||
          (y > 0 && isBg[p - w]) ||
          (y + 1 < h && isBg[p + w]);
        if (touchesBg) {
          const d = dist(idx);
          const factor = Math.max(
            0,
            Math.min(1, (d - tolerance * 0.7) / (tolerance * 0.8))
          );
          data[idx + 3] = Math.round(data[idx + 3] * factor);
        }
        if (data[idx + 3] > 20) {
          if (x < minX) minX = x;
          if (x > maxX) maxX = x;
          if (y < minY) minY = y;
          if (y > maxY) maxY = y;
        }
      }
    }
  }

  ctx.putImageData(imageData, 0, 0);

  if (minX >= maxX || minY >= maxY) {
    return originalDataUrl;
  }

  const pad = 4;
  const cx = Math.max(0, minX - pad);
  const cy = Math.max(0, minY - pad);
  const cw = Math.min(w - cx, maxX - minX + 1 + pad * 2);
  const ch = Math.min(h - cy, maxY - minY + 1 + pad * 2);

  const out = document.createElement('canvas');
  out.width = cw;
  out.height = ch;
  const outCtx = out.getContext('2d');
  if (!outCtx) return originalDataUrl;
  outCtx.drawImage(canvas, cx, cy, cw, ch, 0, 0, cw, ch);
  return out.toDataURL('image/png');
}
