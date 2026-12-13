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

export function validateImageFile(file: File): void {
  const allowed: readonly string[] = IMAGE_CONFIG.ALLOWED_TYPES;
  if (file.type && !allowed.includes(file.type)) {
    throw new Error('Chỉ hỗ trợ ảnh định dạng JPG, PNG, WebP hoặc HEIC.');
  }
  if (file.size > IMAGE_CONFIG.MAX_UPLOAD_BYTES * 3) {
    throw new Error('Ảnh quá lớn, vui lòng chọn ảnh dưới 15MB.');
  }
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
