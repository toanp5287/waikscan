"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.googleCodeLogin = googleCodeLogin;
exports.sendOtpHandler = sendOtpHandler;
exports.verifyOtpHandler = verifyOtpHandler;
exports.logoutHandler = logoutHandler;
exports.getMe = getMe;
const zod_1 = require("zod");
const auth_middleware_1 = require("../middlewares/auth.middleware");
const auth_service_1 = require("../services/auth.service");
const otp_service_1 = require("../services/otp.service");
const appError_1 = require("../utils/appError");
const NINETY_DAYS_MS = 90 * 24 * 60 * 60 * 1000;
const googleCodeBodySchema = zod_1.z.object({
    code: zod_1.z.string().min(1, 'Thiếu mã xác thực từ Google.'),
});
const sendOtpBodySchema = zod_1.z.object({
    email: zod_1.z.string().trim().email('Vui lòng nhập địa chỉ email hợp lệ.'),
});
const verifyOtpBodySchema = zod_1.z.object({
    email: zod_1.z.string().trim().email('Vui lòng nhập địa chỉ email hợp lệ.'),
    otp: zod_1.z
        .string()
        .trim()
        .regex(/^\d{6}$/, 'Mã xác thực phải gồm đúng 6 chữ số.'),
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
        const { code } = googleCodeBodySchema.parse(req.body ?? {});
        const result = await (0, auth_service_1.handleGoogleCodeLogin)(code);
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
async function sendOtpHandler(req, res, next) {
    try {
        const { email } = sendOtpBodySchema.parse(req.body ?? {});
        const result = await (0, otp_service_1.requestEmailOtp)(email);
        res.status(200).json({
            success: true,
            message: 'Đã gửi mã xác thực 6 số tới email của bạn.',
            data: result,
        });
    }
    catch (error) {
        next(error);
    }
}
async function verifyOtpHandler(req, res, next) {
    try {
        const { email, otp } = verifyOtpBodySchema.parse(req.body ?? {});
        const result = await (0, otp_service_1.verifyEmailOtp)(email, otp);
        setAuthCookie(res, result.token);
        res.status(200).json({
            success: true,
            message: 'Đăng nhập bằng mã xác thực thành công.',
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
