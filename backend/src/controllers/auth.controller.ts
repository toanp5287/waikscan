import { NextFunction, Request, Response } from 'express';
import { z } from 'zod';
import { env } from '../config/env';
import {
  getCurrentUser,
  getGoogleAuthUrl,
  handleGoogleCallback,
} from '../services/auth.service';
import { AppError } from '../utils/appError';

const MOBILE_STATE_VALUE = 'platform=mobile';
const MOBILE_DEEP_LINK_CALLBACK = 'walkscan://auth/callback';

const callbackQuerySchema = z.object({
  code: z.string().min(1, 'Thiếu mã xác thực từ Google.'),
});

function buildAuthCallbackUrl(
  isMobile: boolean,
  params: { token?: string; error?: string }
): string {
  const redirectUrl = isMobile
    ? new URL(MOBILE_DEEP_LINK_CALLBACK)
    : new URL('/auth/callback', env.FRONTEND_URL);

  if (params.token) {
    redirectUrl.searchParams.set('token', params.token);
  }
  if (params.error) {
    redirectUrl.searchParams.set('error', params.error);
  }

  return redirectUrl.toString();
}

export function redirectToGoogle(
  req: Request,
  res: Response,
  next: NextFunction
): void {
  try {
    const isMobile = req.query.platform === 'mobile';
    const authUrl = getGoogleAuthUrl(isMobile ? MOBILE_STATE_VALUE : undefined);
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
    const isMobile = req.query.state === MOBILE_STATE_VALUE;

    if (typeof req.query.error === 'string') {
      res.redirect(
        buildAuthCallbackUrl(isMobile, {
          error: 'Đăng nhập Google đã bị hủy.',
        })
      );
      return;
    }

    const { code } = callbackQuerySchema.parse(req.query);
    const { token } = await handleGoogleCallback(code);

    res.redirect(buildAuthCallbackUrl(isMobile, { token }));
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
