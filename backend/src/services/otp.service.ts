import crypto from 'crypto';
import { AppError } from '../utils/appError';
import { GoogleLoginResult, loginOrCreateUserByEmail } from './auth.service';
import { sendOtpEmail } from './mail.service';

interface OtpRecord {
  codeHash: string;
  expiresAt: number;
  attempts: number;
  lastSentAt: number;
}

const OTP_TTL_MS = 5 * 60 * 1000;
const OTP_MAX_ATTEMPTS = 5;
const OTP_RESEND_COOLDOWN_MS = 50 * 1000;

const otpStore = new Map<string, OtpRecord>();

function normalizeEmail(rawEmail: string): string {
  return rawEmail.trim().toLowerCase();
}

function hashOtpCode(email: string, otp: string): string {
  return crypto
    .createHash('sha256')
    .update(`${email}:${otp}`)
    .digest('hex');
}

function isMatchingHash(expectedHex: string, actualHex: string): boolean {
  const expectedBuf = Buffer.from(expectedHex, 'hex');
  const actualBuf = Buffer.from(actualHex, 'hex');
  if (expectedBuf.length !== actualBuf.length) {
    return false;
  }
  return crypto.timingSafeEqual(expectedBuf, actualBuf);
}

function pruneExpiredOtps(): void {
  const now = Date.now();
  for (const [email, record] of otpStore.entries()) {
    if (record.expiresAt <= now) {
      otpStore.delete(email);
    }
  }
}

export async function requestEmailOtp(rawEmail: string): Promise<{
  email: string;
  expiresInSeconds: number;
}> {
  pruneExpiredOtps();
  const email = normalizeEmail(rawEmail);
  const now = Date.now();

  const existing = otpStore.get(email);
  if (existing && now - existing.lastSentAt < OTP_RESEND_COOLDOWN_MS) {
    const remainingSeconds = Math.ceil(
      (OTP_RESEND_COOLDOWN_MS - (now - existing.lastSentAt)) / 1000
    );
    throw new AppError(
      `Vui lòng chờ ${remainingSeconds} giây trước khi yêu cầu gửi lại mã.`,
      429
    );
  }

  const otpCode = crypto.randomInt(100000, 1000000).toString();
  const record: OtpRecord = {
    codeHash: hashOtpCode(email, otpCode),
    expiresAt: now + OTP_TTL_MS,
    attempts: 0,
    lastSentAt: now,
  };

  otpStore.set(email, record);

  try {
    await sendOtpEmail(email, otpCode);
  } catch (error: unknown) {
    otpStore.delete(email);
    throw error;
  }

  return {
    email,
    expiresInSeconds: OTP_TTL_MS / 1000,
  };
}

export async function verifyEmailOtp(
  rawEmail: string,
  rawOtp: string
): Promise<GoogleLoginResult> {
  pruneExpiredOtps();
  const email = normalizeEmail(rawEmail);
  const otp = rawOtp.trim();
  const record = otpStore.get(email);

  if (!record) {
    throw new AppError(
      'Mã xác thực không tồn tại hoặc đã hết hạn. Vui lòng gửi lại mã mới.',
      400
    );
  }

  if (Date.now() > record.expiresAt) {
    otpStore.delete(email);
    throw new AppError(
      'Mã xác thực đã hết hạn (quá 5 phút). Vui lòng gửi lại mã mới.',
      400
    );
  }

  if (record.attempts >= OTP_MAX_ATTEMPTS) {
    otpStore.delete(email);
    throw new AppError(
      'Bạn đã nhập sai quá 5 lần. Vui lòng yêu cầu gửi lại mã mới.',
      429
    );
  }

  const candidateHash = hashOtpCode(email, otp);
  if (!isMatchingHash(record.codeHash, candidateHash)) {
    record.attempts += 1;
    const remaining = OTP_MAX_ATTEMPTS - record.attempts;
    if (remaining <= 0) {
      otpStore.delete(email);
      throw new AppError(
        'Bạn đã nhập sai quá 5 lần. Vui lòng yêu cầu gửi lại mã mới.',
        429
      );
    }
    throw new AppError(
      `Mã xác thực không chính xác. Bạn còn ${remaining} lần thử.`,
      400
    );
  }

  otpStore.delete(email);
  return loginOrCreateUserByEmail(email);
}
