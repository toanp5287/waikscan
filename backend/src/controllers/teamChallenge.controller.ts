import { NextFunction, Request, Response } from 'express';
import { z } from 'zod';
import {
  createTeamChallenge,
  deleteTeamChallenge,
  getTeamChallenges,
} from '../services/teamChallenge.service';
import { AppError } from '../utils/appError';

const teamIdParamSchema = z.object({
  teamId: z.string().min(1, 'Thiếu mã tổ đội.'),
});

const challengeParamSchema = z.object({
  teamId: z.string().min(1, 'Thiếu mã tổ đội.'),
  challengeId: z.string().min(1, 'Thiếu mã thử thách.'),
});

const createChallengeBodySchema = z
  .object({
    title: z
      .string()
      .trim()
      .min(2, 'Tên thử thách cần ít nhất 2 ký tự.')
      .max(60, 'Tên thử thách tối đa 60 ký tự.'),
    metricType: z.enum(['DISTANCE', 'CALORIES', 'WORKOUTS'], {
      message: 'Loại mục tiêu không hợp lệ.',
    }),
    targetValue: z
      .number({ message: 'Mục tiêu phải là một số hợp lệ.' })
      .positive('Mục tiêu phải lớn hơn 0.')
      .max(1_000_000, 'Mục tiêu vượt quá giới hạn cho phép.'),
    durationDays: z
      .number()
      .int('Số ngày phải là số nguyên.')
      .min(1, 'Thời hạn tối thiểu là 1 ngày.')
      .max(90, 'Thời hạn tối đa là 90 ngày.')
      .optional(),
    endDate: z.string().datetime().optional(),
  })
  .refine((data) => Boolean(data.durationDays || data.endDate), {
    message: 'Vui lòng chọn thời hạn thử thách.',
  });

export async function getTeamChallengesHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    if (!req.userId) {
      throw new AppError('Vui lòng đăng nhập để tiếp tục.', 401);
    }

    const { teamId } = teamIdParamSchema.parse(req.params);
    const challenges = await getTeamChallenges(req.userId, teamId);

    res.status(200).json({
      success: true,
      message: 'Lấy danh sách thử thách tổ đội thành công.',
      data: challenges,
    });
  } catch (error: unknown) {
    next(error);
  }
}

export async function createTeamChallengeHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    if (!req.userId) {
      throw new AppError('Vui lòng đăng nhập để tiếp tục.', 401);
    }

    const { teamId } = teamIdParamSchema.parse(req.params);
    const body = createChallengeBodySchema.parse(req.body ?? {});

    const challenge = await createTeamChallenge(req.userId, teamId, {
      title: body.title,
      metricType: body.metricType,
      targetValue: body.targetValue,
      durationDays: body.durationDays,
      endDate: body.endDate ? new Date(body.endDate) : undefined,
    });

    res.status(201).json({
      success: true,
      message: 'Tạo thử thách tổ đội thành công.',
      data: challenge,
    });
  } catch (error: unknown) {
    next(error);
  }
}

export async function deleteTeamChallengeHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    if (!req.userId) {
      throw new AppError('Vui lòng đăng nhập để tiếp tục.', 401);
    }

    const { teamId, challengeId } = challengeParamSchema.parse(req.params);
    const result = await deleteTeamChallenge(req.userId, teamId, challengeId);

    res.status(200).json({
      success: true,
      message: 'Đã xóa thử thách tổ đội.',
      data: result,
    });
  } catch (error: unknown) {
    next(error);
  }
}
