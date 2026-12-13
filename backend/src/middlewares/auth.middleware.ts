import { NextFunction, Request, Response } from 'express';
import jwt from 'jsonwebtoken';
import { env } from '../config/env';
import { AppError } from '../utils/appError';

export interface JwtPayload {
  userId: string;
}

export function authMiddleware(
  req: Request,
  _res: Response,
  next: NextFunction
): void {
  const authHeader = req.headers.authorization;

  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    next(new AppError('Vui lòng đăng nhập để tiếp tục.', 401));
    return;
  }

  const token = authHeader.slice(7).trim();
  if (!token) {
    next(new AppError('Token xác thực không hợp lệ.', 401));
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
