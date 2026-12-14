"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.errorMiddleware = errorMiddleware;
const multer_1 = require("multer");
const zod_1 = require("zod");
const appError_1 = require("../utils/appError");
function errorMiddleware(err, _req, res, _next) {
    if (err instanceof appError_1.AppError) {
        res.status(err.statusCode).json({
            success: false,
            message: err.message,
            ...(err.code ? { code: err.code } : {}),
        });
        return;
    }
    if (err instanceof zod_1.ZodError) {
        const firstIssue = err.issues[0];
        const message = firstIssue?.message || 'Dữ liệu đầu vào không hợp lệ.';
        res.status(400).json({
            success: false,
            message,
        });
        return;
    }
    if (err instanceof multer_1.MulterError) {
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
