import { NextFunction, Request, Response } from 'express';
import jwt from 'jsonwebtoken';
import { env } from '../config/env';
import { AppError } from '../utils/appError';

export interface JwtPayload {
  userId: string;
}

export const AUTH_COOKIE_NAME = 'walkscan_token';

function extractCookieToken(cookieHeader: string | undefined): string | null {
  if (!cookieHeader) return null;
  const parts = cookieHeader.split(';');
  for (const part of parts) {
    const [rawKey, ...rest] = part.trim().split('=');
    if (rawKey === AUTH_COOKIE_NAME) {
      const value = rest.join('=').trim();
      return value ? decodeURIComponent(value) : null;
    }
  }
  return null;
}

export function authMiddleware(
  req: Request,
  _res: Response,
  next: NextFunction
): void {
  const authHeader = req.headers.authorization;
  let token: string | null = null;

  if (authHeader && authHeader.startsWith('Bearer ')) {
    token = authHeader.slice(7).trim() || null;
  }

  if (!token) {
    token = extractCookieToken(req.headers.cookie);
  }

  if (!token) {
    next(new AppError('Vui lòng đăng nhập để tiếp tục.', 401));
    return;
  }

  try {
    const decoded = jwt.verify(token, env.JWT_SECRET) as JwtPayload;
    if (!decoded || typeof decoded.userId !== 'string') {
      next(new AppError('Phiên đăng nhập không hợp lệ.', 401));
      return;
    }

    req.userId = decoded.userId;
    next();
  } catch {
    next(new AppError('Phiên đăng nhập đã hết hạn hoặc không hợp lệ.', 401));
  }
}
