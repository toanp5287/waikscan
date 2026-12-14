"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.upsertPushSubscription = upsertPushSubscription;
exports.removePushSubscription = removePushSubscription;
exports.sendTestPushNotification = sendTestPushNotification;
exports.sendDailyWorkoutReminders = sendDailyWorkoutReminders;
exports.sendPushToGroupMembers = sendPushToGroupMembers;
exports.notifyTeamMembers = notifyTeamMembers;
exports.notifyTeamsAfterUserScan = notifyTeamsAfterUserScan;
exports.getUnreadNotifications = getUnreadNotifications;
exports.markNotificationsAsRead = markNotificationsAsRead;
const env_1 = require("../config/env");
const prisma_1 = require("../config/prisma");
const appError_1 = require("../utils/appError");
const date_util_1 = require("../utils/date.util");
let cachedWebPush = null;
let vapidConfigured = false;
function normalizeVapidSubject(raw) {
    const cleaned = raw.trim().replace(/^["']|["']$/g, '').trim();
    if (!cleaned) {
        return 'mailto:admin@walkscan.app';
    }
    if (cleaned.startsWith('mailto:') ||
        cleaned.startsWith('https://') ||
        cleaned.startsWith('http://')) {
        return cleaned;
    }
    return `mailto:${cleaned}`;
}
async function getWebPushClient() {
    if (!cachedWebPush) {
        // Dùng dynamic import native để tương thích web-push v4 (ESM) trong project CommonJS trên mọi phiên bản Node
        const dynamicImport = new Function('specifier', 'return import(specifier)');
        const loaded = await dynamicImport('web-push');
        const resolved = loaded.default ?? loaded;
        if (!resolved || typeof resolved.setVapidDetails !== 'function') {
            throw new appError_1.AppError('Không thể khởi tạo thư viện gửi thông báo Web Push.', 500);
        }
        cachedWebPush = resolved;
    }
    if (!vapidConfigured) {
        const publicKey = env_1.env.VAPID_PUBLIC_KEY.trim();
        const privateKey = env_1.env.VAPID_PRIVATE_KEY.trim();
        const subject = normalizeVapidSubject(env_1.env.VAPID_SUBJECT);
        if (!publicKey || !privateKey) {
            throw new appError_1.AppError('Hệ thống chưa được cấu hình khóa VAPID cho Web Push Notification.', 500);
        }
        try {
            cachedWebPush.setVapidDetails(subject, publicKey, privateKey);
            vapidConfigured = true;
        }
        catch (error) {
            console.error('[WebPush VAPID Config Error]', error);
            throw new appError_1.AppError('Cấu hình khóa VAPID không hợp lệ. Vui lòng kiểm tra VAPID_SUBJECT, VAPID_PUBLIC_KEY và VAPID_PRIVATE_KEY.', 500);
        }
    }
    return cachedWebPush;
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
async function sendToSingleSubscription(webpush, sub, payload) {
    try {
        await webpush.sendNotification({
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
    const webpush = await getWebPushClient();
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
        title: '🐾 Walky chào bạn! Thông báo đã sẵn sàng',
        body: 'Walky sẽ nhắc bạn mỗi tối nếu quên quét ảnh máy chạy bộ để giữ lửa chuỗi nhé!',
        url: '/',
        tag: 'walkscan-test-reminder',
    };
    const results = await Promise.all(subscriptions.map((sub) => sendToSingleSubscription(webpush, sub, payload)));
    return results.reduce((acc, item) => ({
        sent: acc.sent + (item.sent ? 1 : 0),
        failed: acc.failed + (item.sent ? 0 : 1),
        removed: acc.removed + (item.removed ? 1 : 0),
    }), { sent: 0, failed: 0, removed: 0 });
}
async function sendDailyWorkoutReminders() {
    const webpush = await getWebPushClient();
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
                title: `🔥 Walky nhắc nè: Chuỗi ${user.currentStreak} ngày sắp đứt rồi!`,
                body: 'Chụp ảnh máy chạy bộ ngay hôm nay để cùng Walky giữ lửa nha!',
                url: '/',
                tag: `walkscan-daily-${todayVn}`,
            }
            : {
                title: '🐾 Walky đang chờ bạn vận động nè!',
                body: 'Hôm nay chưa thấy buổi tập nào đâu. Mở WalkScan quét ảnh bắt đầu chuỗi mới nhé!',
                url: '/',
                tag: `walkscan-daily-${todayVn}`,
            };
        const deliveryResults = await Promise.all(user.pushSubscriptions.map((sub) => sendToSingleSubscription(webpush, sub, payload)));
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
async function sendPushToGroupMembers({ groupId, excludeUserId, title, body, url, tag, }) {
    try {
        const subscriptions = await prisma_1.prisma.pushSubscription.findMany({
            where: {
                ...(excludeUserId ? { userId: { not: excludeUserId } } : {}),
                user: {
                    memberships: {
                        some: { squadId: groupId },
                    },
                },
            },
            select: {
                id: true,
                endpoint: true,
                p256dh: true,
                auth: true,
            },
        });
        if (subscriptions.length === 0) {
            return { sent: 0, failed: 0, removed: 0 };
        }
        const webpush = await getWebPushClient();
        const payload = {
            title,
            body,
            url: url || `/squads/${groupId}`,
            tag: tag || `walkscan-group-${groupId}`,
        };
        const results = await Promise.all(subscriptions.map((sub) => sendToSingleSubscription(webpush, sub, payload)));
        return results.reduce((acc, item) => ({
            sent: acc.sent + (item.sent ? 1 : 0),
            failed: acc.failed + (item.sent ? 0 : 1),
            removed: acc.removed + (item.removed ? 1 : 0),
        }), { sent: 0, failed: 0, removed: 0 });
    }
    catch (error) {
        console.error('[WebPush Group Broadcast Error]', {
            groupId,
            message: error instanceof Error ? error.message : 'Unknown error',
        });
        return { sent: 0, failed: 0, removed: 0 };
    }
}
function normalizeNotificationType(raw) {
    if (raw === 'TEAM_JOIN' ||
        raw === 'CHALLENGE_CREATED' ||
        raw === 'CHALLENGE_COMPLETED' ||
        raw === 'TEAM_SCAN') {
        return raw;
    }
    return 'TEAM_SCAN';
}
async function notifyTeamMembers({ teamId, excludeUserId, type, title, message, }) {
    try {
        const members = await prisma_1.prisma.squadMember.findMany({
            where: {
                squadId: teamId,
                ...(excludeUserId ? { userId: { not: excludeUserId } } : {}),
            },
            select: { userId: true },
        });
        if (members.length === 0) {
            return {
                created: 0,
                push: { sent: 0, failed: 0, removed: 0 },
            };
        }
        const recipientIds = members.map((m) => m.userId);
        await prisma_1.prisma.notification.createMany({
            data: recipientIds.map((uid) => ({
                userId: uid,
                type,
                title,
                message,
                teamId,
            })),
        });
        if (!env_1.env.VAPID_PUBLIC_KEY.trim() || !env_1.env.VAPID_PRIVATE_KEY.trim()) {
            return {
                created: recipientIds.length,
                push: { sent: 0, failed: 0, removed: 0 },
            };
        }
        const subscriptions = await prisma_1.prisma.pushSubscription.findMany({
            where: {
                userId: { in: recipientIds },
            },
            select: {
                id: true,
                endpoint: true,
                p256dh: true,
                auth: true,
            },
        });
        if (subscriptions.length === 0) {
            return {
                created: recipientIds.length,
                push: { sent: 0, failed: 0, removed: 0 },
            };
        }
        const webpush = await getWebPushClient();
        const payload = {
            title,
            body: message,
            message,
            teamId,
            url: `/squads/${teamId}`,
            tag: `walkscan-${type.toLowerCase()}-${teamId}`,
        };
        const results = await Promise.all(subscriptions.map((sub) => sendToSingleSubscription(webpush, sub, payload)));
        const push = results.reduce((acc, item) => ({
            sent: acc.sent + (item.sent ? 1 : 0),
            failed: acc.failed + (item.sent ? 0 : 1),
            removed: acc.removed + (item.removed ? 1 : 0),
        }), { sent: 0, failed: 0, removed: 0 });
        return { created: recipientIds.length, push };
    }
    catch (error) {
        console.error('[NotifyTeamMembers Error]', {
            teamId,
            type,
            message: error instanceof Error ? error.message : 'Unknown error',
        });
        return {
            created: 0,
            push: { sent: 0, failed: 0, removed: 0 },
        };
    }
}
async function notifyTeamsAfterUserScan(userId, distanceKm, calories) {
    try {
        const user = await prisma_1.prisma.user.findUnique({
            where: { id: userId },
            select: {
                name: true,
                memberships: {
                    select: { squadId: true },
                },
            },
        });
        if (!user || user.memberships.length === 0) {
            return;
        }
        const metricSummary = distanceKm !== null && distanceKm > 0
            ? `${Number.isInteger(distanceKm) ? distanceKm : distanceKm.toFixed(1)} km`
            : `${Math.round(calories)} kcal`;
        await Promise.all(user.memberships.map((m) => notifyTeamMembers({
            teamId: m.squadId,
            excludeUserId: userId,
            type: 'TEAM_SCAN',
            title: 'Đồng đội đã lên lịch!',
            message: `${user.name} vừa hoàn thành buổi tập (${metricSummary}).`,
        })));
    }
    catch (error) {
        console.error('[NotifyTeamsAfterScan Error]', error);
    }
}
async function getUnreadNotifications(userId) {
    const rows = await prisma_1.prisma.notification.findMany({
        where: {
            userId,
            isRead: false,
        },
        orderBy: { createdAt: 'desc' },
        take: 20,
        select: {
            id: true,
            userId: true,
            type: true,
            title: true,
            message: true,
            teamId: true,
            isRead: true,
            createdAt: true,
        },
    });
    return rows.map((row) => ({
        ...row,
        type: normalizeNotificationType(row.type),
    }));
}
async function markNotificationsAsRead(userId, ids) {
    const result = await prisma_1.prisma.notification.updateMany({
        where: {
            userId,
            isRead: false,
            ...(ids && ids.length > 0 ? { id: { in: ids } } : {}),
        },
        data: { isRead: true },
    });
    return { updatedCount: result.count };
}
