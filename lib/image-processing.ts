/**
 * Client-side image preparation for admin uploads.
 *
 * App icons are normalised to a 1:1 square (4:4) and cover images to a 16:9
 * banner before they are sent to storage, so the backend never stores images
 * whose aspect ratio disagrees with the slot they are rendered in. Transparent
 * padding around icons is trimmed so the artwork fills the square tile.
 *
 * Every function is best-effort: if the browser cannot decode or encode the
 * image, the original file is returned unchanged so uploads never get stuck.
 */

export type ImageUploadVariant = 'icon' | 'cover' | 'auto';

export interface PrepareImageOptions {
  variant?: ImageUploadVariant;
  /** Longest edge of the produced image. Defaults: icon 512, cover 1600, auto 1600. */
  maxDimension?: number;
  /** Encoder quality for lossy formats (0–1). */
  quality?: number;
}

const PROCESSABLE_EXTENSIONS = new Set(['jpg', 'jpeg', 'png', 'webp', 'avif', 'bmp']);

function extensionOf(name: string): string {
  const index = name.lastIndexOf('.');
  return index >= 0 ? name.slice(index + 1).toLowerCase() : '';
}

function shouldProcess(file: File): boolean {
  if (typeof document === 'undefined') return false;
  if (file.size <= 0) return false;
  // GIFs may be animated and SVGs are vector: keep them untouched.
  if (file.type === 'image/gif' || file.type === 'image/svg+xml') return false;
  if (file.type.startsWith('image/')) return true;
  return PROCESSABLE_EXTENSIONS.has(extensionOf(file.name));
}

interface LoadedImage {
  source: CanvasImageSource;
  width: number;
  height: number;
  release: () => void;
}

async function loadImage(file: File): Promise<LoadedImage | null> {
  if (typeof createImageBitmap === 'function') {
    try {
      const bitmap = await createImageBitmap(file);
      return {
        source: bitmap,
        width: bitmap.width,
        height: bitmap.height,
        release: () => bitmap.close(),
      };
    } catch {
      /* fall through to <img> decoding */
    }
  }

  const url = URL.createObjectURL(file);
  try {
    const img = new Image();
    img.decoding = 'async';
    img.src = url;
    await img.decode();
    return {
      source: img,
      width: img.naturalWidth || img.width,
      height: img.naturalHeight || img.height,
      release: () => URL.revokeObjectURL(url),
    };
  } catch {
    URL.revokeObjectURL(url);
    return null;
  }
}

interface Bounds {
  x: number;
  y: number;
  width: number;
  height: number;
}

/**
 * Detect transparent padding around the visible artwork. Returns null when the
 * image has no meaningful transparency (e.g. a JPEG or a flattened PNG).
 */
function findVisibleBounds(image: LoadedImage): Bounds | null {
  const { width, height } = image;
  const scanLimit = 640;
  const scale = Math.min(1, scanLimit / Math.max(width, height));
  const scanW = Math.max(1, Math.round(width * scale));
  const scanH = Math.max(1, Math.round(height * scale));

  const canvas = document.createElement('canvas');
  canvas.width = scanW;
  canvas.height = scanH;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) return null;
  ctx.drawImage(image.source, 0, 0, scanW, scanH);

  let data: Uint8ClampedArray;
  try {
    data = ctx.getImageData(0, 0, scanW, scanH).data;
  } catch {
    return null;
  }

  let minX = scanW;
  let minY = scanH;
  let maxX = -1;
  let maxY = -1;
  let hasTransparency = false;

  for (let y = 0; y < scanH; y += 1) {
    for (let x = 0; x < scanW; x += 1) {
      const alpha = data[(y * scanW + x) * 4 + 3];
      if (alpha < 250) hasTransparency = true;
      if (alpha > 12) {
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
      }
    }
  }

  if (!hasTransparency || maxX < minX || maxY < minY) return null;

  // Expand by one scan pixel so anti-aliased edges are preserved.
  minX = Math.max(0, minX - 1);
  minY = Math.max(0, minY - 1);
  maxX = Math.min(scanW - 1, maxX + 1);
  maxY = Math.min(scanH - 1, maxY + 1);

  return {
    x: minX / scale,
    y: minY / scale,
    width: (maxX - minX + 1) / scale,
    height: (maxY - minY + 1) / scale,
  };
}

function canvasToBlob(
  canvas: HTMLCanvasElement,
  type: string,
  quality: number
): Promise<Blob | null> {
  return new Promise((resolve) => {
    try {
      canvas.toBlob((blob) => resolve(blob), type, quality);
    } catch {
      resolve(null);
    }
  });
}

export async function prepareImageForUpload(
  file: File,
  options: PrepareImageOptions = {}
): Promise<File> {
  const variant = options.variant ?? 'auto';
  if (!shouldProcess(file)) return file;

  const loaded = await loadImage(file);
  if (!loaded || !loaded.width || !loaded.height) return file;

  const quality = options.quality ?? 0.92;
  const maxDimension =
    options.maxDimension ??
    (variant === 'icon' ? 512 : variant === 'cover' ? 1600 : 1600);

  try {
    const { width, height } = loaded;

    if (variant === 'auto') {
      const scale = Math.min(1, maxDimension / Math.max(width, height));
      if (scale >= 1) return file;

      const outW = Math.max(1, Math.round(width * scale));
      const outH = Math.max(1, Math.round(height * scale));
      const canvas = document.createElement('canvas');
      canvas.width = outW;
      canvas.height = outH;
      const ctx = canvas.getContext('2d');
      if (!ctx) return file;
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = 'high';
      ctx.drawImage(loaded.source, 0, 0, width, height, 0, 0, outW, outH);
      return (await encodeCanvas(canvas, file, quality)) ?? file;
    }

    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d');
    if (!ctx) return file;
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';

    if (variant === 'icon') {
      const bounds = findVisibleBounds(loaded);
      let sx = 0;
      let sy = 0;
      let sw = width;
      let sh = height;
      if (bounds) {
        sx = bounds.x;
        sy = bounds.y;
        sw = bounds.width;
        sh = bounds.height;
      }

      const outSize = Math.max(1, Math.round(Math.min(maxDimension, Math.max(sw, sh))));
      canvas.width = outSize;
      canvas.height = outSize;

      if (bounds) {
        // Trimmed transparent icon: fit inside the square without cropping artwork.
        const scale = Math.min(outSize / sw, outSize / sh);
        const dw = sw * scale;
        const dh = sh * scale;
        ctx.drawImage(loaded.source, sx, sy, sw, sh, (outSize - dw) / 2, (outSize - dh) / 2, dw, dh);
      } else {
        // Opaque icon: centre-crop to a square so the tile is always 4:4.
        const side = Math.min(sw, sh);
        const cx = (sw - side) / 2;
        const cy = (sh - side) / 2;
        ctx.drawImage(loaded.source, cx, cy, side, side, 0, 0, outSize, outSize);
      }

      return (await encodeCanvas(canvas, file, quality)) ?? file;
    }

    // Cover: centre-crop to a 16:9 banner.
    const targetRatio = 16 / 9;
    let cropW = width;
    let cropH = height;
    if (width / height > targetRatio) {
      cropW = height * targetRatio;
      cropH = height;
    } else {
      cropW = width;
      cropH = width / targetRatio;
    }
    const sx = (width - cropW) / 2;
    const sy = (height - cropH) / 2;
    const outW = Math.max(1, Math.round(Math.min(maxDimension, cropW)));
    const outH = Math.max(1, Math.round(outW / targetRatio));
    canvas.width = outW;
    canvas.height = outH;
    ctx.drawImage(loaded.source, sx, sy, cropW, cropH, 0, 0, outW, outH);
    return (await encodeCanvas(canvas, file, quality)) ?? file;
  } catch {
    return file;
  } finally {
    loaded.release();
  }
}

async function encodeCanvas(
  canvas: HTMLCanvasElement,
  original: File,
  quality: number
): Promise<File | null> {
  let blob = await canvasToBlob(canvas, 'image/webp', quality);
  if (!blob) blob = await canvasToBlob(canvas, 'image/png', quality);
  if (!blob) return null;

  const extension =
    blob.type === 'image/webp' ? 'webp' : blob.type === 'image/png' ? 'png' : 'jpg';
  const baseName = original.name.replace(/\.[^.]+$/, '') || 'image';
  return new File([blob], `${baseName}.${extension}`, { type: blob.type });
}
