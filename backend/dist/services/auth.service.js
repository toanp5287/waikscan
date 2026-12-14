"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.signUserJwt = signUserJwt;
exports.handleGoogleCodeLogin = handleGoogleCodeLogin;
exports.loginOrCreateUserByEmail = loginOrCreateUserByEmail;
exports.getCurrentUser = getCurrentUser;
const googleapis_1 = require("googleapis");
const jsonwebtoken_1 = __importDefault(require("jsonwebtoken"));
const env_1 = require("../config/env");
const google_1 = require("../config/google");
const prisma_1 = require("../config/prisma");
const appError_1 = require("../utils/appError");
const streak_service_1 = require("./streak.service");
const JWT_EXPIRES_IN = '90d';
function buildAuthUserProfile(user) {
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
function signUserJwt(userId) {
    return jsonwebtoken_1.default.sign({ userId }, env_1.env.JWT_SECRET, {
        expiresIn: JWT_EXPIRES_IN,
    });
}
async function handleGoogleCodeLogin(code) {
    try {
        const oauthClient = (0, google_1.createOAuthClient)('postmessage');
        const { tokens } = await oauthClient.getToken(code);
        oauthClient.setCredentials(tokens);
        let googleId;
        let email;
        let name;
        let avatarUrl = null;
        if (tokens.id_token) {
            const ticket = await oauthClient.verifyIdToken({
                idToken: tokens.id_token,
                audience: env_1.env.GOOGLE_CLIENT_ID,
            });
            const payload = ticket.getPayload();
            googleId = payload?.sub;
            email = payload?.email;
            name = payload?.name;
            avatarUrl = payload?.picture ?? null;
        }
        if (!googleId || !email) {
            const oauth2 = googleapis_1.google.oauth2({ version: 'v2', auth: oauthClient });
            const { data: profile } = await oauth2.userinfo.get();
            googleId = profile.id ?? undefined;
            email = profile.email ?? undefined;
            name = profile.name ?? undefined;
            avatarUrl = profile.picture ?? null;
        }
        if (!googleId || !email) {
            throw new appError_1.AppError('Không lấy được thông tin tài khoản Google hợp lệ.', 400);
        }
        const tokenUpdateFields = {};
        if (tokens.access_token) {
            tokenUpdateFields.googleAccessToken = tokens.access_token;
        }
        if (tokens.refresh_token) {
            tokenUpdateFields.googleRefreshToken = tokens.refresh_token;
        }
        const normalizedEmail = email.trim().toLowerCase();
        const existingUser = await prisma_1.prisma.user.findFirst({
            where: {
                OR: [{ googleId }, { email: normalizedEmail }],
            },
        });
        const user = existingUser
            ? await prisma_1.prisma.user.update({
                where: { id: existingUser.id },
                data: {
                    googleId,
                    email: normalizedEmail,
                    name: name || existingUser.name || normalizedEmail.split('@')[0],
                    avatarUrl: avatarUrl ?? existingUser.avatarUrl,
                    ...tokenUpdateFields,
                },
            })
            : await prisma_1.prisma.user.create({
                data: {
                    googleId,
                    email: normalizedEmail,
                    name: name || normalizedEmail.split('@')[0],
                    avatarUrl,
                    ...tokenUpdateFields,
                },
            });
        const token = signUserJwt(user.id);
        return {
            token,
            user: buildAuthUserProfile(user),
        };
    }
    catch (error) {
        if (error instanceof appError_1.AppError) {
            throw error;
        }
        console.error('[Google Popup Code Login Error]', error);
        throw new appError_1.AppError('Đăng nhập Google thất bại. Vui lòng thử lại.', 401);
    }
}
async function loginOrCreateUserByEmail(rawEmail) {
    const email = rawEmail.trim().toLowerCase();
    const existingUser = await prisma_1.prisma.user.findUnique({
        where: { email },
    });
    const user = existingUser
        ? existingUser
        : await prisma_1.prisma.user.create({
            data: {
                googleId: `otp:${email}`,
                email,
                name: email.split('@')[0],
                avatarUrl: null,
            },
        });
    const token = signUserJwt(user.id);
    return {
        token,
        user: buildAuthUserProfile(user),
    };
}
async function getCurrentUser(userId) {
    const user = await prisma_1.prisma.user.findUnique({
        where: { id: userId },
    });
    if (!user) {
        throw new appError_1.AppError('Không tìm thấy tài khoản người dùng.', 404);
    }
    return buildAuthUserProfile(user);
}
