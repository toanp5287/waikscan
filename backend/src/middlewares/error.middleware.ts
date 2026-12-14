import { NextFunction, Request, Response } from 'express';
import { MulterError } from 'multer';
import { ZodError } from 'zod';
import { AppError } from '../utils/appError';

interface ErrorResponse {
  success: false;
  message: string;
  code?: string;
}

export function errorMiddleware(
  err: unknown,
  _req: Request,
  res: Response<ErrorResponse>,
  _next: NextFunction
): void {
  if (err instanceof AppError) {
    res.status(err.statusCode).json({
      success: false,
      message: err.message,
      ...(err.code ? { code: err.code } : {}),
    });
    return;
  }

  if (err instanceof ZodError) {
    const firstIssue = err.issues[0];
    const message = firstIssue?.message || 'Dữ liệu đầu vào không hợp lệ.';
    res.status(400).json({
      success: false,
      message,
    });
    return;
  }

  if (err instanceof MulterError) {
    if (err.code === 'LIMIT_FILE_SIZE') {
      res.status(400).json({
        success: false,
        message: 'Ảnh tải lên vượt quá dung lượng tối đa 15MB.',
      });
      return;
    }
    res.status(400).json({
      success: false,
      message: 'Lỗi tải ảnh lên. Vui lòng thử lại với ảnh hợp lệ.',
    });
    return;
  }

  console.error('[Server Error]', err);
  res.status(500).json({
    success: false,
    message: 'Đã có lỗi xảy ra trên hệ thống. Vui lòng thử lại sau.',
  });
}
