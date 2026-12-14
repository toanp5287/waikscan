"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.toggleReactionHandler = toggleReactionHandler;
exports.addCommentHandler = addCommentHandler;
exports.deleteCommentHandler = deleteCommentHandler;
const zod_1 = require("zod");
const scanSocial_service_1 = require("../services/scanSocial.service");
const appError_1 = require("../utils/appError");
const scanIdParamSchema = zod_1.z.object({
    id: zod_1.z.string().min(1, 'Thiếu mã ảnh quét.'),
});
const commentParamSchema = zod_1.z.object({
    id: zod_1.z.string().min(1, 'Thiếu mã ảnh quét.'),
    commentId: zod_1.z.string().min(1, 'Thiếu mã bình luận.'),
});
const reactionBodySchema = zod_1.z.object({
    type: zod_1.z.enum(['LIKE', 'HEART', 'HAHA'], {
        message: 'Loại biểu cảm không hợp lệ (chỉ hỗ trợ LIKE, HEART, HAHA).',
    }),
});
const commentBodySchema = zod_1.z.object({
    content: zod_1.z
        .string()
        .trim()
        .min(1, 'Nội dung bình luận không được để trống.')
        .max(300, 'Nội dung bình luận tối đa 300 ký tự.'),
    parentId: zod_1.z
        .string()
        .uuid('Mã bình luận gốc không hợp lệ.')
        .optional()
        .nullable(),
});
async function toggleReactionHandler(req, res, next) {
    try {
        if (!req.userId) {
            throw new appError_1.AppError('Vui lòng đăng nhập để tiếp tục.', 401);
        }
        const { id } = scanIdParamSchema.parse(req.params);
        const { type } = reactionBodySchema.parse(req.body);
        const result = await (0, scanSocial_service_1.toggleReaction)(req.userId, id, type);
        res.status(200).json({
            success: true,
            message: 'Cập nhật cảm xúc thành công.',
            data: result,
        });
    }
    catch (error) {
        next(error);
    }
}
async function addCommentHandler(req, res, next) {
    try {
        if (!req.userId) {
            throw new appError_1.AppError('Vui lòng đăng nhập để tiếp tục.', 401);
        }
        const { id } = scanIdParamSchema.parse(req.params);
        const { content, parentId } = commentBodySchema.parse(req.body);
        const comment = await (0, scanSocial_service_1.addComment)(req.userId, id, content, parentId);
        res.status(201).json({
            success: true,
            message: 'Đã gửi bình luận.',
            data: comment,
        });
    }
    catch (error) {
        next(error);
    }
}
async function deleteCommentHandler(req, res, next) {
    try {
        if (!req.userId) {
            throw new appError_1.AppError('Vui lòng đăng nhập để tiếp tục.', 401);
        }
        const { id, commentId } = commentParamSchema.parse(req.params);
        const deleted = await (0, scanSocial_service_1.deleteComment)(req.userId, id, commentId);
        res.status(200).json({
            success: true,
            message: 'Đã xóa bình luận.',
            data: deleted,
        });
    }
    catch (error) {
        next(error);
    }
}
