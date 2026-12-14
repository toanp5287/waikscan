import { NextFunction, Request, Response } from 'express';
import { z } from 'zod';
import { AUTH_COOKIE_NAME } from '../middlewares/auth.middleware';
import {
  getCurrentUser,
  handleGoogleCodeLogin,
  signUserJwt,
} from '../services/auth.service';
import {
  consumeBridgeSession,
  saveBridgeSession,
} from '../services/bridge.service';
import { AppError } from '../utils/appError';

const NINETY_DAYS_MS = 90 * 24 * 60 * 60 * 1000;

const googleCodeBodySchema = z.object({
  code: z.string().min(1, 'Thiếu mã xác thực từ Google.'),
  bridgeSessionId: z.string().trim().min(8).max(128).optional(),
});

const bridgeStatusQuerySchema = z.object({
  sessionId: z.string().trim().min(1, 'Thiếu mã phiên bridge sessionId.'),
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
    const { code, bridgeSessionId } = googleCodeBodySchema.parse(
      req.body ?? {}
    );
    const result = await handleGoogleCodeLogin(code);

    if (bridgeSessionId) {
      saveBridgeSession(bridgeSessionId, result);
    }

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

export function bridgeStatusHandler(
  req: Request,
  res: Response,
  next: NextFunction
): void {
  try {
    const { sessionId } = bridgeStatusQuerySchema.parse(req.query);
    const result = consumeBridgeSession(sessionId);

    if (result.status === 'completed') {
      setAuthCookie(res, result.token);
    }

    res.status(200).json({
      success: true,
      message:
        result.status === 'completed'
          ? 'Đã hoàn tất đồng bộ đăng nhập từ Safari.'
          : 'Đang chờ xác thực đăng nhập.',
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
