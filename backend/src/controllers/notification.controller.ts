import { NextFunction, Request, Response } from 'express';
import { z } from 'zod';
import { env } from '../config/env';
import {
  getUnreadNotifications,
  markNotificationsAsRead,
  removePushSubscription,
  sendDailyWorkoutReminders,
  sendTestPushNotification,
  upsertPushSubscription,
} from '../services/notification.service';
import { AppError } from '../utils/appError';

const subscribeBodySchema = z.object({
  endpoint: z.string().url('Endpoint đăng ký thông báo không hợp lệ.'),
  keys: z.object({
    p256dh: z.string().min(1, 'Thiếu khóa p256dh.'),
    auth: z.string().min(1, 'Thiếu khóa auth.'),
  }),
});

const unsubscribeBodySchema = z.object({
  endpoint: z.string().url('Endpoint không hợp lệ.').optional(),
});

const markReadBodySchema = z.object({
  ids: z.array(z.string().min(1)).max(100).optional(),
});

export async function subscribePushHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    if (!req.userId) {
      throw new AppError('Vui lòng đăng nhập để tiếp tục.', 401);
    }

    const payload = subscribeBodySchema.parse(req.body);
    const saved = await upsertPushSubscription(req.userId, payload);

    res.status(200).json({
      success: true,
      message: 'Đã bật nhắc nhở tập luyện hàng ngày thành công.',
      data: saved,
    });
  } catch (error: unknown) {
    next(error);
  }
}

export async function unsubscribePushHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    if (!req.userId) {
      throw new AppError('Vui lòng đăng nhập để tiếp tục.', 401);
    }

    const { endpoint } = unsubscribeBodySchema.parse(req.body ?? {});
    const result = await removePushSubscription(req.userId, endpoint);

    res.status(200).json({
      success: true,
      message: 'Đã tắt nhắc nhở tập luyện trên thiết bị này.',
      data: result,
    });
  } catch (error: unknown) {
    next(error);
  }
}

export async function testPushHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    if (!req.userId) {
      throw new AppError('Vui lòng đăng nhập để tiếp tục.', 401);
    }

    const summary = await sendTestPushNotification(req.userId);

    res.status(200).json({
      success: true,
      message:
        summary.sent > 0
          ? 'Đã gửi thông báo thử nghiệm tới thiết bị của bạn.'
          : 'Không thể gửi thông báo tới thiết bị đã đăng ký. Vui lòng bật lại thông báo.',
      data: summary,
    });
  } catch (error: unknown) {
    next(error);
  }
}

export async function getUnreadNotificationsHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    if (!req.userId) {
      throw new AppError('Vui lòng đăng nhập để tiếp tục.', 401);
    }

    const notifications = await getUnreadNotifications(req.userId);
    res.status(200).json({
      success: true,
      message: 'Lấy danh sách thông báo chưa đọc thành công.',
      data: notifications,
    });
  } catch (error: unknown) {
    next(error);
  }
}

export async function markNotificationsReadHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    if (!req.userId) {
      throw new AppError('Vui lòng đăng nhập để tiếp tục.', 401);
    }

    const { ids } = markReadBodySchema.parse(req.body ?? {});
    const result = await markNotificationsAsRead(req.userId, ids);

    res.status(200).json({
      success: true,
      message: 'Đã đánh dấu thông báo đã đọc.',
      data: result,
    });
  } catch (error: unknown) {
    next(error);
  }
}

export async function dailyWorkoutReminderCronHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const incomingSecret = req.header('x-cron-secret');
    if (!env.CRON_SECRET || !incomingSecret || incomingSecret !== env.CRON_SECRET) {
      throw new AppError('Không có quyền thực thi tác vụ nhắc nhở.', 401);
    }

    const summary = await sendDailyWorkoutReminders();

    res.status(200).json({
      success: true,
      message: 'Đã hoàn tất gửi thông báo nhắc nhở tập luyện hàng ngày.',
      data: summary,
    });
  } catch (error: unknown) {
    next(error);
  }
}
