import crypto from 'crypto';
import { prisma } from '../config/prisma';
import { AppError } from '../utils/appError';
import {
  buildSquadFeedCacheKey,
  buildUserSquadsCacheKey,
  getCache,
  invalidateSquadCache,
  invalidateUserCache,
  setCache,
} from '../utils/cache.util';
import {
  getVietnamDateString,
  getVietnamDayRange,
  getYesterdayVietnamDateString,
} from '../utils/date.util';
import {
  computeStreakState,
  StreakStatus,
  tryActivateSquadStreakTx,
} from './streak.service';
import {
  ScanCommentDTO,
  ScanReactionsSummary,
  summarizeScanReactions,
} from './scanSocial.service';
import { sendPushToGroupMembers } from './notification.service';

const INVITE_CODE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const INVITE_CODE_LENGTH = 6;
const MIN_SQUAD_MEMBERS = 2;
const MAX_SQUAD_MEMBERS = 6;
const MAX_SQUADS_PER_USER = 5;

export interface CreateSquadInput {
  name: string;
  maxMembers?: number;
}

export interface SquadMemberProgress {
  id: string;
  squadId: string;
  userId: string;
  name: string;
  email: string;
  avatarUrl: string | null;
  lastScanDate: string | null;
  scannedToday: boolean;
  hasScannedToday: boolean;
  personalStreak: number;
  isOwner: boolean;
  joinedAt: Date;
}

export interface SquadInviteInfoDTO {
  id: string;
  name: string;
  memberCount: number;
  maxMembers: number;
  ownerName: string;
}

export interface SquadDetailDTO {
  id: string;
  name: string;
  inviteCode: string;
  maxMembers: number;
  ownerId: string;
  currentStreak: number;
  longestStreak: number;
  lastCompletedDate: string | null;
  streakStatus: StreakStatus;
  completedTodayCount: number;
  totalMembers: number;
  totalMembersCount: number;
  isCompletedToday: boolean;
  createdAt: Date;
  updatedAt: Date;
  members: SquadMemberProgress[];
}

function generateRandomInviteCode(): string {
  const bytes = crypto.randomBytes(INVITE_CODE_LENGTH);
  let code = '';
  for (let i = 0; i < INVITE_CODE_LENGTH; i += 1) {
    code += INVITE_CODE_ALPHABET[bytes[i] % INVITE_CODE_ALPHABET.length];
  }
  return code;
}

async function generateUniqueInviteCode(): Promise<string> {
  for (let attempt = 0; attempt < 10; attempt += 1) {
    const code = generateRandomInviteCode();
    const existing = await prisma.squad.findUnique({
      where: { inviteCode: code },
      select: { id: true },
    });
    if (!existing) {
      return code;
    }
  }
  throw new AppError(
    'Không thể tạo mã mời nhóm lúc này. Vui lòng thử lại.',
    500
  );
}

interface RawSquadWithMembers {
  id: string;
  name: string;
  inviteCode: string;
  maxMembers: number;
  ownerId: string;
  currentStreak: number;
  longestStreak: number;
  lastCompletedDate: string | null;
  createdAt: Date;
  updatedAt: Date;
  members: Array<{
    id: string;
    squadId: string;
    userId: string;
    lastScanDate: string | null;
    joinedAt: Date;
    user: {
      id: string;
      name: string;
      email: string;
      avatarUrl: string | null;
    };
  }>;
}

interface MemberPersonalStreakStat {
  hasScannedToday: boolean;
  personalStreak: number;
}

function shiftVietnamDate(dateKey: string, deltaDays: number): string {
  const base = new Date(`${dateKey}T12:00:00.000+07:00`);
  return getVietnamDateString(
    new Date(base.getTime() + deltaDays * 24 * 60 * 60 * 1000)
  );
}

async function computeMembersPersonalStreaks(
  userIds: string[]
): Promise<Map<string, MemberPersonalStreakStat>> {
  const uniqueIds = Array.from(new Set(userIds));
  const statsMap = new Map<string, MemberPersonalStreakStat>();

  if (uniqueIds.length === 0) {
    return statsMap;
  }

  const now = new Date();
  const today = getVietnamDateString(now);
  const yesterday = getYesterdayVietnamDateString();
  const todayRange = getVietnamDayRange(today);

  const scans = await prisma.scanRecord.findMany({
    where: {
      userId: { in: uniqueIds },
      calories: { gt: 0 },
    },
    select: {
      userId: true,
      scanDate: true,
      scannedAt: true,
    },
    orderBy: { scannedAt: 'desc' },
  });

  const datesByUser = new Map<string, Set<string>>();
  const scannedTodayUsers = new Set<string>();

  for (const scan of scans) {
    const dateKey = scan.scanDate || getVietnamDateString(scan.scannedAt);
    let userDates = datesByUser.get(scan.userId);
    if (!userDates) {
      userDates = new Set<string>();
      datesByUser.set(scan.userId, userDates);
    }
    userDates.add(dateKey);

    if (
      dateKey === today ||
      (todayRange &&
        scan.scannedAt >= todayRange.start &&
        scan.scannedAt <= now)
    ) {
      scannedTodayUsers.add(scan.userId);
    }
  }

  for (const uid of uniqueIds) {
    const userDates = datesByUser.get(uid);
    const hasScannedToday = scannedTodayUsers.has(uid);

    if (!userDates || userDates.size === 0) {
      statsMap.set(uid, { hasScannedToday: false, personalStreak: 0 });
      continue;
    }

    let cursor: string | null = null;
    if (hasScannedToday || userDates.has(today)) {
      cursor = today;
    } else if (userDates.has(yesterday)) {
      cursor = yesterday;
    }

    let streak = 0;
    while (cursor && userDates.has(cursor)) {
      streak += 1;
      cursor = shiftVietnamDate(cursor, -1);
    }

    statsMap.set(uid, {
      hasScannedToday,
      personalStreak: streak,
    });
  }

  return statsMap;
}

function formatSquadDetail(
  squad: RawSquadWithMembers,
  personalStatsMap?: Map<string, MemberPersonalStreakStat>
): SquadDetailDTO {
  const today = getVietnamDateString();
  const streakInfo = computeStreakState(
    squad.currentStreak,
    squad.longestStreak,
    squad.lastCompletedDate
  );

  const members: SquadMemberProgress[] = squad.members.map((member) => {
    const stat = personalStatsMap?.get(member.user.id);
    const hasScannedToday = stat
      ? stat.hasScannedToday
      : member.lastScanDate === today;
    const personalStreak = stat ? stat.personalStreak : 0;

    return {
      id: member.id,
      squadId: member.squadId,
      userId: member.user.id,
      name: member.user.name,
      email: member.user.email,
      avatarUrl: member.user.avatarUrl,
      lastScanDate: member.lastScanDate,
      scannedToday: hasScannedToday,
      hasScannedToday,
      personalStreak,
      isOwner: member.userId === squad.ownerId,
      joinedAt: member.joinedAt,
    };
  });

  const completedTodayCount = members.filter((m) => m.hasScannedToday).length;

  return {
    id: squad.id,
    name: squad.name,
    inviteCode: squad.inviteCode,
    maxMembers: squad.maxMembers,
    ownerId: squad.ownerId,
    currentStreak: streakInfo.currentStreak,
    longestStreak: streakInfo.longestStreak,
    lastCompletedDate: squad.lastCompletedDate,
    streakStatus: streakInfo.status,
    completedTodayCount,
    totalMembers: members.length,
    totalMembersCount: members.length,
    isCompletedToday: squad.lastCompletedDate === today,
    createdAt: squad.createdAt,
    updatedAt: squad.updatedAt,
    members,
  };
}

const SQUAD_MEMBERS_INCLUDE = {
  members: {
    orderBy: { joinedAt: 'asc' as const },
    include: {
      user: {
        select: {
          id: true,
          name: true,
          email: true,
          avatarUrl: true,
        },
      },
    },
  },
};

export async function createSquad(
  userId: string,
  input: CreateSquadInput
): Promise<SquadDetailDTO> {
  const maxMembers = input.maxMembers ?? MAX_SQUAD_MEMBERS;
  if (maxMembers < MIN_SQUAD_MEMBERS || maxMembers > MAX_SQUAD_MEMBERS) {
    throw new AppError(
      `Số thành viên tối đa của nhóm phải từ ${MIN_SQUAD_MEMBERS} đến ${MAX_SQUAD_MEMBERS} người.`,
      400
    );
  }

  const [user, currentSquadCount] = await Promise.all([
    prisma.user.findUnique({
      where: { id: userId },
      select: { id: true, lastScanDate: true },
    }),
    prisma.squadMember.count({
      where: { userId },
    }),
  ]);

  if (!user) {
    throw new AppError('Không tìm thấy thông tin người dùng.', 404);
  }

  if (currentSquadCount >= MAX_SQUADS_PER_USER) {
    throw new AppError(
      `Bạn chỉ có thể tham gia tối đa ${MAX_SQUADS_PER_USER} tổ đội cùng lúc.`,
      400
    );
  }

  const inviteCode = await generateUniqueInviteCode();

  const created = await prisma.squad.create({
    data: {
      name: input.name.trim(),
      inviteCode,
      maxMembers,
      ownerId: userId,
      members: {
        create: {
          userId,
          lastScanDate: user.lastScanDate,
        },
      },
    },
    include: SQUAD_MEMBERS_INCLUDE,
  });

  const personalStatsMap = await computeMembersPersonalStreaks(
    created.members.map((m) => m.userId)
  );
  const formatted = formatSquadDetail(created, personalStatsMap);
  invalidateUserCache(userId);
  invalidateSquadCache(created.id);
  return formatted;
}

export async function getSquadInviteInfo(
  inviteCode: string
): Promise<SquadInviteInfoDTO> {
  const normalizedCode = inviteCode.trim().toUpperCase();

  const squad = await prisma.squad.findUnique({
    where: { inviteCode: normalizedCode },
    select: {
      id: true,
      name: true,
      maxMembers: true,
      ownerId: true,
      _count: {
        select: { members: true },
      },
    },
  });

  if (!squad) {
    throw new AppError(
      'Link mời tổ đội không tồn tại hoặc tổ đội đã giải tán.',
      404
    );
  }

  const owner = await prisma.user.findUnique({
    where: { id: squad.ownerId },
    select: { name: true },
  });

  return {
    id: squad.id,
    name: squad.name,
    memberCount: squad._count.members,
    maxMembers: squad.maxMembers,
    ownerName: owner?.name || 'Thành viên WalkScan',
  };
}

export async function joinSquadByCode(
  userId: string,
  inviteCode: string
): Promise<SquadDetailDTO> {
  const normalizedCode = inviteCode.trim().toUpperCase();

  const { updatedSquad, joinedUserName } = await prisma.$transaction(async (tx) => {
    const [user, currentSquadCount, squad] = await Promise.all([
      tx.user.findUnique({
        where: { id: userId },
        select: { id: true, name: true, lastScanDate: true },
      }),
      tx.squadMember.count({
        where: { userId },
      }),
      tx.squad.findUnique({
        where: { inviteCode: normalizedCode },
        include: {
          members: {
            select: { userId: true },
          },
        },
      }),
    ]);

    if (!user) {
      throw new AppError('Không tìm thấy thông tin người dùng.', 404);
    }

    if (!squad) {
      throw new AppError('Mã mời nhóm không tồn tại.', 404);
    }

    const alreadyMember = squad.members.some((m) => m.userId === userId);
    if (alreadyMember) {
      throw new AppError('Bạn đã là thành viên của nhóm này.', 409);
    }

    if (currentSquadCount >= MAX_SQUADS_PER_USER) {
      throw new AppError(
        `Bạn chỉ có thể tham gia tối đa ${MAX_SQUADS_PER_USER} tổ đội cùng lúc.`,
        400
      );
    }

    if (squad.members.length >= squad.maxMembers) {
      throw new AppError('Nhóm đã đạt số lượng thành viên tối đa.', 400);
    }

    await tx.squadMember.create({
      data: {
        squadId: squad.id,
        userId,
        lastScanDate: user.lastScanDate,
      },
    });

    await tryActivateSquadStreakTx(tx, squad.id);

    const updatedSquad = await tx.squad.findUniqueOrThrow({
      where: { id: squad.id },
      include: SQUAD_MEMBERS_INCLUDE,
    });

    invalidateSquadCache(updatedSquad.id);
    for (const member of updatedSquad.members) {
      invalidateUserCache(member.userId);
    }
    return { updatedSquad, joinedUserName: user.name };
  });

  const personalStatsMap = await computeMembersPersonalStreaks(
    updatedSquad.members.map((m) => m.userId)
  );
  const formatted = formatSquadDetail(updatedSquad, personalStatsMap);

  // Gửi Web Push chạy nền cho các thành viên hiện tại, không chặn response API
  void sendPushToGroupMembers({
    groupId: formatted.id,
    excludeUserId: userId,
    title: '👋 Thành viên mới vào đội!',
    body: `${joinedUserName} vừa gia nhập tổ đội ${formatted.name}. Cùng giữ lửa nhé!`,
    url: `/squads/${formatted.id}`,
    tag: `walkscan-squad-join-${formatted.id}-${userId}`,
  });

  return formatted;
}

export async function getUserSquads(userId: string): Promise<SquadDetailDTO[]> {
  const cacheKey = buildUserSquadsCacheKey(userId);
  const cached = getCache<SquadDetailDTO[]>(cacheKey);
  if (cached) {
    return cached;
  }

  const squads = await prisma.squad.findMany({
    where: {
      members: {
        some: { userId },
      },
    },
    orderBy: { createdAt: 'desc' },
    include: SQUAD_MEMBERS_INCLUDE,
  });

  const allMemberIds = squads.flatMap((s) => s.members.map((m) => m.userId));
  const personalStatsMap = await computeMembersPersonalStreaks(allMemberIds);

  const formatted = squads.map((squad) =>
    formatSquadDetail(squad, personalStatsMap)
  );
  setCache(cacheKey, formatted);
  return formatted;
}

export interface SquadFeedScanItem {
  id: string;
  calories: number;
  durationMinutes: number | null;
  distanceKm: number | null;
  driveFileId: string;
  driveFileUrl: string;
  thumbnailUrl: string;
  note: string | null;
  createdAt: Date;
  reactions: ScanReactionsSummary;
  comments: ScanCommentDTO[];
}

export interface SquadFeedMember {
  userId: string;
  name: string;
  avatarUrl: string | null;
  hasScanned: boolean;
  scans: SquadFeedScanItem[];
}

export interface SquadDailyFeedDTO {
  squad: {
    id: string;
    name: string;
    currentStreak: number;
    maxMembers: number;
  };
  date: string;
  isToday: boolean;
  members: SquadFeedMember[];
}

export async function getSquadDailyFeed(
  userId: string,
  squadId: string,
  date?: string
): Promise<SquadDailyFeedDTO> {
  const today = getVietnamDateString();
  const targetDate = date?.trim() || today;

  const dayRange = getVietnamDayRange(targetDate);
  if (!dayRange) {
    throw new AppError(
      'Ngày không hợp lệ. Vui lòng dùng định dạng YYYY-MM-DD.',
      400
    );
  }

  if (targetDate > today) {
    throw new AppError('Không thể xem ảnh quét của ngày trong tương lai.', 400);
  }

  const cacheKey = buildSquadFeedCacheKey(squadId, targetDate, userId);
  const cached = getCache<SquadDailyFeedDTO>(cacheKey);
  if (cached) {
    return cached;
  }

  const squad = await prisma.squad.findUnique({
    where: { id: squadId },
    include: {
      members: {
        orderBy: { joinedAt: 'asc' },
        include: {
          user: {
            select: {
              id: true,
              name: true,
              avatarUrl: true,
            },
          },
        },
      },
    },
  });

  if (!squad) {
    throw new AppError('Không tìm thấy tổ đội.', 404);
  }

  const isMember = squad.members.some((m) => m.userId === userId);
  if (!isMember) {
    throw new AppError('Bạn không thuộc tổ đội này.', 403);
  }

  const memberIds = squad.members.map((m) => m.userId);
  const scans = await prisma.scanRecord.findMany({
    where: {
      userId: { in: memberIds },
      scannedAt: {
        gte: dayRange.start,
        lt: dayRange.end,
      },
    },
    orderBy: { scannedAt: 'desc' },
    select: {
      id: true,
      userId: true,
      calories: true,
      durationMinutes: true,
      distanceKm: true,
      driveFileId: true,
      driveFileUrl: true,
      thumbnailUrl: true,
      note: true,
      createdAt: true,
      reactions: {
        where: { squadId },
        select: {
          userId: true,
          type: true,
        },
      },
      comments: {
        where: { squadId, parentId: null },
        orderBy: { createdAt: 'asc' },
        select: {
          id: true,
          content: true,
          createdAt: true,
          parentId: true,
          userId: true,
          user: {
            select: {
              id: true,
              name: true,
              avatarUrl: true,
            },
          },
          replies: {
            where: { squadId },
            orderBy: { createdAt: 'asc' },
            select: {
              id: true,
              content: true,
              createdAt: true,
              parentId: true,
              userId: true,
              user: {
                select: {
                  id: true,
                  name: true,
                  avatarUrl: true,
                },
              },
            },
          },
        },
      },
    },
  });

  const scansByUser = new Map<string, SquadFeedScanItem[]>();
  for (const scan of scans) {
    const item: SquadFeedScanItem = {
      id: scan.id,
      calories: scan.calories,
      durationMinutes: scan.durationMinutes,
      distanceKm: scan.distanceKm,
      driveFileId: scan.driveFileId,
      driveFileUrl: scan.driveFileUrl,
      thumbnailUrl: scan.thumbnailUrl,
      note: scan.note,
      createdAt: scan.createdAt,
      reactions: summarizeScanReactions(scan.reactions, userId),
      comments: scan.comments.map((comment) => ({
        id: comment.id,
        content: comment.content,
        createdAt: comment.createdAt,
        parentId: comment.parentId,
        isMine: comment.userId === userId,
        user: comment.user,
        replies: comment.replies.map((reply) => ({
          id: reply.id,
          content: reply.content,
          createdAt: reply.createdAt,
          parentId: reply.parentId,
          isMine: reply.userId === userId,
          user: reply.user,
        })),
      })),
    };
    const existing = scansByUser.get(scan.userId);
    if (existing) {
      existing.push(item);
    } else {
      scansByUser.set(scan.userId, [item]);
    }
  }

  const streakInfo = computeStreakState(
    squad.currentStreak,
    squad.longestStreak,
    squad.lastCompletedDate
  );

  const result: SquadDailyFeedDTO = {
    squad: {
      id: squad.id,
      name: squad.name,
      currentStreak: streakInfo.currentStreak,
      maxMembers: squad.maxMembers,
    },
    date: targetDate,
    isToday: targetDate === today,
    members: squad.members.map((member) => {
      const memberScans = scansByUser.get(member.userId) ?? [];
      return {
        userId: member.user.id,
        name: member.user.name,
        avatarUrl: member.user.avatarUrl,
        hasScanned: memberScans.length > 0,
        scans: memberScans,
      };
    }),
  };

  setCache(cacheKey, result);
  return result;
}

export async function leaveSquad(
  userId: string,
  squadId: string
): Promise<{ squadId: string; dissolved: boolean }> {
  return prisma.$transaction(async (tx) => {
    const squad = await tx.squad.findUnique({
      where: { id: squadId },
      include: {
        members: {
          orderBy: { joinedAt: 'asc' },
          select: {
            id: true,
            userId: true,
          },
        },
      },
    });

    if (!squad) {
      throw new AppError('Không tìm thấy nhóm.', 404);
    }

    const membership = squad.members.find((m) => m.userId === userId);
    if (!membership) {
      throw new AppError('Bạn không phải là thành viên của nhóm này.', 403);
    }

    await tx.squadMember.delete({
      where: { id: membership.id },
    });

    const remainingMembers = squad.members.filter((m) => m.userId !== userId);

    const invalidateMembers = () => {
      invalidateSquadCache(squadId);
      for (const member of squad.members) {
        invalidateUserCache(member.userId);
      }
    };

    if (remainingMembers.length <= 1) {
      await tx.squad.delete({ where: { id: squadId } });
      invalidateMembers();
      return { squadId, dissolved: true };
    }

    if (squad.ownerId === userId) {
      await tx.squad.update({
        where: { id: squadId },
        data: { ownerId: remainingMembers[0].userId },
      });
    }

    invalidateMembers();
    return { squadId, dissolved: false };
  });
}
