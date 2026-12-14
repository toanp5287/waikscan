"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.getTeamChallengesHandler = getTeamChallengesHandler;
exports.createTeamChallengeHandler = createTeamChallengeHandler;
exports.deleteTeamChallengeHandler = deleteTeamChallengeHandler;
const zod_1 = require("zod");
const teamChallenge_service_1 = require("../services/teamChallenge.service");
const appError_1 = require("../utils/appError");
const teamIdParamSchema = zod_1.z.object({
    teamId: zod_1.z.string().min(1, 'Thiếu mã tổ đội.'),
});
const challengeParamSchema = zod_1.z.object({
    teamId: zod_1.z.string().min(1, 'Thiếu mã tổ đội.'),
    challengeId: zod_1.z.string().min(1, 'Thiếu mã thử thách.'),
});
const createChallengeBodySchema = zod_1.z
    .object({
    title: zod_1.z
        .string()
        .trim()
        .min(2, 'Tên thử thách cần ít nhất 2 ký tự.')
        .max(60, 'Tên thử thách tối đa 60 ký tự.'),
    metricType: zod_1.z.enum(['DISTANCE', 'CALORIES', 'WORKOUTS'], {
        message: 'Loại mục tiêu không hợp lệ.',
    }),
    targetValue: zod_1.z
        .number({ message: 'Mục tiêu phải là một số hợp lệ.' })
        .positive('Mục tiêu phải lớn hơn 0.')
        .max(1_000_000, 'Mục tiêu vượt quá giới hạn cho phép.'),
    durationDays: zod_1.z
        .number()
        .int('Số ngày phải là số nguyên.')
        .min(1, 'Thời hạn tối thiểu là 1 ngày.')
        .max(90, 'Thời hạn tối đa là 90 ngày.')
        .optional(),
    endDate: zod_1.z.string().datetime().optional(),
})
    .refine((data) => Boolean(data.durationDays || data.endDate), {
    message: 'Vui lòng chọn thời hạn thử thách.',
});
async function getTeamChallengesHandler(req, res, next) {
    try {
        if (!req.userId) {
            throw new appError_1.AppError('Vui lòng đăng nhập để tiếp tục.', 401);
        }
        const { teamId } = teamIdParamSchema.parse(req.params);
        const challenges = await (0, teamChallenge_service_1.getTeamChallenges)(req.userId, teamId);
        res.status(200).json({
            success: true,
            message: 'Lấy danh sách thử thách tổ đội thành công.',
            data: challenges,
        });
    }
    catch (error) {
        next(error);
    }
}
async function createTeamChallengeHandler(req, res, next) {
    try {
        if (!req.userId) {
            throw new appError_1.AppError('Vui lòng đăng nhập để tiếp tục.', 401);
        }
        const { teamId } = teamIdParamSchema.parse(req.params);
        const body = createChallengeBodySchema.parse(req.body ?? {});
        const challenge = await (0, teamChallenge_service_1.createTeamChallenge)(req.userId, teamId, {
            title: body.title,
            metricType: body.metricType,
            targetValue: body.targetValue,
            durationDays: body.durationDays,
            endDate: body.endDate ? new Date(body.endDate) : undefined,
        });
        res.status(201).json({
            success: true,
            message: 'Tạo thử thách tổ đội thành công.',
            data: challenge,
        });
    }
    catch (error) {
        next(error);
    }
}
async function deleteTeamChallengeHandler(req, res, next) {
    try {
        if (!req.userId) {
            throw new appError_1.AppError('Vui lòng đăng nhập để tiếp tục.', 401);
        }
        const { teamId, challengeId } = challengeParamSchema.parse(req.params);
        const result = await (0, teamChallenge_service_1.deleteTeamChallenge)(req.userId, teamId, challengeId);
        res.status(200).json({
            success: true,
            message: 'Đã xóa thử thách tổ đội.',
            data: result,
        });
    }
    catch (error) {
        next(error);
    }
}
