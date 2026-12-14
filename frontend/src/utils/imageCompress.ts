import { IMAGE_CONFIG } from '../constants/config';

const UPLOAD_MAX_WIDTH_PX = 1280;
const UPLOAD_JPEG_QUALITY = 0.85;

type DrawableImageSource = HTMLImageElement | ImageBitmap;

interface LoadedDrawableImage {
  source: DrawableImageSource;
  width: number;
  height: number;
  cleanup: () => void;
}

function loadViaHtmlImage(file: File): Promise<LoadedDrawableImage> {
  return new Promise((resolve, reject) => {
    const objectUrl = URL.createObjectURL(file);
    const img = new Image();

    img.onload = () => {
      const width = Math.max(1, img.naturalWidth || img.width);
      const height = Math.max(1, img.naturalHeight || img.height);
      resolve({
        source: img,
        width,
        height,
        cleanup: () => URL.revokeObjectURL(objectUrl),
      });
    };

    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      reject(new Error('Không thể đọc file ảnh đã chọn.'));
    };

    img.src = objectUrl;
  });
}

async function loadDrawableImage(file: File): Promise<LoadedDrawableImage> {
  try {
    return await loadViaHtmlImage(file);
  } catch (htmlImgError) {
    if (typeof createImageBitmap === 'function') {
      try {
        const bitmap = await createImageBitmap(file);
        return {
          source: bitmap,
          width: Math.max(1, bitmap.width),
          height: Math.max(1, bitmap.height),
          cleanup: () => bitmap.close(),
        };
      } catch {
        // Fallback thất bại, ném lỗi gốc
      }
    }
    throw htmlImgError;
  }
}

function canvasToBlob(
  canvas: HTMLCanvasElement,
  mimeType: string,
  quality: number
): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (!blob) {
          reject(new Error('Không thể nén ảnh trên trình duyệt này.'));
          return;
        }
        resolve(blob);
      },
      mimeType,
      quality
    );
  });
}

export interface PreparedScanImages {
  originalFile: File;
  aiFile: File;
}

function isHeicFile(file: File): boolean {
  const type = file.type.toLowerCase();
  return (
    type === 'image/heic' ||
    type === 'image/heif' ||
    /\.(heic|heif)$/i.test(file.name)
  );
}

export function validateImageFile(file: File): void {
  const allowed: readonly string[] = IMAGE_CONFIG.ALLOWED_TYPES;
  if (file.type && !allowed.includes(file.type) && !isHeicFile(file)) {
    throw new Error('Chỉ hỗ trợ ảnh định dạng JPG, PNG, WebP hoặc HEIC.');
  }
  if (file.size > IMAGE_CONFIG.MAX_ORIGINAL_UPLOAD_BYTES) {
    throw new Error('Ảnh quá lớn, vui lòng chọn ảnh dưới 15MB.');
  }
}

async function renderImageToJpegFile(
  source: DrawableImageSource,
  width: number,
  height: number,
  quality: number,
  fileName: string,
  filter?: string
): Promise<File> {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;

  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Trình duyệt không hỗ trợ xử lý ảnh.');
  }

  ctx.fillStyle = '#000000';
  ctx.fillRect(0, 0, width, height);
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  if (filter) {
    ctx.filter = filter;
  }
  ctx.drawImage(source, 0, 0, width, height);

  const blob = await canvasToBlob(canvas, 'image/jpeg', quality);
  return new File([blob], fileName, {
    type: 'image/jpeg',
    lastModified: Date.now(),
  });
}

export async function prepareDualScanImages(
  rawFile: File
): Promise<PreparedScanImages> {
  validateImageFile(rawFile);

  let loaded: LoadedDrawableImage;
  try {
    loaded = await loadDrawableImage(rawFile);
  } catch (error) {
    if (isHeicFile(rawFile)) {
      return { originalFile: rawFile, aiFile: rawFile };
    }
    throw error;
  }

  try {
    const baseName = rawFile.name.replace(/\.[^.]+$/, '') || 'walkscan';
    const { source, width: naturalWidth, height: naturalHeight } = loaded;

    // 1. Luôn vẽ lại qua HTML5 Canvas (resize chiều ngang tối đa 1280px, chất lượng 0.85)
    // Xuất định dạng image/jpeg để loại bỏ hoàn toàn lỗi .HEIC của iPhone và tối ưu tốc độ tải ảnh
    const uploadScale =
      naturalWidth > UPLOAD_MAX_WIDTH_PX
        ? UPLOAD_MAX_WIDTH_PX / naturalWidth
        : 1;
    const uploadWidth = Math.max(1, Math.round(naturalWidth * uploadScale));
    const uploadHeight = Math.max(1, Math.round(naturalHeight * uploadScale));

    const originalPromise = renderImageToJpegFile(
      source,
      uploadWidth,
      uploadHeight,
      UPLOAD_JPEG_QUALITY,
      `${baseName}.jpg`
    );

    // 2. Tạo bản sao nhẹ tối ưu đọc LED 7 thanh cho AI (max 1024px, tăng tương phản tách LED đỏ)
    const LED_ENHANCE_FILTER = 'contrast(1.25) brightness(0.95)';
    const longestEdge = Math.max(naturalWidth, naturalHeight);
    const aiScale =
      longestEdge > IMAGE_CONFIG.AI_MAX_DIMENSION_PX
        ? IMAGE_CONFIG.AI_MAX_DIMENSION_PX / longestEdge
        : 1;
    const aiWidth = Math.max(1, Math.round(naturalWidth * aiScale));
    const aiHeight = Math.max(1, Math.round(naturalHeight * aiScale));

    const aiPromise = (async (): Promise<File> => {
      let quality = IMAGE_CONFIG.AI_QUALITY;
      let file = await renderImageToJpegFile(
        source,
        aiWidth,
        aiHeight,
        quality,
        `${baseName}_ai.jpg`,
        LED_ENHANCE_FILTER
      );

      while (
        file.size > IMAGE_CONFIG.AI_TARGET_BYTES &&
        quality > IMAGE_CONFIG.AI_MIN_QUALITY
      ) {
        quality = Math.max(IMAGE_CONFIG.AI_MIN_QUALITY, quality - 0.06);
        file = await renderImageToJpegFile(
          source,
          aiWidth,
          aiHeight,
          quality,
          `${baseName}_ai.jpg`,
          LED_ENHANCE_FILTER
        );
      }

      return file;
    })();

    const [originalFile, aiFile] = await Promise.all([
      originalPromise,
      aiPromise,
    ]);

    return { originalFile, aiFile };
  } finally {
    loaded.cleanup();
  }
}

export async function compressWorkoutImage(
  file: File,
  maxWidth = UPLOAD_MAX_WIDTH_PX,
  quality = UPLOAD_JPEG_QUALITY
): Promise<File> {
  validateImageFile(file);

  let loaded: LoadedDrawableImage;
  try {
    loaded = await loadDrawableImage(file);
  } catch (error) {
    if (isHeicFile(file) && file.size <= IMAGE_CONFIG.MAX_UPLOAD_BYTES) {
      return file;
    }
    throw error;
  }

  try {
    const scale = loaded.width > maxWidth ? maxWidth / loaded.width : 1;
    const width = Math.max(1, Math.round(loaded.width * scale));
    const height = Math.max(1, Math.round(loaded.height * scale));
    const baseName = file.name.replace(/\.[^.]+$/, '') || 'walkscan';

    let currentQuality = quality;
    let compressed = await renderImageToJpegFile(
      loaded.source,
      width,
      height,
      currentQuality,
      `${baseName}.jpg`
    );

    while (
      compressed.size > IMAGE_CONFIG.TARGET_COMPRESSED_BYTES &&
      currentQuality > IMAGE_CONFIG.MIN_QUALITY
    ) {
      currentQuality = Math.max(IMAGE_CONFIG.MIN_QUALITY, currentQuality - 0.1);
      compressed = await renderImageToJpegFile(
        loaded.source,
        width,
        height,
        currentQuality,
        `${baseName}.jpg`
      );
    }

    return compressed;
  } finally {
    loaded.cleanup();
  }
}

export const compressImage = compressWorkoutImage;
