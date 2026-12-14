import { NextFunction, Request, Response } from 'express';
import { z } from 'zod';
import { AUTH_COOKIE_NAME } from '../middlewares/auth.middleware';
import {
  getCurrentUser,
  handleGoogleCodeLogin,
  signUserJwt,
} from '../services/auth.service';
import { requestEmailOtp, verifyEmailOtp } from '../services/otp.service';
import { AppError } from '../utils/appError';

const NINETY_DAYS_MS = 90 * 24 * 60 * 60 * 1000;

const googleCodeBodySchema = z.object({
  code: z.string().min(1, 'Thiếu mã xác thực từ Google.'),
});

const sendOtpBodySchema = z.object({
  email: z.string().trim().email('Vui lòng nhập địa chỉ email hợp lệ.'),
});

const verifyOtpBodySchema = z.object({
  email: z.string().trim().email('Vui lòng nhập địa chỉ email hợp lệ.'),
  otp: z
    .string()
    .trim()
    .regex(/^\d{6}$/, 'Mã xác thực phải gồm đúng 6 chữ số.'),
});

function setAuthCookie(res: Response, token: string): void {
  res.cookie(AUTH_COOKIE_NAME, token, {
    httpOnly: true,
    secure: true,
    sameSite: 'none',
    maxAge: NINETY_DAYS_MS,
    path: '/',
  });
}

export async function googleCodeLogin(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const { code } = googleCodeBodySchema.parse(req.body ?? {});
    const result = await handleGoogleCodeLogin(code);

    setAuthCookie(res, result.token);
    res.status(200).json({
      success: true,
      message: 'Đăng nhập Google thành công.',
      data: result,
    });
  } catch (error: unknown) {
    next(error);
  }
}

export async function sendOtpHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const { email } = sendOtpBodySchema.parse(req.body ?? {});
    const result = await requestEmailOtp(email);

    res.status(200).json({
      success: true,
      message: 'Đã gửi mã xác thực 6 số tới email của bạn.',
      data: result,
    });
  } catch (error: unknown) {
    next(error);
  }
}

export async function verifyOtpHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const { email, otp } = verifyOtpBodySchema.parse(req.body ?? {});
    const result = await verifyEmailOtp(email, otp);

    setAuthCookie(res, result.token);
    res.status(200).json({
      success: true,
      message: 'Đăng nhập bằng mã xác thực thành công.',
      data: result,
    });
  } catch (error: unknown) {
    next(error);
  }
}

export function logoutHandler(_req: Request, res: Response): void {
  res.clearCookie(AUTH_COOKIE_NAME, {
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

export async function getMe(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    if (!req.userId) {
      throw new AppError('Vui lòng đăng nhập để tiếp tục.', 401);
    }

    const user = await getCurrentUser(req.userId);
    const sessionToken = signUserJwt(user.id);
    setAuthCookie(res, sessionToken);

    res.status(200).json({
      success: true,
      message: 'Lấy thông tin tài khoản thành công.',
      data: {
        ...user,
        token: sessionToken,
      },
    });
  } catch (error: unknown) {
    next(error);
  }
}
