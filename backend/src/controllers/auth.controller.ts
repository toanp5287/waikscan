import { NextFunction, Request, Response } from 'express';
import { z } from 'zod';
import { env } from '../config/env';
import { AUTH_COOKIE_NAME } from '../middlewares/auth.middleware';
import {
  getCurrentUser,
  getGoogleAuthUrl,
  handleGoogleCallback,
  handleGoogleCodeLogin,
  handleGoogleGisLogin,
  signUserJwt,
} from '../services/auth.service';
import { AppError } from '../utils/appError';

const MOBILE_STATE_VALUE = 'platform=mobile';
const MOBILE_DEEP_LINK_CALLBACK = 'walkscan://auth/callback';
const NINETY_DAYS_MS = 90 * 24 * 60 * 60 * 1000;

const callbackQuerySchema = z.object({
  code: z.string().min(1, 'Thiếu mã xác thực từ Google.'),
});

const googleCodeBodySchema = z.object({
  code: z.string().min(1, 'Thiếu mã xác thực từ Google.'),
});

const gisLoginBodySchema = z
  .object({
    credential: z.string().min(1).optional(),
    accessToken: z.string().min(1).optional(),
  })
  .refine((data) => Boolean(data.credential || data.accessToken), {
    message: 'Thiếu token xác thực từ Google.',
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

function buildAuthCallbackUrl(
  isMobile: boolean,
  params: { token?: string; error?: string }
): string {
  const redirectUrl = isMobile
    ? new URL(MOBILE_DEEP_LINK_CALLBACK)
    : new URL('/auth/callback', env.FRONTEND_URL);

  if (params.error) {
    redirectUrl.searchParams.set('error', params.error);
    return redirectUrl.toString();
  }

  if (params.token) {
    if (isMobile) {
      redirectUrl.searchParams.set('token', params.token);
    } else {
      redirectUrl.hash = `token=${encodeURIComponent(params.token)}`;
    }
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

    setAuthCookie(res, token);
    res.redirect(buildAuthCallbackUrl(isMobile, { token }));
  } catch (error: unknown) {
    next(error);
  }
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

export async function googleCredentialLogin(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const body = gisLoginBodySchema.parse(req.body ?? {});
    const result = await handleGoogleGisLogin(body);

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

export function logoutHandler(
  _req: Request,
  res: Response
): void {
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
