"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.subscribePushHandler = subscribePushHandler;
exports.unsubscribePushHandler = unsubscribePushHandler;
exports.testPushHandler = testPushHandler;
exports.getUnreadNotificationsHandler = getUnreadNotificationsHandler;
exports.markNotificationsReadHandler = markNotificationsReadHandler;
exports.dailyWorkoutReminderCronHandler = dailyWorkoutReminderCronHandler;
const zod_1 = require("zod");
const env_1 = require("../config/env");
const notification_service_1 = require("../services/notification.service");
const appError_1 = require("../utils/appError");
const subscribeBodySchema = zod_1.z.object({
    endpoint: zod_1.z.string().url('Endpoint đăng ký thông báo không hợp lệ.'),
    keys: zod_1.z.object({
        p256dh: zod_1.z.string().min(1, 'Thiếu khóa p256dh.'),
        auth: zod_1.z.string().min(1, 'Thiếu khóa auth.'),
    }),
});
const unsubscribeBodySchema = zod_1.z.object({
    endpoint: zod_1.z.string().url('Endpoint không hợp lệ.').optional(),
});
const markReadBodySchema = zod_1.z.object({
    ids: zod_1.z.array(zod_1.z.string().min(1)).max(100).optional(),
});
async function subscribePushHandler(req, res, next) {
    try {
        if (!req.userId) {
            throw new appError_1.AppError('Vui lòng đăng nhập để tiếp tục.', 401);
        }
        const payload = subscribeBodySchema.parse(req.body);
        const saved = await (0, notification_service_1.upsertPushSubscription)(req.userId, payload);
        res.status(200).json({
            success: true,
            message: 'Đã bật nhắc nhở tập luyện hàng ngày thành công.',
            data: saved,
        });
    }
    catch (error) {
        next(error);
    }
}
async function unsubscribePushHandler(req, res, next) {
    try {
        if (!req.userId) {
            throw new appError_1.AppError('Vui lòng đăng nhập để tiếp tục.', 401);
        }
        const { endpoint } = unsubscribeBodySchema.parse(req.body ?? {});
        const result = await (0, notification_service_1.removePushSubscription)(req.userId, endpoint);
        res.status(200).json({
            success: true,
            message: 'Đã tắt nhắc nhở tập luyện trên thiết bị này.',
            data: result,
        });
    }
    catch (error) {
        next(error);
    }
}
async function testPushHandler(req, res, next) {
    try {
        if (!req.userId) {
            throw new appError_1.AppError('Vui lòng đăng nhập để tiếp tục.', 401);
        }
        const summary = await (0, notification_service_1.sendTestPushNotification)(req.userId);
        res.status(200).json({
            success: true,
            message: summary.sent > 0
                ? 'Đã gửi thông báo thử nghiệm tới thiết bị của bạn.'
                : 'Không thể gửi thông báo tới thiết bị đã đăng ký. Vui lòng bật lại thông báo.',
            data: summary,
        });
    }
    catch (error) {
        next(error);
    }
}
async function getUnreadNotificationsHandler(req, res, next) {
    try {
        if (!req.userId) {
            throw new appError_1.AppError('Vui lòng đăng nhập để tiếp tục.', 401);
        }
        const notifications = await (0, notification_service_1.getUnreadNotifications)(req.userId);
        res.status(200).json({
            success: true,
            message: 'Lấy danh sách thông báo chưa đọc thành công.',
            data: notifications,
        });
    }
    catch (error) {
        next(error);
    }
}
async function markNotificationsReadHandler(req, res, next) {
    try {
        if (!req.userId) {
            throw new appError_1.AppError('Vui lòng đăng nhập để tiếp tục.', 401);
        }
        const { ids } = markReadBodySchema.parse(req.body ?? {});
        const result = await (0, notification_service_1.markNotificationsAsRead)(req.userId, ids);
        res.status(200).json({
            success: true,
            message: 'Đã đánh dấu thông báo đã đọc.',
            data: result,
        });
    }
    catch (error) {
        next(error);
    }
}
async function dailyWorkoutReminderCronHandler(req, res, next) {
    try {
        const incomingSecret = req.header('x-cron-secret');
        if (!env_1.env.CRON_SECRET || !incomingSecret || incomingSecret !== env_1.env.CRON_SECRET) {
            throw new appError_1.AppError('Không có quyền thực thi tác vụ nhắc nhở.', 401);
        }
        const summary = await (0, notification_service_1.sendDailyWorkoutReminders)();
        res.status(200).json({
            success: true,
            message: 'Đã hoàn tất gửi thông báo nhắc nhở tập luyện hàng ngày.',
            data: summary,
        });
    }
    catch (error) {
        next(error);
    }
}
