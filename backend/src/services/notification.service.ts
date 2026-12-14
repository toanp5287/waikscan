import webpush from 'web-push';
import { env } from '../config/env';
import { prisma } from '../config/prisma';
import { AppError } from '../utils/appError';
import { getVietnamDateString, getVietnamDayRange } from '../utils/date.util';

export interface PushSubscriptionInput {
  endpoint: string;
  keys: {
    p256dh: string;
    auth: string;
  };
}

export interface PushNotificationPayload {
  title: string;
  body: string;
  url?: string;
  tag?: string;
}

export interface SendPushSummary {
  sent: number;
  failed: number;
  removed: number;
}

export interface DailyReminderSummary extends SendPushSummary {
  date: string;
  eligibleUsers: number;
}

interface StoredPushSubscription {
  id: string;
  endpoint: string;
  p256dh: string;
  auth: string;
}

let vapidConfigured = false;

function ensureVapidConfigured(): void {
  if (vapidConfigured) {
    return;
  }

  if (!env.VAPID_SUBJECT || !env.VAPID_PUBLIC_KEY || !env.VAPID_PRIVATE_KEY) {
    throw new AppError(
      'Hệ thống chưa được cấu hình khóa VAPID cho Web Push Notification.',
      500
    );
  }

  webpush.setVapidDetails(
    env.VAPID_SUBJECT,
    env.VAPID_PUBLIC_KEY,
    env.VAPID_PRIVATE_KEY
  );
  vapidConfigured = true;
}

function extractWebPushStatusCode(error: unknown): number | null {
  if (
    typeof error === 'object' &&
    error !== null &&
    'statusCode' in error &&
    typeof (error as { statusCode: unknown }).statusCode === 'number'
  ) {
    return (error as { statusCode: number }).statusCode;
  }
  return null;
}

async function sendToSingleSubscription(
  sub: StoredPushSubscription,
  payload: PushNotificationPayload
): Promise<{ sent: boolean; removed: boolean }> {
  try {
    await webpush.sendNotification(
      {
        endpoint: sub.endpoint,
        keys: {
          p256dh: sub.p256dh,
          auth: sub.auth,
        },
      },
      JSON.stringify(payload)
    );
    return { sent: true, removed: false };
  } catch (error: unknown) {
    const statusCode = extractWebPushStatusCode(error);
    if (statusCode === 410 || statusCode === 404) {
      await prisma.pushSubscription.deleteMany({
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

export async function upsertPushSubscription(
  userId: string,
  input: PushSubscriptionInput
): Promise<{ id: string; endpoint: string }> {
  const saved = await prisma.pushSubscription.upsert({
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

export async function removePushSubscription(
  userId: string,
  endpoint?: string
): Promise<{ deletedCount: number }> {
  const result = await prisma.pushSubscription.deleteMany({
    where: endpoint ? { userId, endpoint } : { userId },
  });

  return { deletedCount: result.count };
}

export async function sendTestPushNotification(
  userId: string
): Promise<SendPushSummary> {
  ensureVapidConfigured();

  const subscriptions = await prisma.pushSubscription.findMany({
    where: { userId },
    select: {
      id: true,
      endpoint: true,
      p256dh: true,
      auth: true,
    },
  });

  if (subscriptions.length === 0) {
    throw new AppError(
      'Chưa có thiết bị nào đăng ký nhận thông báo cho tài khoản này.',
      400
    );
  }

  const payload: PushNotificationPayload = {
    title: 'WalkScan — Thông báo hoạt động tốt! ✅',
    body: 'Bạn sẽ nhận được lời nhắc giữ chuỗi tập luyện hàng ngày trên thiết bị này.',
    url: '/',
    tag: 'walkscan-test-reminder',
  };

  const results = await Promise.all(
    subscriptions.map((sub) => sendToSingleSubscription(sub, payload))
  );

  return results.reduce<SendPushSummary>(
    (acc, item) => ({
      sent: acc.sent + (item.sent ? 1 : 0),
      failed: acc.failed + (item.sent ? 0 : 1),
      removed: acc.removed + (item.removed ? 1 : 0),
    }),
    { sent: 0, failed: 0, removed: 0 }
  );
}

export async function sendDailyWorkoutReminders(): Promise<DailyReminderSummary> {
  ensureVapidConfigured();

  const now = new Date();
  const todayVn = getVietnamDateString(now);
  const dayRange = getVietnamDayRange(todayVn);

  if (!dayRange) {
    throw new AppError('Không thể xác định khung giờ hôm nay (Asia/Ho_Chi_Minh).', 500);
  }

  const usersToRemind = await prisma.user.findMany({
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

  await Promise.all(
    usersToRemind.map(async (user) => {
      const payload: PushNotificationPayload =
        user.currentStreak > 0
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

      const deliveryResults = await Promise.all(
        user.pushSubscriptions.map((sub) =>
          sendToSingleSubscription(sub, payload)
        )
      );

      for (const res of deliveryResults) {
        if (res.sent) {
          sent += 1;
        } else {
          failed += 1;
        }
        if (res.removed) {
          removed += 1;
        }
      }
    })
  );

  return {
    date: todayVn,
    eligibleUsers: usersToRemind.length,
    sent,
    failed,
    removed,
  };
}
