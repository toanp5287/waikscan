import { NextFunction, Request, Response } from 'express';
import { z } from 'zod';
import {
  createSquad,
  getSquadDailyFeed,
  getSquadInviteInfo,
  getUserSquads,
  joinSquadByCode,
  leaveSquad,
} from '../services/squad.service';
import { AppError } from '../utils/appError';

const createSquadBodySchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, 'Tên nhóm phải có ít nhất 2 ký tự.')
    .max(40, 'Tên nhóm tối đa 40 ký tự.'),
  maxMembers: z
    .number()
    .int('Số thành viên phải là số nguyên.')
    .min(2, 'Nhóm cần tối thiểu 2 thành viên.')
    .max(6, 'Nhóm tối đa 6 thành viên.')
    .optional(),
});

const inviteCodeParamSchema = z.object({
  inviteCode: z
    .string()
    .trim()
    .transform((val) => val.toUpperCase())
    .pipe(z.string().length(6, 'Mã mời nhóm phải gồm đúng 6 ký tự.')),
});

const joinSquadBodySchema = z.object({
  inviteCode: z
    .string()
    .trim()
    .transform((val) => val.toUpperCase())
    .pipe(z.string().length(6, 'Mã mời nhóm phải gồm đúng 6 ký tự.')),
});

const squadIdParamSchema = z.object({
  id: z.string().min(1, 'Thiếu mã nhóm.'),
});

const squadFeedQuerySchema = z.object({
  date: z
    .string()
    .trim()
    .regex(/^\d{4}-\d{2}-\d{2}$/, 'Ngày không hợp lệ (định dạng YYYY-MM-DD).')
    .optional(),
});

export async function getSquadInviteInfoHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const { inviteCode } = inviteCodeParamSchema.parse(req.params);
    const info = await getSquadInviteInfo(inviteCode);

    res.status(200).json({
      success: true,
      message: 'Lấy thông tin lời mời tổ đội thành công.',
      data: info,
    });
  } catch (error: unknown) {
    next(error);
  }
}

export async function getSquadsHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    if (!req.userId) {
      throw new AppError('Vui lòng đăng nhập để tiếp tục.', 401);
    }

    const squads = await getUserSquads(req.userId);
    res.status(200).json({
      success: true,
      message: 'Lấy danh sách tổ đội thành công.',
      data: squads,
    });
  } catch (error: unknown) {
    next(error);
  }
}

export async function createSquadHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    if (!req.userId) {
      throw new AppError('Vui lòng đăng nhập để tiếp tục.', 401);
    }

    const body = createSquadBodySchema.parse(req.body);
    const squad = await createSquad(req.userId, body);

    res.status(201).json({
      success: true,
      message: 'Tạo tổ đội thành công.',
      data: squad,
    });
  } catch (error: unknown) {
    next(error);
  }
}

export async function joinSquadHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    if (!req.userId) {
      throw new AppError('Vui lòng đăng nhập để tiếp tục.', 401);
    }

    const { inviteCode } = joinSquadBodySchema.parse(req.body);
    const squad = await joinSquadByCode(req.userId, inviteCode);

    res.status(200).json({
      success: true,
      message: 'Tham gia tổ đội thành công.',
      data: squad,
    });
  } catch (error: unknown) {
    next(error);
  }
}

export async function getSquadFeedHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    if (!req.userId) {
      throw new AppError('Vui lòng đăng nhập để tiếp tục.', 401);
    }

    const { id } = squadIdParamSchema.parse(req.params);
    const { date } = squadFeedQuerySchema.parse(req.query);
    const feed = await getSquadDailyFeed(req.userId, id, date);

    res.status(200).json({
      success: true,
      message: 'Lấy danh sách ảnh quét của tổ đội thành công.',
      data: feed,
    });
  } catch (error: unknown) {
    next(error);
  }
}

export async function leaveSquadHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    if (!req.userId) {
      throw new AppError('Vui lòng đăng nhập để tiếp tục.', 401);
    }

    const { id } = squadIdParamSchema.parse(req.params);
    const result = await leaveSquad(req.userId, id);

    res.status(200).json({
      success: true,
      message: result.dissolved
        ? 'Bạn đã rời nhóm và nhóm đã được giải tán.'
        : 'Rời tổ đội thành công.',
      data: result,
    });
  } catch (error: unknown) {
    next(error);
  }
}
