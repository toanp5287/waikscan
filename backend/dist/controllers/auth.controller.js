"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.redirectToGoogle = redirectToGoogle;
exports.googleCallback = googleCallback;
exports.getGoogleClientConfig = getGoogleClientConfig;
exports.googleDirectLogin = googleDirectLogin;
exports.getMe = getMe;
const zod_1 = require("zod");
const env_1 = require("../config/env");
const auth_service_1 = require("../services/auth.service");
const appError_1 = require("../utils/appError");
const MOBILE_STATE_VALUE = 'platform=mobile';
const MOBILE_DEEP_LINK_CALLBACK = 'walkscan://auth/callback';
const SESSION_COOKIE_MAX_AGE_MS = 90 * 24 * 60 * 60 * 1000; // 90 ngày
const callbackQuerySchema = zod_1.z.object({
    code: zod_1.z.string().min(1, 'Thiếu mã xác thực từ Google.'),
});
const googleDirectLoginSchema = zod_1.z
    .object({
    credential: zod_1.z.string().min(1).optional(),
    code: zod_1.z.string().min(1).optional(),
})
    .refine((data) => Boolean(data.credential || data.code), {
    message: 'Thiếu thông tin xác thực từ Google (credential hoặc code).',
});
function setSessionCookie(res, token) {
    res.cookie('walkscan_token', token, {
        httpOnly: true,
        secure: env_1.env.NODE_ENV === 'production',
        sameSite: env_1.env.NODE_ENV === 'production' ? 'none' : 'lax',
        maxAge: SESSION_COOKIE_MAX_AGE_MS,
        path: '/',
    });
}
function buildAuthCallbackUrl(isMobile, params) {
    const redirectUrl = isMobile
        ? new URL(MOBILE_DEEP_LINK_CALLBACK)
        : new URL('/auth/callback', env_1.env.FRONTEND_URL);
    if (params.token) {
        redirectUrl.searchParams.set('token', params.token);
    }
    if (params.error) {
        redirectUrl.searchParams.set('error', params.error);
    }
    return redirectUrl.toString();
}
function redirectToGoogle(req, res, next) {
    try {
        const isMobile = req.query.platform === 'mobile';
        const authUrl = (0, auth_service_1.getGoogleAuthUrl)(isMobile ? MOBILE_STATE_VALUE : undefined);
        res.redirect(authUrl);
    }
    catch (error) {
        next(error);
    }
}
async function googleCallback(req, res, next) {
    try {
        const isMobile = req.query.state === MOBILE_STATE_VALUE;
        if (typeof req.query.error === 'string') {
            res.redirect(buildAuthCallbackUrl(isMobile, {
                error: 'Đăng nhập Google đã bị hủy.',
            }));
            return;
        }
        const { code } = callbackQuerySchema.parse(req.query);
        const { token } = await (0, auth_service_1.handleGoogleCallback)(code);
        setSessionCookie(res, token);
        res.redirect(buildAuthCallbackUrl(isMobile, { token }));
    }
    catch (error) {
        next(error);
    }
}
function getGoogleClientConfig(_req, res) {
    res.status(200).json({
        success: true,
        message: 'Lấy cấu hình Google OAuth thành công.',
        data: {
            clientId: env_1.env.GOOGLE_CLIENT_ID,
        },
    });
}
async function googleDirectLogin(req, res, next) {
    try {
        const body = googleDirectLoginSchema.parse(req.body ?? {});
        const result = body.credential
            ? await (0, auth_service_1.handleGoogleCredentialLogin)(body.credential)
            : await (0, auth_service_1.handleGoogleCallback)(body.code, 'postmessage');
        setSessionCookie(res, result.token);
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
async function getMe(req, res, next) {
    try {
        if (!req.userId) {
            throw new appError_1.AppError('Vui lòng đăng nhập để tiếp tục.', 401);
        }
        const user = await (0, auth_service_1.getCurrentUser)(req.userId);
        res.status(200).json({
            success: true,
            message: 'Lấy thông tin tài khoản thành công.',
            data: user,
        });
    }
    catch (error) {
        next(error);
    }
}
