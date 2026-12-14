"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.googleCodeLogin = googleCodeLogin;
exports.bridgeStatusHandler = bridgeStatusHandler;
exports.logoutHandler = logoutHandler;
exports.getMe = getMe;
const zod_1 = require("zod");
const auth_middleware_1 = require("../middlewares/auth.middleware");
const auth_service_1 = require("../services/auth.service");
const bridge_service_1 = require("../services/bridge.service");
const appError_1 = require("../utils/appError");
const NINETY_DAYS_MS = 90 * 24 * 60 * 60 * 1000;
const googleCodeBodySchema = zod_1.z.object({
    code: zod_1.z.string().min(1, 'Thiếu mã xác thực từ Google.'),
    bridgeSessionId: zod_1.z.string().trim().min(8).max(128).optional(),
});
const bridgeStatusQuerySchema = zod_1.z.object({
    sessionId: zod_1.z.string().trim().min(1, 'Thiếu mã phiên bridge sessionId.'),
});
function setAuthCookie(res, token) {
    res.cookie(auth_middleware_1.AUTH_COOKIE_NAME, token, {
        httpOnly: true,
        secure: true,
        sameSite: 'none',
        maxAge: NINETY_DAYS_MS,
        path: '/',
    });
}
async function googleCodeLogin(req, res, next) {
    try {
        const { code, bridgeSessionId } = googleCodeBodySchema.parse(req.body ?? {});
        const result = await (0, auth_service_1.handleGoogleCodeLogin)(code);
        if (bridgeSessionId) {
            (0, bridge_service_1.saveBridgeSession)(bridgeSessionId, result);
        }
        setAuthCookie(res, result.token);
        res.status(200).json({
            success: true,
            message: 'Đăng nhập Google thành công.',
            data: result,
        });
    }
    catch (error) {
        next(error);
    }
}
function bridgeStatusHandler(req, res, next) {
    try {
        const { sessionId } = bridgeStatusQuerySchema.parse(req.query);
        const result = (0, bridge_service_1.consumeBridgeSession)(sessionId);
        if (result.status === 'completed') {
            setAuthCookie(res, result.token);
        }
        res.status(200).json({
            success: true,
            message: result.status === 'completed'
                ? 'Đã hoàn tất đồng bộ đăng nhập từ Safari.'
                : 'Đang chờ xác thực đăng nhập.',
            data: result,
        });
    }
    catch (error) {
        next(error);
    }
}
function logoutHandler(_req, res) {
    res.clearCookie(auth_middleware_1.AUTH_COOKIE_NAME, {
        httpOnly: true,
        secure: true,
        sameSite: 'none',
        path: '/',
    });
    res.status(200).json({
        success: true,
        message: 'Đăng xuất thành công.',
        data: { loggedOut: true },
    });
}
async function getMe(req, res, next) {
    try {
        if (!req.userId) {
            throw new appError_1.AppError('Vui lòng đăng nhập để tiếp tục.', 401);
        }
        const user = await (0, auth_service_1.getCurrentUser)(req.userId);
        const sessionToken = (0, auth_service_1.signUserJwt)(user.id);
        setAuthCookie(res, sessionToken);
        res.status(200).json({
            success: true,
            message: 'Lấy thông tin tài khoản thành công.',
            data: {
                ...user,
                token: sessionToken,
            },
        });
    }
    catch (error) {
        next(error);
    }
}
