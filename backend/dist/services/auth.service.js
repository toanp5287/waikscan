"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.getGoogleAuthUrl = getGoogleAuthUrl;
exports.handleGoogleCallback = handleGoogleCallback;
exports.handleGoogleCredentialLogin = handleGoogleCredentialLogin;
exports.getCurrentUser = getCurrentUser;
const googleapis_1 = require("googleapis");
const jsonwebtoken_1 = __importDefault(require("jsonwebtoken"));
const env_1 = require("../config/env");
const google_1 = require("../config/google");
const prisma_1 = require("../config/prisma");
const appError_1 = require("../utils/appError");
const streak_service_1 = require("./streak.service");
const JWT_EXPIRES_IN = '90d';
const GOOGLE_OAUTH_SCOPES = [
    'https://www.googleapis.com/auth/userinfo.email',
    'https://www.googleapis.com/auth/userinfo.profile',
];
function buildAuthProfile(user) {
    const streak = (0, streak_service_1.computeStreakState)(user.currentStreak, user.longestStreak, user.lastScanDate);
    return {
        id: user.id,
        googleId: user.googleId,
        email: user.email,
        name: user.name,
        avatarUrl: user.avatarUrl,
        driveFolderId: user.driveFolderId,
        currentStreak: streak.currentStreak,
        longestStreak: streak.longestStreak,
        lastScanDate: user.lastScanDate,
        createdAt: user.createdAt,
        updatedAt: user.updatedAt,
        streak,
    };
}
function issueUserJwt(userId) {
    return jsonwebtoken_1.default.sign({ userId }, env_1.env.JWT_SECRET, {
        expiresIn: JWT_EXPIRES_IN,
    });
}
function getGoogleAuthUrl(state) {
    const oauthClient = (0, google_1.createOAuthClient)();
    return oauthClient.generateAuthUrl({
        access_type: 'offline',
        prompt: 'consent',
        scope: GOOGLE_OAUTH_SCOPES,
        ...(state ? { state } : {}),
    });
}
async function handleGoogleCallback(code, redirectUriOverride) {
    try {
        const oauthClient = (0, google_1.createOAuthClient)();
        const { tokens } = redirectUriOverride
            ? await oauthClient.getToken({ code, redirect_uri: redirectUriOverride })
            : await oauthClient.getToken(code);
        oauthClient.setCredentials(tokens);
        const oauth2 = googleapis_1.google.oauth2({ version: 'v2', auth: oauthClient });
        const { data: profile } = await oauth2.userinfo.get();
        if (!profile.id || !profile.email) {
            throw new appError_1.AppError('Không lấy được thông tin tài khoản Google hợp lệ.', 400);
        }
        const tokenUpdateFields = {};
        if (tokens.access_token) {
            tokenUpdateFields.googleAccessToken = tokens.access_token;
        }
        if (tokens.refresh_token) {
            tokenUpdateFields.googleRefreshToken = tokens.refresh_token;
        }
        const user = await prisma_1.prisma.user.upsert({
            where: { googleId: profile.id },
            update: {
                email: profile.email,
                name: profile.name || profile.email.split('@')[0],
                avatarUrl: profile.picture ?? null,
                ...tokenUpdateFields,
            },
            create: {
                googleId: profile.id,
                email: profile.email,
                name: profile.name || profile.email.split('@')[0],
                avatarUrl: profile.picture ?? null,
                ...tokenUpdateFields,
            },
        });
        const token = issueUserJwt(user.id);
        return {
            token,
            user: buildAuthProfile(user),
        };
    }
    catch (error) {
        if (error instanceof appError_1.AppError) {
            throw error;
        }
        console.error('[Google OAuth Callback Error]', error);
        throw new appError_1.AppError('Đăng nhập Google thất bại. Vui lòng thử lại.', 401);
    }
}
async function handleGoogleCredentialLogin(idToken) {
    try {
        const oauthClient = (0, google_1.createOAuthClient)();
        const ticket = await oauthClient.verifyIdToken({
            idToken,
            audience: env_1.env.GOOGLE_CLIENT_ID,
        });
        const payload = ticket.getPayload();
        if (!payload?.sub || !payload.email) {
            throw new appError_1.AppError('Không xác thực được thông tin tài khoản Google.', 401);
        }
        const user = await prisma_1.prisma.user.upsert({
            where: { googleId: payload.sub },
            update: {
                email: payload.email,
                name: payload.name || payload.email.split('@')[0],
                avatarUrl: payload.picture ?? null,
            },
            create: {
                googleId: payload.sub,
                email: payload.email,
                name: payload.name || payload.email.split('@')[0],
                avatarUrl: payload.picture ?? null,
            },
        });
        const token = issueUserJwt(user.id);
        return {
            token,
            user: buildAuthProfile(user),
        };
    }
    catch (error) {
        if (error instanceof appError_1.AppError) {
            throw error;
        }
        console.error('[Google Credential Login Error]', error);
        throw new appError_1.AppError('Đăng nhập Google thất bại. Vui lòng thử lại.', 401);
    }
}
async function getCurrentUser(userId) {
    const user = await prisma_1.prisma.user.findUnique({
        where: { id: userId },
    });
    if (!user) {
        throw new appError_1.AppError('Không tìm thấy tài khoản người dùng.', 404);
    }
    const streak = (0, streak_service_1.computeStreakState)(user.currentStreak, user.longestStreak, user.lastScanDate);
    return {
        id: user.id,
        googleId: user.googleId,
        email: user.email,
        name: user.name,
        avatarUrl: user.avatarUrl,
        driveFolderId: user.driveFolderId,
        currentStreak: streak.currentStreak,
        longestStreak: streak.longestStreak,
        lastScanDate: user.lastScanDate,
        createdAt: user.createdAt,
        updatedAt: user.updatedAt,
        streak,
    };
}
