"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.analyzeAndCreateScan = analyzeAndCreateScan;
exports.uploadOriginalScanImage = uploadOriginalScanImage;
exports.createScan = createScan;
exports.getUserScans = getUserScans;
exports.updateScan = updateScan;
exports.deleteScan = deleteScan;
const prisma_1 = require("../config/prisma");
const appError_1 = require("../utils/appError");
const cache_util_1 = require("../utils/cache.util");
const date_util_1 = require("../utils/date.util");
const gemini_service_1 = require("./gemini.service");
const drive_service_1 = require("./drive.service");
const notification_service_1 = require("./notification.service");
const streak_service_1 = require("./streak.service");
const teamChallenge_service_1 = require("./teamChallenge.service");
const SCAN_RECORD_SELECT = {
    id: true,
    userId: true,
    calories: true,
    durationMinutes: true,
    distanceKm: true,
    confidence: true,
    driveFileId: true,
    driveFileUrl: true,
    thumbnailUrl: true,
    note: true,
    scanDate: true,
    scannedAt: true,
    createdAt: true,
};
async function invalidateScanRelatedCaches(userId) {
    (0, cache_util_1.invalidateUserCache)(userId);
    const memberships = await prisma_1.prisma.squadMember.findMany({
        where: { userId },
        select: {
            squadId: true,
            squad: {
                select: {
                    members: { select: { userId: true } },
                },
            },
        },
    });
    for (const membership of memberships) {
        (0, cache_util_1.invalidateSquadCache)(membership.squadId);
        for (const member of membership.squad.members) {
            (0, cache_util_1.deleteCacheByPrefix)(`squads:user:${member.userId}`);
        }
    }
}
async function analyzeAndCreateScan(userId, aiFile, note) {
    const analysis = await (0, gemini_service_1.analyzeTreadmillImage)(aiFile.buffer, aiFile.mimetype);
    if (!analysis.isTreadmillScreen || analysis.calories <= 0) {
        const errorMessage = !analysis.isTreadmillScreen
            ? 'Ảnh không phải màn hình máy chạy bộ. Vui lòng chụp rõ màn hình hiển thị thông số tập luyện.'
            : 'Không đọc được số calo hợp lệ (> 0) trên màn hình máy chạy bộ. Vui lòng chụp rõ nét hơn.';
        throw new appError_1.AppError(errorMessage, 422);
    }
    const scan = await prisma_1.prisma.scanRecord.create({
        data: {
            userId,
            calories: analysis.calories,
            durationMinutes: analysis.durationMinutes,
            distanceKm: analysis.distanceKm,
            confidence: analysis.confidence,
            driveFileId: '',
            driveFileUrl: '',
            thumbnailUrl: '',
            note: note?.trim() || null,
            scanDate: (0, date_util_1.getVietnamDateString)(),
        },
        select: SCAN_RECORD_SELECT,
    });
    const streakResult = await (0, streak_service_1.updateStreaksAfterScan)(userId);
    await invalidateScanRelatedCaches(userId);
    void (0, notification_service_1.notifyTeamsAfterUserScan)(userId, scan.distanceKm, scan.calories);
    void (0, teamChallenge_service_1.checkAndCompleteChallengesForUserTeams)(userId);
    return {
        scan,
        streak: streakResult.personalStreak,
        streakUpdate: {
            ...streakResult.personalStreak,
            isStreakLitToday: streakResult.isPersonalStreakLitToday,
            activatedSquadIds: streakResult.activatedSquadIds,
            litSquads: streakResult.litSquads,
        },
        activatedSquadIds: streakResult.activatedSquadIds,
        needsReview: analysis.needsReview,
        reviewWarning: analysis.reviewWarning,
    };
}
async function uploadOriginalScanImage(userId, scanId, originalFile) {
    const existing = await prisma_1.prisma.scanRecord.findFirst({
        where: { id: scanId, userId },
        select: { id: true, driveFileId: true },
    });
    if (!existing) {
        throw new appError_1.AppError('Không tìm thấy bản ghi quét ảnh.', 404);
    }
    const driveUpload = await (0, drive_service_1.uploadScanImageToDrive)(userId, originalFile.buffer, originalFile.mimetype);
    const updated = await prisma_1.prisma.scanRecord.update({
        where: { id: scanId },
        data: {
            driveFileId: driveUpload.driveFileId,
            driveFileUrl: driveUpload.driveFileUrl,
            thumbnailUrl: driveUpload.thumbnailUrl,
        },
        select: SCAN_RECORD_SELECT,
    });
    if (existing.driveFileId && existing.driveFileId !== driveUpload.driveFileId) {
        void (0, drive_service_1.deleteScanImageFromDrive)(existing.driveFileId);
    }
    await invalidateScanRelatedCaches(userId);
    return updated;
}
async function createScan(userId, file, note) {
    const [analysis, driveUpload] = await Promise.all([
        (0, gemini_service_1.analyzeTreadmillImage)(file.buffer, file.mimetype),
        (0, drive_service_1.uploadScanImageToDrive)(userId, file.buffer, file.mimetype),
    ]);
    if (!analysis.isTreadmillScreen || analysis.calories <= 0) {
        await (0, drive_service_1.deleteScanImageFromDrive)(driveUpload.driveFileId);
        const errorMessage = !analysis.isTreadmillScreen
            ? 'Ảnh không phải màn hình máy chạy bộ. Vui lòng chụp rõ màn hình hiển thị thông số tập luyện.'
            : 'Không đọc được số calo hợp lệ (> 0) trên màn hình máy chạy bộ. Vui lòng chụp rõ nét hơn.';
        throw new appError_1.AppError(errorMessage, 422);
    }
    const scan = await prisma_1.prisma.scanRecord.create({
        data: {
            userId,
            calories: analysis.calories,
            durationMinutes: analysis.durationMinutes,
            distanceKm: analysis.distanceKm,
            confidence: analysis.confidence,
            driveFileId: driveUpload.driveFileId,
            driveFileUrl: driveUpload.driveFileUrl,
            thumbnailUrl: driveUpload.thumbnailUrl,
            note: note?.trim() || null,
            scanDate: (0, date_util_1.getVietnamDateString)(),
        },
        select: SCAN_RECORD_SELECT,
    });
    const streakResult = await (0, streak_service_1.updateStreaksAfterScan)(userId);
    await invalidateScanRelatedCaches(userId);
    void (0, notification_service_1.notifyTeamsAfterUserScan)(userId, scan.distanceKm, scan.calories);
    void (0, teamChallenge_service_1.checkAndCompleteChallengesForUserTeams)(userId);
    return {
        scan,
        streak: streakResult.personalStreak,
        streakUpdate: {
            ...streakResult.personalStreak,
            isStreakLitToday: streakResult.isPersonalStreakLitToday,
            activatedSquadIds: streakResult.activatedSquadIds,
            litSquads: streakResult.litSquads,
        },
        activatedSquadIds: streakResult.activatedSquadIds,
        needsReview: analysis.needsReview,
        reviewWarning: analysis.reviewWarning,
    };
}
function computeDailyStats(records) {
    const totals = records.reduce((acc, item) => ({
        calories: acc.calories + item.calories,
        minutes: acc.minutes + (item.durationMinutes ?? 0),
        distance: acc.distance + (item.distanceKm ?? 0),
    }), { calories: 0, minutes: 0, distance: 0 });
    return {
        totalCalories: Math.round(totals.calories * 10) / 10,
        totalMinutes: Math.round(totals.minutes * 10) / 10,
        totalDistanceKm: Math.round(totals.distance * 100) / 100,
        totalSessions: records.length,
    };
}
function groupScansByVietnamDate(records) {
    const groupsMap = new Map();
    for (const record of records) {
        const dateKey = record.scanDate || (0, date_util_1.getVietnamDateString)(record.scannedAt);
        const bucket = groupsMap.get(dateKey);
        if (bucket) {
            bucket.push(record);
        }
        else {
            groupsMap.set(dateKey, [record]);
        }
    }
    return Array.from(groupsMap.entries())
        .sort(([dateA], [dateB]) => (dateA < dateB ? 1 : -1))
        .map(([date, scans]) => {
        const stats = computeDailyStats(scans);
        return {
            date,
            totalCalories: stats.totalCalories,
            totalMinutes: stats.totalMinutes,
            totalDistanceKm: stats.totalDistanceKm,
            sessionsCount: stats.totalSessions,
            scans,
        };
    });
}
async function getUserScans(userId, query) {
    const selectedDate = query.date?.trim() || null;
    const cacheKey = (0, cache_util_1.buildUserScansCacheKey)(userId, selectedDate, query.page, query.limit);
    const cached = (0, cache_util_1.getCache)(cacheKey);
    if (cached) {
        return cached;
    }
    let scannedAtFilter;
    if (selectedDate) {
        const dayRange = (0, date_util_1.getVietnamDayRange)(selectedDate);
        if (!dayRange) {
            throw new appError_1.AppError('Ngày không hợp lệ. Vui lòng dùng định dạng YYYY-MM-DD.', 400);
        }
        scannedAtFilter = {
            gte: dayRange.start,
            lt: dayRange.end,
        };
    }
    const listWhere = scannedAtFilter
        ? { userId, scannedAt: scannedAtFilter }
        : { userId };
    const skip = (query.page - 1) * query.limit;
    const [items, filteredTotal, allTimeTotal, aggregates] = await Promise.all([
        prisma_1.prisma.scanRecord.findMany({
            where: listWhere,
            orderBy: { scannedAt: 'desc' },
            skip,
            take: query.limit,
            select: SCAN_RECORD_SELECT,
        }),
        prisma_1.prisma.scanRecord.count({ where: listWhere }),
        prisma_1.prisma.scanRecord.count({ where: { userId } }),
        prisma_1.prisma.scanRecord.aggregate({
            where: { userId },
            _sum: {
                calories: true,
                durationMinutes: true,
                distanceKm: true,
            },
        }),
    ]);
    const totalPages = Math.max(1, Math.ceil(filteredTotal / query.limit));
    const result = {
        items,
        pagination: {
            page: query.page,
            limit: query.limit,
            total: filteredTotal,
            totalPages,
        },
        summary: {
            totalScans: allTimeTotal,
            totalCalories: Math.round((aggregates._sum.calories ?? 0) * 10) / 10,
            totalDurationMinutes: Math.round((aggregates._sum.durationMinutes ?? 0) * 10) / 10,
            totalDistanceKm: Math.round((aggregates._sum.distanceKm ?? 0) * 100) / 100,
        },
        selectedDate,
        dailyStats: computeDailyStats(items),
        groupedByDate: groupScansByVietnamDate(items),
    };
    (0, cache_util_1.setCache)(cacheKey, result);
    return result;
}
async function updateScan(userId, scanId, input) {
    const existing = await prisma_1.prisma.scanRecord.findFirst({
        where: { id: scanId, userId },
        select: { id: true },
    });
    if (!existing) {
        throw new appError_1.AppError('Không tìm thấy bản ghi quét ảnh.', 404);
    }
    const updated = await prisma_1.prisma.scanRecord.update({
        where: { id: scanId },
        data: {
            ...(input.calories !== undefined ? { calories: input.calories } : {}),
            ...(input.durationMinutes !== undefined
                ? { durationMinutes: input.durationMinutes }
                : {}),
            ...(input.distanceKm !== undefined
                ? { distanceKm: input.distanceKm }
                : {}),
            ...(input.note !== undefined ? { note: input.note } : {}),
        },
        select: SCAN_RECORD_SELECT,
    });
    await invalidateScanRelatedCaches(userId);
    return updated;
}
async function deleteScan(userId, scanId) {
    const existing = await prisma_1.prisma.scanRecord.findFirst({
        where: { id: scanId, userId },
        select: { id: true, driveFileId: true },
    });
    if (!existing) {
        throw new appError_1.AppError('Không tìm thấy bản ghi quét ảnh.', 404);
    }
    await prisma_1.prisma.scanRecord.delete({
        where: { id: existing.id },
    });
    await Promise.all([
        existing.driveFileId
            ? (0, drive_service_1.deleteScanImageFromDrive)(existing.driveFileId)
            : Promise.resolve(),
        invalidateScanRelatedCaches(userId),
    ]);
    return { id: existing.id };
}
