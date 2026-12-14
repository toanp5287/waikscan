import { IMAGE_CONFIG } from '../constants/config';

function loadImageElement(file: File): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const objectUrl = URL.createObjectURL(file);
    const img = new Image();

    img.onload = () => {
      URL.revokeObjectURL(objectUrl);
      resolve(img);
    };

    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      reject(new Error('Không thể đọc file ảnh đã chọn.'));
    };

    img.src = objectUrl;
  });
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
  image: HTMLImageElement,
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

  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  if (filter) {
    ctx.filter = filter;
  }
  ctx.drawImage(image, 0, 0, width, height);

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

  let image: HTMLImageElement;
  try {
    image = await loadImageElement(rawFile);
  } catch (error) {
    if (isHeicFile(rawFile)) {
      return { originalFile: rawFile, aiFile: rawFile };
    }
    throw error;
  }

  const baseName = rawFile.name.replace(/\.[^.]+$/, '') || 'walkscan';
  const naturalWidth = Math.max(1, image.naturalWidth || image.width);
  const naturalHeight = Math.max(1, image.naturalHeight || image.height);

  // 1. Giữ nguyên độ phân giải gốc cho Google Drive:
  // Chuyển sang JPEG (quality 0.92) nếu là HEIC/định dạng khác hoặc ảnh > 3MB để tránh lỗi định dạng và timeout 4G
  const needsOriginalJpegConversion =
    isHeicFile(rawFile) ||
    rawFile.type !== 'image/jpeg' ||
    rawFile.size > IMAGE_CONFIG.ORIGINAL_TARGET_BYTES;

  const originalPromise: Promise<File> = needsOriginalJpegConversion
    ? renderImageToJpegFile(
        image,
        naturalWidth,
        naturalHeight,
        IMAGE_CONFIG.ORIGINAL_JPEG_QUALITY,
        `${baseName}.jpg`
      )
    : Promise.resolve(rawFile);

  // 2. Tạo bản sao nhẹ tối ưu đọc LED 7 thanh cho AI (max 1024px, quality 0.82, tăng tương phản tách LED đỏ)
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
      image,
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
        image,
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
}

export async function compressWorkoutImage(
  file: File,
  maxDimension = IMAGE_CONFIG.MAX_DIMENSION_PX,
  quality = IMAGE_CONFIG.INITIAL_QUALITY
): Promise<File> {
  validateImageFile(file);

  let image: HTMLImageElement;
  try {
    image = await loadImageElement(file);
  } catch (error) {
    if (
      file.type === 'image/heic' &&
      file.size <= IMAGE_CONFIG.MAX_UPLOAD_BYTES
    ) {
      return file;
    }
    throw error;
  }

  const longestEdge = Math.max(image.width, image.height);
  const scale = longestEdge > maxDimension ? maxDimension / longestEdge : 1;
  const width = Math.max(1, Math.round(image.width * scale));
  const height = Math.max(1, Math.round(image.height * scale));

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;

  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Trình duyệt không hỗ trợ xử lý nén ảnh.');
  }

  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(image, 0, 0, width, height);

  let currentQuality = quality;
  let blob = await canvasToBlob(canvas, 'image/jpeg', currentQuality);

  while (
    blob.size > IMAGE_CONFIG.TARGET_COMPRESSED_BYTES &&
    currentQuality > IMAGE_CONFIG.MIN_QUALITY
  ) {
    currentQuality = Math.max(IMAGE_CONFIG.MIN_QUALITY, currentQuality - 0.1);
    blob = await canvasToBlob(canvas, 'image/jpeg', currentQuality);
  }

  const baseName = file.name.replace(/\.[^.]+$/, '') || 'walkscan';
  return new File([blob], `${baseName}.jpg`, {
    type: 'image/jpeg',
    lastModified: Date.now(),
  });
}

export const compressImage = compressWorkoutImage;
