"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.AUTH_COOKIE_NAME = void 0;
exports.authMiddleware = authMiddleware;
const jsonwebtoken_1 = __importDefault(require("jsonwebtoken"));
const env_1 = require("../config/env");
const appError_1 = require("../utils/appError");
exports.AUTH_COOKIE_NAME = 'walkscan_token';
function extractCookieToken(cookieHeader) {
    if (!cookieHeader)
        return null;
    const parts = cookieHeader.split(';');
    for (const part of parts) {
        const [rawKey, ...rest] = part.trim().split('=');
        if (rawKey === exports.AUTH_COOKIE_NAME) {
            const value = rest.join('=').trim();
            return value ? decodeURIComponent(value) : null;
        }
    }
    return null;
}
function authMiddleware(req, _res, next) {
    const authHeader = req.headers.authorization;
    let token = null;
    if (authHeader && authHeader.startsWith('Bearer ')) {
        token = authHeader.slice(7).trim() || null;
    }
    if (!token) {
        token = extractCookieToken(req.headers.cookie);
    }
    if (!token) {
        next(new appError_1.AppError('Vui lòng đăng nhập để tiếp tục.', 401));
        return;
    }
    try {
        const decoded = jsonwebtoken_1.default.verify(token, env_1.env.JWT_SECRET);
        if (!decoded || typeof decoded.userId !== 'string') {
            next(new appError_1.AppError('Phiên đăng nhập không hợp lệ.', 401));
            return;
        }
        req.userId = decoded.userId;
        next();
    }
    catch {
        next(new appError_1.AppError('Phiên đăng nhập đã hết hạn hoặc không hợp lệ.', 401));
    }
}
