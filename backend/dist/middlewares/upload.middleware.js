"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.uploadOriginalMiddleware = exports.uploadMiddleware = void 0;
const multer_1 = __importDefault(require("multer"));
const appError_1 = require("../utils/appError");
const ALLOWED_MIME_TYPES = new Set([
    'image/jpeg',
    'image/png',
    'image/webp',
    'image/heic',
    'image/heif',
]);
const MAX_AI_FILE_SIZE_BYTES = 5 * 1024 * 1024; // 5MB
const MAX_ORIGINAL_FILE_SIZE_BYTES = 15 * 1024 * 1024; // 15MB cho ảnh gốc chất lượng cao
const fileFilter = (_req, file, cb) => {
    if (!ALLOWED_MIME_TYPES.has(file.mimetype)) {
        cb(new appError_1.AppError('Định dạng ảnh không được hỗ trợ. Chỉ chấp nhận JPG, PNG, WebP hoặc HEIC.', 400));
        return;
    }
    cb(null, true);
};
exports.uploadMiddleware = (0, multer_1.default)({
    storage: multer_1.default.memoryStorage(),
    limits: {
        fileSize: MAX_AI_FILE_SIZE_BYTES,
        files: 1,
    },
    fileFilter,
});
exports.uploadOriginalMiddleware = (0, multer_1.default)({
    storage: multer_1.default.memoryStorage(),
    limits: {
        fileSize: MAX_ORIGINAL_FILE_SIZE_BYTES,
        files: 1,
    },
    fileFilter,
});
