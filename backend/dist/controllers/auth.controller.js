"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.redirectToGoogle = redirectToGoogle;
exports.googleCallback = googleCallback;
exports.googleCodeLogin = googleCodeLogin;
exports.googleCredentialLogin = googleCredentialLogin;
exports.logoutHandler = logoutHandler;
exports.getMe = getMe;
const zod_1 = require("zod");
const env_1 = require("../config/env");
const auth_middleware_1 = require("../middlewares/auth.middleware");
const auth_service_1 = require("../services/auth.service");
const appError_1 = require("../utils/appError");
const MOBILE_STATE_VALUE = 'platform=mobile';
const MOBILE_DEEP_LINK_CALLBACK = 'walkscan://auth/callback';
const NINETY_DAYS_MS = 90 * 24 * 60 * 60 * 1000;
const callbackQuerySchema = zod_1.z.object({
    code: zod_1.z.string().min(1, 'Thiếu mã xác thực từ Google.'),
});
const googleCodeBodySchema = zod_1.z.object({
    code: zod_1.z.string().min(1, 'Thiếu mã xác thực từ Google.'),
});
const gisLoginBodySchema = zod_1.z
    .object({
    credential: zod_1.z.string().min(1).optional(),
    accessToken: zod_1.z.string().min(1).optional(),
})
    .refine((data) => Boolean(data.credential || data.accessToken), {
    message: 'Thiếu token xác thực từ Google.',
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
function buildAuthCallbackUrl(isMobile, params) {
    const redirectUrl = isMobile
        ? new URL(MOBILE_DEEP_LINK_CALLBACK)
        : new URL('/auth/callback', env_1.env.FRONTEND_URL);
    if (params.error) {
        redirectUrl.searchParams.set('error', params.error);
        return redirectUrl.toString();
    }
    if (params.token) {
        if (isMobile) {
            redirectUrl.searchParams.set('token', params.token);
        }
        else {
            redirectUrl.hash = `token=${encodeURIComponent(params.token)}`;
        }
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
        setAuthCookie(res, token);
        res.redirect(buildAuthCallbackUrl(isMobile, { token }));
    }
    catch (error) {
        next(error);
    }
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
async function googleCredentialLogin(req, res, next) {
    try {
        const body = gisLoginBodySchema.parse(req.body ?? {});
        const result = await (0, auth_service_1.handleGoogleGisLogin)(body);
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
