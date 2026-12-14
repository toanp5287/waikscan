"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.createSquad = createSquad;
exports.getSquadInviteInfo = getSquadInviteInfo;
exports.joinSquadByCode = joinSquadByCode;
exports.getUserSquads = getUserSquads;
exports.getSquadDailyFeed = getSquadDailyFeed;
exports.leaveSquad = leaveSquad;
const crypto_1 = __importDefault(require("crypto"));
const prisma_1 = require("../config/prisma");
const appError_1 = require("../utils/appError");
const cache_util_1 = require("../utils/cache.util");
const date_util_1 = require("../utils/date.util");
const streak_service_1 = require("./streak.service");
const scanSocial_service_1 = require("./scanSocial.service");
const notification_service_1 = require("./notification.service");
const INVITE_CODE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const INVITE_CODE_LENGTH = 6;
const MIN_SQUAD_MEMBERS = 2;
const MAX_SQUAD_MEMBERS = 6;
const MAX_SQUADS_PER_USER = 5;
function generateRandomInviteCode() {
    const bytes = crypto_1.default.randomBytes(INVITE_CODE_LENGTH);
    let code = '';
    for (let i = 0; i < INVITE_CODE_LENGTH; i += 1) {
        code += INVITE_CODE_ALPHABET[bytes[i] % INVITE_CODE_ALPHABET.length];
    }
    return code;
}
async function generateUniqueInviteCode() {
    for (let attempt = 0; attempt < 10; attempt += 1) {
        const code = generateRandomInviteCode();
        const existing = await prisma_1.prisma.squad.findUnique({
            where: { inviteCode: code },
            select: { id: true },
        });
        if (!existing) {
            return code;
        }
    }
    throw new appError_1.AppError('Không thể tạo mã mời nhóm lúc này. Vui lòng thử lại.', 500);
}
function shiftVietnamDate(dateKey, deltaDays) {
    const base = new Date(`${dateKey}T12:00:00.000+07:00`);
    return (0, date_util_1.getVietnamDateString)(new Date(base.getTime() + deltaDays * 24 * 60 * 60 * 1000));
}
async function computeMembersPersonalStreaks(userIds) {
    const uniqueIds = Array.from(new Set(userIds));
    const statsMap = new Map();
    if (uniqueIds.length === 0) {
        return statsMap;
    }
    const now = new Date();
    const today = (0, date_util_1.getVietnamDateString)(now);
    const yesterday = (0, date_util_1.getYesterdayVietnamDateString)();
    const todayRange = (0, date_util_1.getVietnamDayRange)(today);
    const scans = await prisma_1.prisma.scanRecord.findMany({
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
    const datesByUser = new Map();
    const scannedTodayUsers = new Set();
    for (const scan of scans) {
        const dateKey = scan.scanDate || (0, date_util_1.getVietnamDateString)(scan.scannedAt);
        let userDates = datesByUser.get(scan.userId);
        if (!userDates) {
            userDates = new Set();
            datesByUser.set(scan.userId, userDates);
        }
        userDates.add(dateKey);
        if (dateKey === today ||
            (todayRange &&
                scan.scannedAt >= todayRange.start &&
                scan.scannedAt <= now)) {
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
        let cursor = null;
        if (hasScannedToday || userDates.has(today)) {
            cursor = today;
        }
        else if (userDates.has(yesterday)) {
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
function formatSquadDetail(squad, personalStatsMap) {
    const today = (0, date_util_1.getVietnamDateString)();
    const streakInfo = (0, streak_service_1.computeStreakState)(squad.currentStreak, squad.longestStreak, squad.lastCompletedDate);
    const members = squad.members.map((member) => {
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
        orderBy: { joinedAt: 'asc' },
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
async function createSquad(userId, input) {
    const maxMembers = input.maxMembers ?? MAX_SQUAD_MEMBERS;
    if (maxMembers < MIN_SQUAD_MEMBERS || maxMembers > MAX_SQUAD_MEMBERS) {
        throw new appError_1.AppError(`Số thành viên tối đa của nhóm phải từ ${MIN_SQUAD_MEMBERS} đến ${MAX_SQUAD_MEMBERS} người.`, 400);
    }
    const [user, currentSquadCount] = await Promise.all([
        prisma_1.prisma.user.findUnique({
            where: { id: userId },
            select: { id: true, lastScanDate: true },
        }),
        prisma_1.prisma.squadMember.count({
            where: { userId },
        }),
    ]);
    if (!user) {
        throw new appError_1.AppError('Không tìm thấy thông tin người dùng.', 404);
    }
    if (currentSquadCount >= MAX_SQUADS_PER_USER) {
        throw new appError_1.AppError(`Bạn chỉ có thể tham gia tối đa ${MAX_SQUADS_PER_USER} tổ đội cùng lúc.`, 400);
    }
    const inviteCode = await generateUniqueInviteCode();
    const created = await prisma_1.prisma.squad.create({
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
    const personalStatsMap = await computeMembersPersonalStreaks(created.members.map((m) => m.userId));
    const formatted = formatSquadDetail(created, personalStatsMap);
    (0, cache_util_1.invalidateUserCache)(userId);
    (0, cache_util_1.invalidateSquadCache)(created.id);
    return formatted;
}
async function getSquadInviteInfo(inviteCode) {
    const normalizedCode = inviteCode.trim().toUpperCase();
    const squad = await prisma_1.prisma.squad.findUnique({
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
        throw new appError_1.AppError('Link mời tổ đội không tồn tại hoặc tổ đội đã giải tán.', 404);
    }
    const owner = await prisma_1.prisma.user.findUnique({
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
async function joinSquadByCode(userId, inviteCode) {
    const normalizedCode = inviteCode.trim().toUpperCase();
    const { updatedSquad, joinedUserName } = await prisma_1.prisma.$transaction(async (tx) => {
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
            throw new appError_1.AppError('Không tìm thấy thông tin người dùng.', 404);
        }
        if (!squad) {
            throw new appError_1.AppError('Mã mời nhóm không tồn tại.', 404);
        }
        const alreadyMember = squad.members.some((m) => m.userId === userId);
        if (alreadyMember) {
            throw new appError_1.AppError('Bạn đã là thành viên của nhóm này.', 409);
        }
        if (currentSquadCount >= MAX_SQUADS_PER_USER) {
            throw new appError_1.AppError(`Bạn chỉ có thể tham gia tối đa ${MAX_SQUADS_PER_USER} tổ đội cùng lúc.`, 400);
        }
        if (squad.members.length >= squad.maxMembers) {
            throw new appError_1.AppError('Nhóm đã đạt số lượng thành viên tối đa.', 400);
        }
        await tx.squadMember.create({
            data: {
                squadId: squad.id,
                userId,
                lastScanDate: user.lastScanDate,
            },
        });
        await (0, streak_service_1.tryActivateSquadStreakTx)(tx, squad.id);
        const updatedSquad = await tx.squad.findUniqueOrThrow({
            where: { id: squad.id },
            include: SQUAD_MEMBERS_INCLUDE,
        });
        (0, cache_util_1.invalidateSquadCache)(updatedSquad.id);
        for (const member of updatedSquad.members) {
            (0, cache_util_1.invalidateUserCache)(member.userId);
        }
        return { updatedSquad, joinedUserName: user.name };
    });
    const personalStatsMap = await computeMembersPersonalStreaks(updatedSquad.members.map((m) => m.userId));
    const formatted = formatSquadDetail(updatedSquad, personalStatsMap);
    // Gửi Web Push chạy nền cho các thành viên hiện tại, không chặn response API
    void (0, notification_service_1.sendPushToGroupMembers)({
        groupId: formatted.id,
        excludeUserId: userId,
        title: '👋 Thành viên mới vào đội!',
        body: `${joinedUserName} vừa gia nhập tổ đội ${formatted.name}. Cùng giữ lửa nhé!`,
        url: `/squads/${formatted.id}`,
        tag: `walkscan-squad-join-${formatted.id}-${userId}`,
    });
    return formatted;
}
async function getUserSquads(userId) {
    const cacheKey = (0, cache_util_1.buildUserSquadsCacheKey)(userId);
    const cached = (0, cache_util_1.getCache)(cacheKey);
    if (cached) {
        return cached;
    }
    const squads = await prisma_1.prisma.squad.findMany({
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
    const formatted = squads.map((squad) => formatSquadDetail(squad, personalStatsMap));
    (0, cache_util_1.setCache)(cacheKey, formatted);
    return formatted;
}
async function getSquadDailyFeed(userId, squadId, date) {
    const today = (0, date_util_1.getVietnamDateString)();
    const targetDate = date?.trim() || today;
    const dayRange = (0, date_util_1.getVietnamDayRange)(targetDate);
    if (!dayRange) {
        throw new appError_1.AppError('Ngày không hợp lệ. Vui lòng dùng định dạng YYYY-MM-DD.', 400);
    }
    if (targetDate > today) {
        throw new appError_1.AppError('Không thể xem ảnh quét của ngày trong tương lai.', 400);
    }
    const cacheKey = (0, cache_util_1.buildSquadFeedCacheKey)(squadId, targetDate, userId);
    const cached = (0, cache_util_1.getCache)(cacheKey);
    if (cached) {
        return cached;
    }
    const squad = await prisma_1.prisma.squad.findUnique({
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
        throw new appError_1.AppError('Không tìm thấy tổ đội.', 404);
    }
    const isMember = squad.members.some((m) => m.userId === userId);
    if (!isMember) {
        throw new appError_1.AppError('Bạn không thuộc tổ đội này.', 403);
    }
    const memberIds = squad.members.map((m) => m.userId);
    const scans = await prisma_1.prisma.scanRecord.findMany({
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
    const scansByUser = new Map();
    for (const scan of scans) {
        const item = {
            id: scan.id,
            calories: scan.calories,
            durationMinutes: scan.durationMinutes,
            distanceKm: scan.distanceKm,
            driveFileId: scan.driveFileId,
            driveFileUrl: scan.driveFileUrl,
            thumbnailUrl: scan.thumbnailUrl,
            note: scan.note,
            createdAt: scan.createdAt,
            reactions: (0, scanSocial_service_1.summarizeScanReactions)(scan.reactions, userId),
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
        }
        else {
            scansByUser.set(scan.userId, [item]);
        }
    }
    const streakInfo = (0, streak_service_1.computeStreakState)(squad.currentStreak, squad.longestStreak, squad.lastCompletedDate);
    const result = {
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
    (0, cache_util_1.setCache)(cacheKey, result);
    return result;
}
async function leaveSquad(userId, squadId) {
    return prisma_1.prisma.$transaction(async (tx) => {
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
            throw new appError_1.AppError('Không tìm thấy nhóm.', 404);
        }
        const membership = squad.members.find((m) => m.userId === userId);
        if (!membership) {
            throw new appError_1.AppError('Bạn không phải là thành viên của nhóm này.', 403);
        }
        await tx.squadMember.delete({
            where: { id: membership.id },
        });
        const remainingMembers = squad.members.filter((m) => m.userId !== userId);
        const invalidateMembers = () => {
            (0, cache_util_1.invalidateSquadCache)(squadId);
            for (const member of squad.members) {
                (0, cache_util_1.invalidateUserCache)(member.userId);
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
