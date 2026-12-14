import type * as WebPushModule from 'web-push';
import { env } from '../config/env';
import { prisma } from '../config/prisma';
import { AppError } from '../utils/appError';
import { getVietnamDateString, getVietnamDayRange } from '../utils/date.util';

type WebPushApi = typeof WebPushModule;

interface WebPushDynamicModule extends Partial<WebPushApi> {
  default?: WebPushApi;
}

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
  message?: string;
  teamId?: string;
  url?: string;
  tag?: string;
}

export type NotificationType =
  | 'TEAM_JOIN'
  | 'CHALLENGE_CREATED'
  | 'CHALLENGE_COMPLETED'
  | 'TEAM_SCAN';

export interface NotificationItemDTO {
  id: string;
  userId: string;
  type: NotificationType;
  title: string;
  message: string;
  teamId: string | null;
  isRead: boolean;
  createdAt: Date;
}

export interface NotifyTeamMembersInput {
  teamId: string;
  excludeUserId?: string;
  type: NotificationType;
  title: string;
  message: string;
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

export interface SendGroupPushInput {
  groupId: string;
  excludeUserId?: string;
  title: string;
  body: string;
  url?: string;
  tag?: string;
}

interface StoredPushSubscription {
  id: string;
  endpoint: string;
  p256dh: string;
  auth: string;
}

let cachedWebPush: WebPushApi | null = null;
let vapidConfigured = false;

function normalizeVapidSubject(raw: string): string {
  const cleaned = raw.trim().replace(/^["']|["']$/g, '').trim();
  if (!cleaned) {
    return 'mailto:admin@walkscan.app';
  }
  if (
    cleaned.startsWith('mailto:') ||
    cleaned.startsWith('https://') ||
    cleaned.startsWith('http://')
  ) {
    return cleaned;
  }
  return `mailto:${cleaned}`;
}

async function getWebPushClient(): Promise<WebPushApi> {
  if (!cachedWebPush) {
    // Dùng dynamic import native để tương thích web-push v4 (ESM) trong project CommonJS trên mọi phiên bản Node
    const dynamicImport = new Function(
      'specifier',
      'return import(specifier)'
    ) as (specifier: string) => Promise<WebPushDynamicModule>;
    const loaded = await dynamicImport('web-push');
    const resolved = loaded.default ?? (loaded as unknown as WebPushApi);
    if (!resolved || typeof resolved.setVapidDetails !== 'function') {
      throw new AppError('Không thể khởi tạo thư viện gửi thông báo Web Push.', 500);
    }
    cachedWebPush = resolved;
  }

  if (!vapidConfigured) {
    const publicKey = env.VAPID_PUBLIC_KEY.trim();
    const privateKey = env.VAPID_PRIVATE_KEY.trim();
    const subject = normalizeVapidSubject(env.VAPID_SUBJECT);

    if (!publicKey || !privateKey) {
      throw new AppError(
        'Hệ thống chưa được cấu hình khóa VAPID cho Web Push Notification.',
        500
      );
    }

    try {
      cachedWebPush.setVapidDetails(subject, publicKey, privateKey);
      vapidConfigured = true;
    } catch (error: unknown) {
      console.error('[WebPush VAPID Config Error]', error);
      throw new AppError(
        'Cấu hình khóa VAPID không hợp lệ. Vui lòng kiểm tra VAPID_SUBJECT, VAPID_PUBLIC_KEY và VAPID_PRIVATE_KEY.',
        500
      );
    }
  }

  return cachedWebPush;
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
  webpush: WebPushApi,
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
  const webpush = await getWebPushClient();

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
    title: '🐾 Walky chào bạn! Thông báo đã sẵn sàng',
    body: 'Walky sẽ nhắc bạn mỗi tối nếu quên quét ảnh máy chạy bộ để giữ lửa chuỗi nhé!',
    url: '/',
    tag: 'walkscan-test-reminder',
  };

  const results = await Promise.all(
    subscriptions.map((sub) => sendToSingleSubscription(webpush, sub, payload))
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
  const webpush = await getWebPushClient();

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

      const deliveryResults = await Promise.all(
        user.pushSubscriptions.map((sub) =>
          sendToSingleSubscription(webpush, sub, payload)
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

export async function sendPushToGroupMembers({
  groupId,
  excludeUserId,
  title,
  body,
  url,
  tag,
}: SendGroupPushInput): Promise<SendPushSummary> {
  try {
    const subscriptions = await prisma.pushSubscription.findMany({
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
    const payload: PushNotificationPayload = {
      title,
      body,
      url: url || `/squads/${groupId}`,
      tag: tag || `walkscan-group-${groupId}`,
    };

    const results = await Promise.all(
      subscriptions.map((sub) => sendToSingleSubscription(webpush, sub, payload))
    );

    return results.reduce<SendPushSummary>(
      (acc, item) => ({
        sent: acc.sent + (item.sent ? 1 : 0),
        failed: acc.failed + (item.sent ? 0 : 1),
        removed: acc.removed + (item.removed ? 1 : 0),
      }),
      { sent: 0, failed: 0, removed: 0 }
    );
  } catch (error: unknown) {
    console.error('[WebPush Group Broadcast Error]', {
      groupId,
      message: error instanceof Error ? error.message : 'Unknown error',
    });
    return { sent: 0, failed: 0, removed: 0 };
  }
}

function normalizeNotificationType(raw: string): NotificationType {
  if (
    raw === 'TEAM_JOIN' ||
    raw === 'CHALLENGE_CREATED' ||
    raw === 'CHALLENGE_COMPLETED' ||
    raw === 'TEAM_SCAN'
  ) {
    return raw;
  }
  return 'TEAM_SCAN';
}

export async function notifyTeamMembers({
  teamId,
  excludeUserId,
  type,
  title,
  message,
}: NotifyTeamMembersInput): Promise<{ created: number; push: SendPushSummary }> {
  try {
    const members = await prisma.squadMember.findMany({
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

    await prisma.notification.createMany({
      data: recipientIds.map((uid) => ({
        userId: uid,
        type,
        title,
        message,
        teamId,
      })),
    });

    if (!env.VAPID_PUBLIC_KEY.trim() || !env.VAPID_PRIVATE_KEY.trim()) {
      return {
        created: recipientIds.length,
        push: { sent: 0, failed: 0, removed: 0 },
      };
    }

    const subscriptions = await prisma.pushSubscription.findMany({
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
    const payload: PushNotificationPayload = {
      title,
      body: message,
      message,
      teamId,
      url: `/squads/${teamId}`,
      tag: `walkscan-${type.toLowerCase()}-${teamId}`,
    };

    const results = await Promise.all(
      subscriptions.map((sub) => sendToSingleSubscription(webpush, sub, payload))
    );

    const push = results.reduce<SendPushSummary>(
      (acc, item) => ({
        sent: acc.sent + (item.sent ? 1 : 0),
        failed: acc.failed + (item.sent ? 0 : 1),
        removed: acc.removed + (item.removed ? 1 : 0),
      }),
      { sent: 0, failed: 0, removed: 0 }
    );

    return { created: recipientIds.length, push };
  } catch (error: unknown) {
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

export async function notifyTeamsAfterUserScan(
  userId: string,
  distanceKm: number | null,
  calories: number
): Promise<void> {
  try {
    const user = await prisma.user.findUnique({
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

    const metricSummary =
      distanceKm !== null && distanceKm > 0
        ? `${Number.isInteger(distanceKm) ? distanceKm : distanceKm.toFixed(1)} km`
        : `${Math.round(calories)} kcal`;

    await Promise.all(
      user.memberships.map((m) =>
        notifyTeamMembers({
          teamId: m.squadId,
          excludeUserId: userId,
          type: 'TEAM_SCAN',
          title: 'Đồng đội đã lên lịch!',
          message: `${user.name} vừa hoàn thành buổi tập (${metricSummary}).`,
        })
      )
    );
  } catch (error: unknown) {
    console.error('[NotifyTeamsAfterScan Error]', error);
  }
}

export async function getUnreadNotifications(
  userId: string
): Promise<NotificationItemDTO[]> {
  const rows = await prisma.notification.findMany({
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

export async function markNotificationsAsRead(
  userId: string,
  ids?: string[]
): Promise<{ updatedCount: number }> {
  const result = await prisma.notification.updateMany({
    where: {
      userId,
      isRead: false,
      ...(ids && ids.length > 0 ? { id: { in: ids } } : {}),
    },
    data: { isRead: true },
  });

  return { updatedCount: result.count };
}
