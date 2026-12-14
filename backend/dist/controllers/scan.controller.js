"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.analyzeScanHandler = analyzeScanHandler;
exports.uploadOriginalScanImageHandler = uploadOriginalScanImageHandler;
exports.createScanHandler = createScanHandler;
exports.getScansHandler = getScansHandler;
exports.updateScanHandler = updateScanHandler;
exports.deleteScanHandler = deleteScanHandler;
const zod_1 = require("zod");
const scan_service_1 = require("../services/scan.service");
const appError_1 = require("../utils/appError");
const createScanBodySchema = zod_1.z.object({
    note: zod_1.z.string().max(500, 'Ghi chú tối đa 500 ký tự.').optional(),
});
const uploadOriginalBodySchema = zod_1.z.object({
    scanId: zod_1.z.string().min(1, 'Thiếu mã bản ghi quét ảnh.'),
});
const getScansQuerySchema = zod_1.z.object({
    page: zod_1.z.coerce.number().int().min(1).default(1),
    limit: zod_1.z.coerce.number().int().min(1).max(100).default(20),
    date: zod_1.z
        .string()
        .trim()
        .regex(/^\d{4}-\d{2}-\d{2}$/, 'Ngày không hợp lệ (định dạng YYYY-MM-DD).')
        .optional(),
});
const scanIdParamSchema = zod_1.z.object({
    id: zod_1.z.string().min(1, 'Thiếu mã bản ghi quét ảnh.'),
});
const updateScanBodySchema = zod_1.z
    .object({
    calories: zod_1.z
        .number()
        .min(0, 'Số calo không được âm.')
        .max(10000, 'Số calo không hợp lệ.')
        .optional(),
    durationMinutes: zod_1.z
        .number()
        .min(0, 'Thời gian tập không được âm.')
        .max(1440, 'Thời gian tập không hợp lệ.')
        .nullable()
        .optional(),
    distanceKm: zod_1.z
        .number()
        .min(0, 'Quãng đường không được âm.')
        .max(500, 'Quãng đường không hợp lệ.')
        .nullable()
        .optional(),
    note: zod_1.z.string().max(500, 'Ghi chú tối đa 500 ký tự.').nullable().optional(),
})
    .refine((data) => data.calories !== undefined ||
    data.durationMinutes !== undefined ||
    data.distanceKm !== undefined ||
    data.note !== undefined, { message: 'Vui lòng cung cấp ít nhất một trường cần cập nhật.' });
async function analyzeScanHandler(req, res, next) {
    try {
        if (!req.userId) {
            throw new appError_1.AppError('Vui lòng đăng nhập để tiếp tục.', 401);
        }
        if (!req.file) {
            throw new appError_1.AppError('Vui lòng tải lên một ảnh màn hình máy chạy bộ.', 400);
        }
        const { note } = createScanBodySchema.parse(req.body ?? {});
        const result = await (0, scan_service_1.analyzeAndCreateScan)(req.userId, req.file, note);
        res.status(201).json({
            success: true,
            message: 'Phân tích AI và lưu kết quả tập luyện thành công.',
            data: result,
        });
    }
    catch (error) {
        next(error);
    }
}
async function uploadOriginalScanImageHandler(req, res, next) {
    try {
        if (!req.userId) {
            throw new appError_1.AppError('Vui lòng đăng nhập để tiếp tục.', 401);
        }
        if (!req.file) {
            throw new appError_1.AppError('Vui lòng cung cấp ảnh gốc để lưu lên Google Drive.', 400);
        }
        const { scanId } = uploadOriginalBodySchema.parse(req.body ?? {});
        const updated = await (0, scan_service_1.uploadOriginalScanImage)(req.userId, scanId, req.file);
        res.status(200).json({
            success: true,
            message: 'Đã lưu ảnh gốc chất lượng cao lên Google Drive.',
            data: updated,
        });
    }
    catch (error) {
        next(error);
    }
}
async function createScanHandler(req, res, next) {
    try {
        if (!req.userId) {
            throw new appError_1.AppError('Vui lòng đăng nhập để tiếp tục.', 401);
        }
        if (!req.file) {
            throw new appError_1.AppError('Vui lòng tải lên một ảnh màn hình máy chạy bộ.', 400);
        }
        const { note } = createScanBodySchema.parse(req.body ?? {});
        const result = await (0, scan_service_1.createScan)(req.userId, req.file, note);
        res.status(201).json({
            success: true,
            message: 'Quét ảnh và lưu kết quả tập luyện thành công.',
            data: result,
        });
    }
    catch (error) {
        next(error);
    }
}
async function getScansHandler(req, res, next) {
    try {
        if (!req.userId) {
            throw new appError_1.AppError('Vui lòng đăng nhập để tiếp tục.', 401);
        }
        const query = getScansQuerySchema.parse(req.query);
        const result = await (0, scan_service_1.getUserScans)(req.userId, query);
        res.status(200).json({
            success: true,
            message: 'Lấy lịch sử quét ảnh thành công.',
            data: result,
        });
    }
    catch (error) {
        next(error);
    }
}
async function updateScanHandler(req, res, next) {
    try {
        if (!req.userId) {
            throw new appError_1.AppError('Vui lòng đăng nhập để tiếp tục.', 401);
        }
        const { id } = scanIdParamSchema.parse(req.params);
        const body = updateScanBodySchema.parse(req.body);
        const updated = await (0, scan_service_1.updateScan)(req.userId, id, body);
        res.status(200).json({
            success: true,
            message: 'Cập nhật kết quả tập luyện thành công.',
            data: updated,
        });
    }
    catch (error) {
        next(error);
    }
}
async function deleteScanHandler(req, res, next) {
    try {
        if (!req.userId) {
            throw new appError_1.AppError('Vui lòng đăng nhập để tiếp tục.', 401);
        }
        const { id } = scanIdParamSchema.parse(req.params);
        const deleted = await (0, scan_service_1.deleteScan)(req.userId, id);
        res.status(200).json({
            success: true,
            message: 'Xóa bản ghi quét ảnh thành công.',
            data: deleted,
        });
    }
    catch (error) {
        next(error);
    }
}
