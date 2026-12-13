import { NextFunction, Request, Response } from 'express';
import { z } from 'zod';
import { env } from '../config/env';
import {
  getCurrentUser,
  getGoogleAuthUrl,
  handleGoogleCallback,
} from '../services/auth.service';
import { AppError } from '../utils/appError';

const callbackQuerySchema = z.object({
  code: z.string().min(1, 'Thiếu mã xác thực từ Google.'),
});

export function redirectToGoogle(
  _req: Request,
  res: Response,
  next: NextFunction
): void {
  try {
    const authUrl = getGoogleAuthUrl();
    res.redirect(authUrl);
  } catch (error: unknown) {
    next(error);
  }
}

export async function googleCallback(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    if (typeof req.query.error === 'string') {
      const errorRedirect = new URL('/auth/callback', env.FRONTEND_URL);
      errorRedirect.searchParams.set('error', 'Đăng nhập Google đã bị hủy.');
      res.redirect(errorRedirect.toString());
      return;
    }

    const { code } = callbackQuerySchema.parse(req.query);
    const { token } = await handleGoogleCallback(code);

    const redirectUrl = new URL('/auth/callback', env.FRONTEND_URL);
    redirectUrl.searchParams.set('token', token);
    res.redirect(redirectUrl.toString());
  } catch (error: unknown) {
    next(error);
  }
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
    res.status(200).json({
      success: true,
      message: 'Lấy thông tin tài khoản thành công.',
      data: user,
    });
  } catch (error: unknown) {
    next(error);
  }
}
