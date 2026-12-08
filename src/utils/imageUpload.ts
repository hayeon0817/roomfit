/**
 * Reliably decodes & normalizes user-uploaded images (JPG, PNG, WebP, etc.)
 * into a crisp, lightweight data URL for instant display in Home, Konva 2D, and Three.js 3D.
 */
export async function loadNormalizedImageFile(
  file: File,
  maxDimension = 1600
): Promise<{ dataUrl: string; width: number; height: number }> {
  const isHeic =
    /\.heic$|\.heif$/i.test(file.name) ||
    file.type === 'image/heic' ||
    file.type === 'image/heif';

  const objectUrl = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () =>
        reject(
          new Error(
            isHeic
              ? '아이폰 HEIC 사진은 브라우저에서 바로 열 수 없어요. JPG 또는 PNG 파일로 올려주세요.'
              : '이미지 파일을 열 수 없어요. JPG, PNG, WebP 이미지를 선택해 주세요.'
          )
        );
      el.src = objectUrl;
    });

    const natW = img.naturalWidth || img.width;
    const natH = img.naturalHeight || img.height;
    const scale = Math.min(1, maxDimension / Math.max(natW, natH));
    const w = Math.max(1, Math.round(natW * scale));
    const h = Math.max(1, Math.round(natH * scale));

    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      throw new Error('브라우저 캔버스 처리에 실패했어요.');
    }
    ctx.drawImage(img, 0, 0, w, h);

    // Preserve alpha for PNG/WebP, compress photos cleanly as JPEG
    const keepAlpha =
      file.type === 'image/png' ||
      file.type === 'image/webp' ||
      /\.png$|\.webp$/i.test(file.name);
    const dataUrl = keepAlpha
      ? canvas.toDataURL('image/png')
      : canvas.toDataURL('image/jpeg', 0.9);

    return { dataUrl, width: w, height: h };
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}
