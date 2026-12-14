import { NextFunction, Request, Response } from 'express';
import { z } from 'zod';
import {
  addComment,
  deleteComment,
  toggleReaction,
} from '../services/scanSocial.service';
import { AppError } from '../utils/appError';

const scanIdParamSchema = z.object({
  id: z.string().min(1, 'Thiếu mã ảnh quét.'),
});

const commentParamSchema = z.object({
  id: z.string().min(1, 'Thiếu mã ảnh quét.'),
  commentId: z.string().min(1, 'Thiếu mã bình luận.'),
});

const reactionBodySchema = z
  .object({
    squadId: z.string().min(1).optional(),
    groupId: z.string().min(1).optional(),
    type: z.enum(['LIKE', 'HEART', 'HAHA'], {
      message: 'Loại biểu cảm không hợp lệ (chỉ hỗ trợ LIKE, HEART, HAHA).',
    }),
  })
  .refine((data) => Boolean(data.squadId || data.groupId), {
    message: 'Thiếu mã tổ đội (squadId).',
  });

const commentBodySchema = z
  .object({
    squadId: z.string().min(1).optional(),
    groupId: z.string().min(1).optional(),
    content: z
      .string()
      .trim()
      .min(1, 'Nội dung bình luận không được để trống.')
      .max(300, 'Nội dung bình luận tối đa 300 ký tự.'),
    parentId: z
      .string()
      .uuid('Mã bình luận gốc không hợp lệ.')
      .optional()
      .nullable(),
  })
  .refine((data) => Boolean(data.squadId || data.groupId), {
    message: 'Thiếu mã tổ đội (squadId).',
  });

export async function toggleReactionHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    if (!req.userId) {
      throw new AppError('Vui lòng đăng nhập để tiếp tục.', 401);
    }

    const { id } = scanIdParamSchema.parse(req.params);
    const body = reactionBodySchema.parse(req.body);
    const squadId = (body.squadId ?? body.groupId) as string;
    const result = await toggleReaction(req.userId, id, squadId, body.type);

    res.status(200).json({
      success: true,
      message: 'Cập nhật cảm xúc thành công.',
      data: result,
    });
  } catch (error: unknown) {
    next(error);
  }
}

export async function addCommentHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    if (!req.userId) {
      throw new AppError('Vui lòng đăng nhập để tiếp tục.', 401);
    }

    const { id } = scanIdParamSchema.parse(req.params);
    const body = commentBodySchema.parse(req.body);
    const squadId = (body.squadId ?? body.groupId) as string;
    const comment = await addComment(
      req.userId,
      id,
      squadId,
      body.content,
      body.parentId
    );

    res.status(201).json({
      success: true,
      message: 'Đã gửi bình luận.',
      data: comment,
    });
  } catch (error: unknown) {
    next(error);
  }
}

export async function deleteCommentHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    if (!req.userId) {
      throw new AppError('Vui lòng đăng nhập để tiếp tục.', 401);
    }

    const { id, commentId } = commentParamSchema.parse(req.params);
    const deleted = await deleteComment(req.userId, id, commentId);

    res.status(200).json({
      success: true,
      message: 'Đã xóa bình luận.',
      data: deleted,
    });
  } catch (error: unknown) {
    next(error);
  }
}
