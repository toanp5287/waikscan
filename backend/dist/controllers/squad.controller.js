"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.getSquadInviteInfoHandler = getSquadInviteInfoHandler;
exports.getSquadsHandler = getSquadsHandler;
exports.createSquadHandler = createSquadHandler;
exports.joinSquadHandler = joinSquadHandler;
exports.getSquadFeedHandler = getSquadFeedHandler;
exports.leaveSquadHandler = leaveSquadHandler;
const zod_1 = require("zod");
const squad_service_1 = require("../services/squad.service");
const appError_1 = require("../utils/appError");
const createSquadBodySchema = zod_1.z.object({
    name: zod_1.z
        .string()
        .trim()
        .min(2, 'Tên nhóm phải có ít nhất 2 ký tự.')
        .max(40, 'Tên nhóm tối đa 40 ký tự.'),
    maxMembers: zod_1.z
        .number()
        .int('Số thành viên phải là số nguyên.')
        .min(2, 'Nhóm cần tối thiểu 2 thành viên.')
        .max(6, 'Nhóm tối đa 6 thành viên.')
        .optional(),
});
const inviteCodeParamSchema = zod_1.z.object({
    inviteCode: zod_1.z
        .string()
        .trim()
        .transform((val) => val.toUpperCase())
        .pipe(zod_1.z.string().length(6, 'Mã mời nhóm phải gồm đúng 6 ký tự.')),
});
const joinSquadBodySchema = zod_1.z.object({
    inviteCode: zod_1.z
        .string()
        .trim()
        .transform((val) => val.toUpperCase())
        .pipe(zod_1.z.string().length(6, 'Mã mời nhóm phải gồm đúng 6 ký tự.')),
});
const squadIdParamSchema = zod_1.z.object({
    id: zod_1.z.string().min(1, 'Thiếu mã nhóm.'),
});
const squadFeedQuerySchema = zod_1.z.object({
    date: zod_1.z
        .string()
        .trim()
        .regex(/^\d{4}-\d{2}-\d{2}$/, 'Ngày không hợp lệ (định dạng YYYY-MM-DD).')
        .optional(),
});
async function getSquadInviteInfoHandler(req, res, next) {
    try {
        const { inviteCode } = inviteCodeParamSchema.parse(req.params);
        const info = await (0, squad_service_1.getSquadInviteInfo)(inviteCode);
        res.status(200).json({
            success: true,
            message: 'Lấy thông tin lời mời tổ đội thành công.',
            data: info,
        });
    }
    catch (error) {
        next(error);
    }
}
async function getSquadsHandler(req, res, next) {
    try {
        if (!req.userId) {
            throw new appError_1.AppError('Vui lòng đăng nhập để tiếp tục.', 401);
        }
        const squads = await (0, squad_service_1.getUserSquads)(req.userId);
        res.status(200).json({
            success: true,
            message: 'Lấy danh sách tổ đội thành công.',
            data: squads,
        });
    }
    catch (error) {
        next(error);
    }
}
async function createSquadHandler(req, res, next) {
    try {
        if (!req.userId) {
            throw new appError_1.AppError('Vui lòng đăng nhập để tiếp tục.', 401);
        }
        const body = createSquadBodySchema.parse(req.body);
        const squad = await (0, squad_service_1.createSquad)(req.userId, body);
        res.status(201).json({
            success: true,
            message: 'Tạo tổ đội thành công.',
            data: squad,
        });
    }
    catch (error) {
        next(error);
    }
}
async function joinSquadHandler(req, res, next) {
    try {
        if (!req.userId) {
            throw new appError_1.AppError('Vui lòng đăng nhập để tiếp tục.', 401);
        }
        const { inviteCode } = joinSquadBodySchema.parse(req.body);
        const squad = await (0, squad_service_1.joinSquadByCode)(req.userId, inviteCode);
        res.status(200).json({
            success: true,
            message: 'Tham gia tổ đội thành công.',
            data: squad,
        });
    }
    catch (error) {
        next(error);
    }
}
async function getSquadFeedHandler(req, res, next) {
    try {
        if (!req.userId) {
            throw new appError_1.AppError('Vui lòng đăng nhập để tiếp tục.', 401);
        }
        const { id } = squadIdParamSchema.parse(req.params);
        const { date } = squadFeedQuerySchema.parse(req.query);
        const feed = await (0, squad_service_1.getSquadDailyFeed)(req.userId, id, date);
        res.status(200).json({
            success: true,
            message: 'Lấy danh sách ảnh quét của tổ đội thành công.',
            data: feed,
        });
    }
    catch (error) {
        next(error);
    }
}
async function leaveSquadHandler(req, res, next) {
    try {
        if (!req.userId) {
            throw new appError_1.AppError('Vui lòng đăng nhập để tiếp tục.', 401);
        }
        const { id } = squadIdParamSchema.parse(req.params);
        const result = await (0, squad_service_1.leaveSquad)(req.userId, id);
        res.status(200).json({
            success: true,
            message: result.dissolved
                ? 'Bạn đã rời nhóm và nhóm đã được giải tán.'
                : 'Rời tổ đội thành công.',
            data: result,
        });
    }
    catch (error) {
        next(error);
    }
}
