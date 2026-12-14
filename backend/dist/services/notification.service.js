"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.upsertPushSubscription = upsertPushSubscription;
exports.removePushSubscription = removePushSubscription;
exports.sendTestPushNotification = sendTestPushNotification;
exports.sendDailyWorkoutReminders = sendDailyWorkoutReminders;
const web_push_1 = __importDefault(require("web-push"));
const env_1 = require("../config/env");
const prisma_1 = require("../config/prisma");
const appError_1 = require("../utils/appError");
const date_util_1 = require("../utils/date.util");
let vapidConfigured = false;
function ensureVapidConfigured() {
    if (vapidConfigured) {
        return;
    }
    if (!env_1.env.VAPID_SUBJECT || !env_1.env.VAPID_PUBLIC_KEY || !env_1.env.VAPID_PRIVATE_KEY) {
        throw new appError_1.AppError('Hệ thống chưa được cấu hình khóa VAPID cho Web Push Notification.', 500);
    }
    web_push_1.default.setVapidDetails(env_1.env.VAPID_SUBJECT, env_1.env.VAPID_PUBLIC_KEY, env_1.env.VAPID_PRIVATE_KEY);
    vapidConfigured = true;
}
function extractWebPushStatusCode(error) {
    if (typeof error === 'object' &&
        error !== null &&
        'statusCode' in error &&
        typeof error.statusCode === 'number') {
        return error.statusCode;
    }
    return null;
}
async function sendToSingleSubscription(sub, payload) {
    try {
        await web_push_1.default.sendNotification({
            endpoint: sub.endpoint,
            keys: {
                p256dh: sub.p256dh,
                auth: sub.auth,
            },
        }, JSON.stringify(payload));
        return { sent: true, removed: false };
    }
    catch (error) {
        const statusCode = extractWebPushStatusCode(error);
        if (statusCode === 410 || statusCode === 404) {
            await prisma_1.prisma.pushSubscription.deleteMany({
                where: { id: sub.id },
            });
            return { sent: false, removed: true };
        }
        console.error('[WebPush Error]', {
            subscriptionId: sub.id,
            statusCode,
            message: error instanceof Error ? error.message : 'Unknown error',
        });
        return { sent: false, removed: false };
    }
}
async function upsertPushSubscription(userId, input) {
    const saved = await prisma_1.prisma.pushSubscription.upsert({
        where: { endpoint: input.endpoint },
        update: {
            userId,
            p256dh: input.keys.p256dh,
            auth: input.keys.auth,
        },
        create: {
            userId,
            endpoint: input.endpoint,
            p256dh: input.keys.p256dh,
            auth: input.keys.auth,
        },
        select: {
            id: true,
            endpoint: true,
        },
    });
    return saved;
}
async function removePushSubscription(userId, endpoint) {
    const result = await prisma_1.prisma.pushSubscription.deleteMany({
        where: endpoint ? { userId, endpoint } : { userId },
    });
    return { deletedCount: result.count };
}
async function sendTestPushNotification(userId) {
    ensureVapidConfigured();
    const subscriptions = await prisma_1.prisma.pushSubscription.findMany({
        where: { userId },
        select: {
            id: true,
            endpoint: true,
            p256dh: true,
            auth: true,
        },
    });
    if (subscriptions.length === 0) {
        throw new appError_1.AppError('Chưa có thiết bị nào đăng ký nhận thông báo cho tài khoản này.', 400);
    }
    const payload = {
        title: 'WalkScan — Thông báo hoạt động tốt! ✅',
        body: 'Bạn sẽ nhận được lời nhắc giữ chuỗi tập luyện hàng ngày trên thiết bị này.',
        url: '/',
        tag: 'walkscan-test-reminder',
    };
    const results = await Promise.all(subscriptions.map((sub) => sendToSingleSubscription(sub, payload)));
    return results.reduce((acc, item) => ({
        sent: acc.sent + (item.sent ? 1 : 0),
        failed: acc.failed + (item.sent ? 0 : 1),
        removed: acc.removed + (item.removed ? 1 : 0),
    }), { sent: 0, failed: 0, removed: 0 });
}
async function sendDailyWorkoutReminders() {
    ensureVapidConfigured();
    const now = new Date();
    const todayVn = (0, date_util_1.getVietnamDateString)(now);
    const dayRange = (0, date_util_1.getVietnamDayRange)(todayVn);
    if (!dayRange) {
        throw new appError_1.AppError('Không thể xác định khung giờ hôm nay (Asia/Ho_Chi_Minh).', 500);
    }
    const usersToRemind = await prisma_1.prisma.user.findMany({
        where: {
            pushSubscriptions: {
                some: {},
            },
            scans: {
                none: {
                    scannedAt: {
                        gte: dayRange.start,
                        lte: now,
                    },
                },
            },
        },
        select: {
            id: true,
            currentStreak: true,
            pushSubscriptions: {
                select: {
                    id: true,
                    endpoint: true,
                    p256dh: true,
                    auth: true,
                },
            },
        },
    });
    let sent = 0;
    let failed = 0;
    let removed = 0;
    await Promise.all(usersToRemind.map(async (user) => {
        const payload = user.currentStreak > 0
            ? {
                title: `🔥 Chuỗi ${user.currentStreak} ngày sắp đứt!`,
                body: 'Hôm nay bạn chưa quét ảnh tập luyện. Chụp ngay để giữ lửa nhé!',
                url: '/',
                tag: `walkscan-daily-${todayVn}`,
            }
            : {
                title: '🏃 Đến giờ vận động rồi!',
                body: 'Hôm nay bạn chưa có buổi tập nào. Mở WalkScan để bắt đầu chuỗi mới nhé!',
                url: '/',
                tag: `walkscan-daily-${todayVn}`,
            };
        const deliveryResults = await Promise.all(user.pushSubscriptions.map((sub) => sendToSingleSubscription(sub, payload)));
        for (const res of deliveryResults) {
            if (res.sent) {
                sent += 1;
            }
            else {
                failed += 1;
            }
            if (res.removed) {
                removed += 1;
            }
        }
    }));
    return {
        date: todayVn,
        eligibleUsers: usersToRemind.length,
        sent,
        failed,
        removed,
    };
}
