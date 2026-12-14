import { NextFunction, Request, Response } from 'express';
import { z } from 'zod';
import {
  analyzeAndCreateScan,
  createScan,
  deleteScan,
  getUserScans,
  updateScan,
  uploadOriginalScanImage,
} from '../services/scan.service';
import { AppError } from '../utils/appError';

const createScanBodySchema = z.object({
  note: z.string().max(500, 'Ghi chú tối đa 500 ký tự.').optional(),
});

const uploadOriginalBodySchema = z.object({
  scanId: z.string().min(1, 'Thiếu mã bản ghi quét ảnh.'),
});

const getScansQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
  date: z
    .string()
    .trim()
    .regex(/^\d{4}-\d{2}-\d{2}$/, 'Ngày không hợp lệ (định dạng YYYY-MM-DD).')
    .optional(),
});

const scanIdParamSchema = z.object({
  id: z.string().min(1, 'Thiếu mã bản ghi quét ảnh.'),
});

const updateScanBodySchema = z
  .object({
    calories: z
      .number()
      .min(0, 'Số calo không được âm.')
      .max(10000, 'Số calo không hợp lệ.')
      .optional(),
    durationMinutes: z
      .number()
      .min(0, 'Thời gian tập không được âm.')
      .max(1440, 'Thời gian tập không hợp lệ.')
      .nullable()
      .optional(),
    distanceKm: z
      .number()
      .min(0, 'Quãng đường không được âm.')
      .max(500, 'Quãng đường không hợp lệ.')
      .nullable()
      .optional(),
    note: z.string().max(500, 'Ghi chú tối đa 500 ký tự.').nullable().optional(),
  })
  .refine(
    (data) =>
      data.calories !== undefined ||
      data.durationMinutes !== undefined ||
      data.distanceKm !== undefined ||
      data.note !== undefined,
    { message: 'Vui lòng cung cấp ít nhất một trường cần cập nhật.' }
  );

export async function analyzeScanHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    if (!req.userId) {
      throw new AppError('Vui lòng đăng nhập để tiếp tục.', 401);
    }

    if (!req.file) {
      throw new AppError('Vui lòng tải lên một ảnh màn hình máy chạy bộ.', 400);
    }

    const { note } = createScanBodySchema.parse(req.body ?? {});
    const result = await analyzeAndCreateScan(req.userId, req.file, note);

    res.status(201).json({
      success: true,
      message: 'Phân tích AI và lưu kết quả tập luyện thành công.',
      data: result,
    });
  } catch (error: unknown) {
    next(error);
  }
}

export async function uploadOriginalScanImageHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    if (!req.userId) {
      throw new AppError('Vui lòng đăng nhập để tiếp tục.', 401);
    }

    if (!req.file) {
      throw new AppError('Vui lòng cung cấp ảnh gốc để lưu lên Google Drive.', 400);
    }

    const { scanId } = uploadOriginalBodySchema.parse(req.body ?? {});
    const updated = await uploadOriginalScanImage(req.userId, scanId, req.file);

    res.status(200).json({
      success: true,
      message: 'Đã lưu ảnh gốc chất lượng cao lên Google Drive.',
      data: updated,
    });
  } catch (error: unknown) {
    next(error);
  }
}

export async function createScanHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    if (!req.userId) {
      throw new AppError('Vui lòng đăng nhập để tiếp tục.', 401);
    }

    if (!req.file) {
      throw new AppError('Vui lòng tải lên một ảnh màn hình máy chạy bộ.', 400);
    }

    const { note } = createScanBodySchema.parse(req.body ?? {});
    const result = await createScan(req.userId, req.file, note);

    res.status(201).json({
      success: true,
      message: 'Quét ảnh và lưu kết quả tập luyện thành công.',
      data: result,
    });
  } catch (error: unknown) {
    next(error);
  }
}

export async function getScansHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    if (!req.userId) {
      throw new AppError('Vui lòng đăng nhập để tiếp tục.', 401);
    }

    const query = getScansQuerySchema.parse(req.query);
    const result = await getUserScans(req.userId, query);

    res.status(200).json({
      success: true,
      message: 'Lấy lịch sử quét ảnh thành công.',
      data: result,
    });
  } catch (error: unknown) {
    next(error);
  }
}

export async function updateScanHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    if (!req.userId) {
      throw new AppError('Vui lòng đăng nhập để tiếp tục.', 401);
    }

    const { id } = scanIdParamSchema.parse(req.params);
    const body = updateScanBodySchema.parse(req.body);
    const updated = await updateScan(req.userId, id, body);

    res.status(200).json({
      success: true,
      message: 'Cập nhật kết quả tập luyện thành công.',
      data: updated,
    });
  } catch (error: unknown) {
    next(error);
  }
}

export async function deleteScanHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    if (!req.userId) {
      throw new AppError('Vui lòng đăng nhập để tiếp tục.', 401);
    }

    const { id } = scanIdParamSchema.parse(req.params);
    const deleted = await deleteScan(req.userId, id);

    res.status(200).json({
      success: true,
      message: 'Xóa bản ghi quét ảnh thành công.',
      data: deleted,
    });
  } catch (error: unknown) {
    next(error);
  }
}
