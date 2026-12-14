import multer, { FileFilterCallback } from 'multer';
import { Request } from 'express';
import { AppError } from '../utils/appError';

const ALLOWED_MIME_TYPES = new Set<string>([
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/heic',
  'image/heif',
]);

const MAX_AI_FILE_SIZE_BYTES = 5 * 1024 * 1024; // 5MB
const MAX_ORIGINAL_FILE_SIZE_BYTES = 15 * 1024 * 1024; // 15MB cho ảnh gốc chất lượng cao

const fileFilter = (
  _req: Request,
  file: Express.Multer.File,
  cb: FileFilterCallback
): void => {
  if (!ALLOWED_MIME_TYPES.has(file.mimetype)) {
    cb(
      new AppError(
        'Định dạng ảnh không được hỗ trợ. Chỉ chấp nhận JPG, PNG, WebP hoặc HEIC.',
        400
      )
    );
    return;
  }
  cb(null, true);
};

export const uploadMiddleware = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: MAX_AI_FILE_SIZE_BYTES,
    files: 1,
  },
  fileFilter,
});

export const uploadOriginalMiddleware = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: MAX_ORIGINAL_FILE_SIZE_BYTES,
    files: 1,
  },
  fileFilter,
});
