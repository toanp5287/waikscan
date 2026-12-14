"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.requestEmailOtp = requestEmailOtp;
exports.verifyEmailOtp = verifyEmailOtp;
const crypto_1 = __importDefault(require("crypto"));
const appError_1 = require("../utils/appError");
const auth_service_1 = require("./auth.service");
const mail_service_1 = require("./mail.service");
const OTP_TTL_MS = 5 * 60 * 1000;
const OTP_MAX_ATTEMPTS = 5;
const OTP_RESEND_COOLDOWN_MS = 50 * 1000;
const otpStore = new Map();
function normalizeEmail(rawEmail) {
    return rawEmail.trim().toLowerCase();
}
function hashOtpCode(email, otp) {
    return crypto_1.default
        .createHash('sha256')
        .update(`${email}:${otp}`)
        .digest('hex');
}
function isMatchingHash(expectedHex, actualHex) {
    const expectedBuf = Buffer.from(expectedHex, 'hex');
    const actualBuf = Buffer.from(actualHex, 'hex');
    if (expectedBuf.length !== actualBuf.length) {
        return false;
    }
    return crypto_1.default.timingSafeEqual(expectedBuf, actualBuf);
}
function pruneExpiredOtps() {
    const now = Date.now();
    for (const [email, record] of otpStore.entries()) {
        if (record.expiresAt <= now) {
            otpStore.delete(email);
        }
    }
}
async function requestEmailOtp(rawEmail) {
    pruneExpiredOtps();
    const email = normalizeEmail(rawEmail);
    const now = Date.now();
    const existing = otpStore.get(email);
    if (existing && now - existing.lastSentAt < OTP_RESEND_COOLDOWN_MS) {
        const remainingSeconds = Math.ceil((OTP_RESEND_COOLDOWN_MS - (now - existing.lastSentAt)) / 1000);
        throw new appError_1.AppError(`Vui lòng chờ ${remainingSeconds} giây trước khi yêu cầu gửi lại mã.`, 429);
    }
    const otpCode = crypto_1.default.randomInt(100000, 1000000).toString();
    const record = {
        codeHash: hashOtpCode(email, otpCode),
        expiresAt: now + OTP_TTL_MS,
        attempts: 0,
        lastSentAt: now,
    };
    otpStore.set(email, record);
    try {
        await (0, mail_service_1.sendOtpEmail)(email, otpCode);
    }
    catch (error) {
        otpStore.delete(email);
        throw error;
    }
    return {
        email,
        expiresInSeconds: OTP_TTL_MS / 1000,
    };
}
async function verifyEmailOtp(rawEmail, rawOtp) {
    pruneExpiredOtps();
    const email = normalizeEmail(rawEmail);
    const otp = rawOtp.trim();
    const record = otpStore.get(email);
    if (!record) {
        throw new appError_1.AppError('Mã xác thực không tồn tại hoặc đã hết hạn. Vui lòng gửi lại mã mới.', 400);
    }
    if (Date.now() > record.expiresAt) {
        otpStore.delete(email);
        throw new appError_1.AppError('Mã xác thực đã hết hạn (quá 5 phút). Vui lòng gửi lại mã mới.', 400);
    }
    if (record.attempts >= OTP_MAX_ATTEMPTS) {
        otpStore.delete(email);
        throw new appError_1.AppError('Bạn đã nhập sai quá 5 lần. Vui lòng yêu cầu gửi lại mã mới.', 429);
    }
    const candidateHash = hashOtpCode(email, otp);
    if (!isMatchingHash(record.codeHash, candidateHash)) {
        record.attempts += 1;
        const remaining = OTP_MAX_ATTEMPTS - record.attempts;
        if (remaining <= 0) {
            otpStore.delete(email);
            throw new appError_1.AppError('Bạn đã nhập sai quá 5 lần. Vui lòng yêu cầu gửi lại mã mới.', 429);
        }
        throw new appError_1.AppError(`Mã xác thực không chính xác. Bạn còn ${remaining} lần thử.`, 400);
    }
    otpStore.delete(email);
    return (0, auth_service_1.loginOrCreateUserByEmail)(email);
}
