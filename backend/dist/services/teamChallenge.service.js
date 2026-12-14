"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.createTeamChallenge = createTeamChallenge;
exports.getTeamChallenges = getTeamChallenges;
exports.deleteTeamChallenge = deleteTeamChallenge;
exports.checkAndCompleteChallengesForUserTeams = checkAndCompleteChallengesForUserTeams;
const prisma_1 = require("../config/prisma");
const appError_1 = require("../utils/appError");
const notification_service_1 = require("./notification.service");
const MAX_ACTIVE_CHALLENGES_PER_TEAM = 3;
const MAX_CHALLENGES_RETURNED = 10;
function roundMetricValue(value, metricType) {
    if (metricType === 'WORKOUTS') {
        return Math.round(value);
    }
    if (metricType === 'CALORIES') {
        return Math.round(value * 10) / 10;
    }
    return Math.round(value * 100) / 100;
}
function normalizeMetricType(raw) {
    if (raw === 'DISTANCE' || raw === 'CALORIES' || raw === 'WORKOUTS') {
        return raw;
    }
    return 'DISTANCE';
}
function normalizeStatus(raw) {
    if (raw === 'ACTIVE' || raw === 'COMPLETED' || raw === 'EXPIRED') {
        return raw;
    }
    return 'ACTIVE';
}
async function createTeamChallenge(userId, teamId, input) {
    const squad = await prisma_1.prisma.squad.findUnique({
        where: { id: teamId },
        select: {
            id: true,
            name: true,
            ownerId: true,
            members: {
                select: {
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
    });
    if (!squad) {
        throw new appError_1.AppError('Không tìm thấy tổ đội yêu cầu.', 404);
    }
    const isMember = squad.members.some((m) => m.userId === userId);
    if (!isMember) {
        throw new appError_1.AppError('Bạn không phải thành viên của tổ đội này.', 403);
    }
    const now = new Date();
    await prisma_1.prisma.teamChallenge.updateMany({
        where: {
            teamId,
            status: 'ACTIVE',
            endDate: { lt: now },
        },
        data: { status: 'EXPIRED' },
    });
    const activeCount = await prisma_1.prisma.teamChallenge.count({
        where: {
            teamId,
            status: 'ACTIVE',
        },
    });
    if (activeCount >= MAX_ACTIVE_CHALLENGES_PER_TEAM) {
        throw new appError_1.AppError(`Mỗi tổ đội chỉ có tối đa ${MAX_ACTIVE_CHALLENGES_PER_TEAM} thử thách đang diễn ra cùng lúc.`, 400);
    }
    const startDate = now;
    const endDate = input.endDate ??
        new Date(startDate.getTime() + (input.durationDays ?? 7) * 24 * 60 * 60 * 1000);
    if (endDate.getTime() <= startDate.getTime()) {
        throw new appError_1.AppError('Thời gian kết thúc phải lớn hơn thời điểm hiện tại.', 400);
    }
    const created = await prisma_1.prisma.teamChallenge.create({
        data: {
            teamId,
            creatorId: userId,
            title: input.title.trim(),
            metricType: input.metricType,
            targetValue: input.targetValue,
            startDate,
            endDate,
            status: 'ACTIVE',
        },
    });
    const creatorName = squad.members.find((m) => m.userId === userId)?.user.name ||
        'Một thành viên';
    void (0, notification_service_1.notifyTeamMembers)({
        teamId,
        excludeUserId: userId,
        type: 'CHALLENGE_CREATED',
        title: 'Thử thách mới!',
        message: `${creatorName} vừa tạo thử thách: ${created.title}.`,
    });
    const contributions = squad.members.map((m) => ({
        userId: m.user.id,
        name: m.user.name,
        avatar: m.user.avatarUrl,
        value: 0,
        percentage: 0,
    }));
    return {
        id: created.id,
        teamId: created.teamId,
        creatorId: created.creatorId,
        title: created.title,
        metricType: normalizeMetricType(created.metricType),
        targetValue: created.targetValue,
        currentValue: 0,
        progressPercent: 0,
        startDate: created.startDate,
        endDate: created.endDate,
        status: 'ACTIVE',
        createdAt: created.createdAt,
        canDelete: true,
        contributions,
    };
}
async function getTeamChallenges(userId, teamId) {
    const squad = await prisma_1.prisma.squad.findUnique({
        where: { id: teamId },
        select: {
            id: true,
            name: true,
            ownerId: true,
            members: {
                select: {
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
    });
    if (!squad) {
        throw new appError_1.AppError('Không tìm thấy tổ đội yêu cầu.', 404);
    }
    const isMember = squad.members.some((m) => m.userId === userId);
    if (!isMember) {
        throw new appError_1.AppError('Bạn không phải thành viên của tổ đội này.', 403);
    }
    const rawChallenges = await prisma_1.prisma.teamChallenge.findMany({
        where: { teamId },
        orderBy: { createdAt: 'desc' },
        take: MAX_CHALLENGES_RETURNED,
    });
    if (rawChallenges.length === 0) {
        return [];
    }
    const memberIds = squad.members.map((m) => m.userId);
    let minStart = rawChallenges[0].startDate;
    let maxEnd = rawChallenges[0].endDate;
    for (const ch of rawChallenges) {
        if (ch.startDate < minStart)
            minStart = ch.startDate;
        if (ch.endDate > maxEnd)
            maxEnd = ch.endDate;
    }
    const scans = await prisma_1.prisma.scanRecord.findMany({
        where: {
            userId: { in: memberIds },
            createdAt: {
                gte: minStart,
                lte: maxEnd,
            },
        },
        select: {
            userId: true,
            calories: true,
            distanceKm: true,
            createdAt: true,
        },
    });
    const now = new Date();
    const statusUpdates = [];
    const formatted = rawChallenges.map((ch) => {
        const metricType = normalizeMetricType(ch.metricType);
        const totalsByUser = new Map();
        for (const member of squad.members) {
            totalsByUser.set(member.userId, 0);
        }
        for (const scan of scans) {
            if (scan.createdAt < ch.startDate || scan.createdAt > ch.endDate) {
                continue;
            }
            const prev = totalsByUser.get(scan.userId) ?? 0;
            if (metricType === 'DISTANCE') {
                totalsByUser.set(scan.userId, prev + (scan.distanceKm ?? 0));
            }
            else if (metricType === 'CALORIES') {
                totalsByUser.set(scan.userId, prev + scan.calories);
            }
            else {
                totalsByUser.set(scan.userId, prev + 1);
            }
        }
        let rawTotal = 0;
        for (const val of totalsByUser.values()) {
            rawTotal += val;
        }
        const currentValue = roundMetricValue(rawTotal, metricType);
        const progressPercent = ch.targetValue > 0
            ? Math.min(100, Math.round((currentValue / ch.targetValue) * 100))
            : 0;
        const currentDbStatus = normalizeStatus(ch.status);
        let computedStatus = currentDbStatus;
        if (currentValue >= ch.targetValue) {
            computedStatus = 'COMPLETED';
        }
        else if (now > ch.endDate && currentDbStatus === 'ACTIVE') {
            computedStatus = 'EXPIRED';
        }
        if (computedStatus !== currentDbStatus) {
            statusUpdates.push(prisma_1.prisma.teamChallenge.update({
                where: { id: ch.id },
                data: { status: computedStatus },
            }));
            if (computedStatus === 'COMPLETED' && currentDbStatus !== 'COMPLETED') {
                void (0, notification_service_1.notifyTeamMembers)({
                    teamId,
                    type: 'CHALLENGE_COMPLETED',
                    title: 'Hoàn thành thử thách 🏆',
                    message: `Tổ đội ${squad.name} đã cán mốc ${ch.title}!`,
                });
            }
        }
        const contributions = squad.members
            .map((member) => {
            const value = roundMetricValue(totalsByUser.get(member.userId) ?? 0, metricType);
            const percentage = rawTotal > 0 ? Math.round((value / rawTotal) * 100) : 0;
            return {
                userId: member.user.id,
                name: member.user.name,
                avatar: member.user.avatarUrl,
                value,
                percentage,
            };
        })
            .sort((a, b) => b.value - a.value);
        return {
            id: ch.id,
            teamId: ch.teamId,
            creatorId: ch.creatorId,
            title: ch.title,
            metricType,
            targetValue: ch.targetValue,
            currentValue,
            progressPercent,
            startDate: ch.startDate,
            endDate: ch.endDate,
            status: computedStatus,
            createdAt: ch.createdAt,
            canDelete: ch.creatorId === userId || squad.ownerId === userId,
            contributions,
        };
    });
    if (statusUpdates.length > 0) {
        await Promise.all(statusUpdates);
    }
    const statusOrder = {
        ACTIVE: 0,
        COMPLETED: 1,
        EXPIRED: 2,
    };
    return formatted.sort((a, b) => {
        const diff = statusOrder[a.status] - statusOrder[b.status];
        if (diff !== 0)
            return diff;
        return b.createdAt.getTime() - a.createdAt.getTime();
    });
}
async function deleteTeamChallenge(userId, teamId, challengeId) {
    const challenge = await prisma_1.prisma.teamChallenge.findUnique({
        where: { id: challengeId },
        select: {
            id: true,
            teamId: true,
            creatorId: true,
            team: {
                select: { ownerId: true },
            },
        },
    });
    if (!challenge || challenge.teamId !== teamId) {
        throw new appError_1.AppError('Không tìm thấy thử thách yêu cầu.', 404);
    }
    const canDelete = challenge.creatorId === userId || challenge.team.ownerId === userId;
    if (!canDelete) {
        throw new appError_1.AppError('Chỉ người tạo thử thách hoặc trưởng nhóm mới có quyền xóa.', 403);
    }
    await prisma_1.prisma.teamChallenge.delete({
        where: { id: challengeId },
    });
    return { id: challengeId };
}
async function checkAndCompleteChallengesForUserTeams(userId) {
    try {
        const memberships = await prisma_1.prisma.squadMember.findMany({
            where: { userId },
            select: { squadId: true },
        });
        await Promise.all(memberships.map((m) => getTeamChallenges(userId, m.squadId)));
    }
    catch (error) {
        console.error('[CheckChallengesAfterScan Error]', error);
    }
}
