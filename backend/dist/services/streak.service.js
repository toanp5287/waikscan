"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.computeStreakState = computeStreakState;
exports.tryActivateSquadStreakTx = tryActivateSquadStreakTx;
exports.updateStreaksAfterScan = updateStreaksAfterScan;
const prisma_1 = require("../config/prisma");
const appError_1 = require("../utils/appError");
const date_util_1 = require("../utils/date.util");
function computeStreakState(currentStreak, longestStreak, lastActiveDate) {
    const today = (0, date_util_1.getVietnamDateString)();
    const yesterday = (0, date_util_1.getYesterdayVietnamDateString)();
    if (lastActiveDate === today && currentStreak > 0) {
        return {
            currentStreak,
            longestStreak,
            lastScanDate: lastActiveDate,
            status: 'ACTIVE_TODAY',
            scannedToday: true,
        };
    }
    if (lastActiveDate === yesterday && currentStreak > 0) {
        return {
            currentStreak,
            longestStreak,
            lastScanDate: lastActiveDate,
            status: 'AT_RISK',
            scannedToday: false,
        };
    }
    return {
        currentStreak: 0,
        longestStreak,
        lastScanDate: lastActiveDate,
        status: 'BROKEN',
        scannedToday: false,
    };
}
async function tryActivateSquadStreakTx(tx, squadId) {
    const today = (0, date_util_1.getVietnamDateString)();
    const yesterday = (0, date_util_1.getYesterdayVietnamDateString)();
    const squad = await tx.squad.findUnique({
        where: { id: squadId },
        include: {
            members: {
                select: {
                    userId: true,
                    lastScanDate: true,
                },
            },
        },
    });
    if (!squad) {
        return null;
    }
    const memberCount = squad.members.length;
    const isValidSquadSize = memberCount >= 2 && memberCount <= 6;
    const allScannedToday = squad.members.every((member) => member.lastScanDate === today);
    if (!isValidSquadSize ||
        !allScannedToday ||
        squad.lastCompletedDate === today) {
        return null;
    }
    const nextSquadStreak = squad.lastCompletedDate === yesterday ? squad.currentStreak + 1 : 1;
    const nextSquadLongest = Math.max(squad.longestStreak, nextSquadStreak);
    await tx.squad.update({
        where: { id: squad.id },
        data: {
            currentStreak: nextSquadStreak,
            longestStreak: nextSquadLongest,
            lastCompletedDate: today,
        },
    });
    return {
        id: squad.id,
        name: squad.name,
        currentStreak: nextSquadStreak,
    };
}
async function updateStreaksAfterScan(userId) {
    const today = (0, date_util_1.getVietnamDateString)();
    const yesterday = (0, date_util_1.getYesterdayVietnamDateString)();
    return prisma_1.prisma.$transaction(async (tx) => {
        const user = await tx.user.findUnique({
            where: { id: userId },
            select: {
                id: true,
                currentStreak: true,
                longestStreak: true,
                lastScanDate: true,
            },
        });
        if (!user) {
            throw new appError_1.AppError('Không tìm thấy thông tin người dùng.', 404);
        }
        let updatedCurrentStreak = user.currentStreak;
        let updatedLongestStreak = user.longestStreak;
        const isPersonalStreakLitToday = user.lastScanDate !== today;
        if (isPersonalStreakLitToday) {
            updatedCurrentStreak =
                user.lastScanDate === yesterday ? user.currentStreak + 1 : 1;
            updatedLongestStreak = Math.max(user.longestStreak, updatedCurrentStreak);
            await tx.user.update({
                where: { id: userId },
                data: {
                    currentStreak: updatedCurrentStreak,
                    longestStreak: updatedLongestStreak,
                    lastScanDate: today,
                },
            });
        }
        await tx.squadMember.updateMany({
            where: { userId },
            data: { lastScanDate: today },
        });
        const userSquads = await tx.squad.findMany({
            where: {
                members: {
                    some: { userId },
                },
            },
            select: { id: true },
        });
        const litSquads = [];
        for (const squad of userSquads) {
            const lit = await tryActivateSquadStreakTx(tx, squad.id);
            if (lit) {
                litSquads.push(lit);
            }
        }
        const personalStreak = computeStreakState(updatedCurrentStreak, updatedLongestStreak, today);
        return {
            personalStreak,
            isPersonalStreakLitToday,
            activatedSquadIds: litSquads.map((s) => s.id),
            litSquads,
        };
    });
}
