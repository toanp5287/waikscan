import { prisma } from '../config/prisma';
import { AppError } from '../utils/appError';
import {
  buildUserScansCacheKey,
  deleteCacheByPrefix,
  getCache,
  invalidateSquadCache,
  invalidateUserCache,
  setCache,
} from '../utils/cache.util';
import { getVietnamDateString, getVietnamDayRange } from '../utils/date.util';
import { analyzeTreadmillImage } from './gemini.service';
import {
  deleteScanImageFromDrive,
  uploadScanImageToDrive,
} from './drive.service';
import { notifyTeamsAfterUserScan } from './notification.service';
import {
  LitSquadInfo,
  PersonalStreakInfo,
  updateStreaksAfterScan,
} from './streak.service';
import { checkAndCompleteChallengesForUserTeams } from './teamChallenge.service';

export interface ScanStreakUpdate extends PersonalStreakInfo {
  isStreakLitToday: boolean;
  activatedSquadIds: string[];
  litSquads: LitSquadInfo[];
}

export interface ScanRecordItem {
  id: string;
  userId: string;
  calories: number;
  durationMinutes: number | null;
  distanceKm: number | null;
  confidence: string;
  driveFileId: string;
  driveFileUrl: string;
  thumbnailUrl: string;
  note: string | null;
  scanDate: string | null;
  scannedAt: Date;
  createdAt: Date;
}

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
} as const;

export interface CreateScanResult {
  scan: ScanRecordItem;
  streak: PersonalStreakInfo;
  streakUpdate: ScanStreakUpdate;
  activatedSquadIds: string[];
  needsReview: boolean;
  reviewWarning: string | null;
}

export interface GetScansQuery {
  page: number;
  limit: number;
  date?: string;
}

export interface ScanSummaryStats {
  totalScans: number;
  totalCalories: number;
  totalDurationMinutes: number;
  totalDistanceKm: number;
}

export interface DailyScanStats {
  totalCalories: number;
  totalMinutes: number;
  totalDistanceKm: number;
  totalSessions: number;
}

export interface GroupedScansByDateItem {
  date: string;
  totalCalories: number;
  totalMinutes: number;
  totalDistanceKm: number;
  sessionsCount: number;
  scans: ScanRecordItem[];
}

export interface GetScansResult {
  items: ScanRecordItem[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
  summary: ScanSummaryStats;
  selectedDate: string | null;
  dailyStats: DailyScanStats;
  groupedByDate: GroupedScansByDateItem[];
}

export interface UpdateScanInput {
  calories?: number;
  durationMinutes?: number | null;
  distanceKm?: number | null;
  note?: string | null;
}

async function invalidateScanRelatedCaches(userId: string): Promise<void> {
  invalidateUserCache(userId);
  const memberships = await prisma.squadMember.findMany({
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
    invalidateSquadCache(membership.squadId);
    for (const member of membership.squad.members) {
      deleteCacheByPrefix(`squads:user:${member.userId}`);
    }
  }
}

export async function analyzeAndCreateScan(
  userId: string,
  aiFile: Express.Multer.File,
  note?: string
): Promise<CreateScanResult> {
  const analysis = await analyzeTreadmillImage(aiFile.buffer, aiFile.mimetype);

  if (!analysis.isTreadmillScreen || analysis.calories <= 0) {
    const errorMessage = !analysis.isTreadmillScreen
      ? 'Ảnh không phải màn hình máy chạy bộ. Vui lòng chụp rõ màn hình hiển thị thông số tập luyện.'
      : 'Không đọc được số calo hợp lệ (> 0) trên màn hình máy chạy bộ. Vui lòng chụp rõ nét hơn.';
    throw new AppError(errorMessage, 422);
  }

  const scan = await prisma.scanRecord.create({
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
      scanDate: getVietnamDateString(),
    },
    select: SCAN_RECORD_SELECT,
  });

  const streakResult = await updateStreaksAfterScan(userId);
  await invalidateScanRelatedCaches(userId);

  void notifyTeamsAfterUserScan(userId, scan.distanceKm, scan.calories);
  void checkAndCompleteChallengesForUserTeams(userId);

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

export async function uploadOriginalScanImage(
  userId: string,
  scanId: string,
  originalFile: Express.Multer.File
): Promise<ScanRecordItem> {
  const existing = await prisma.scanRecord.findFirst({
    where: { id: scanId, userId },
    select: { id: true, driveFileId: true },
  });

  if (!existing) {
    throw new AppError('Không tìm thấy bản ghi quét ảnh.', 404);
  }

  const driveUpload = await uploadScanImageToDrive(
    userId,
    originalFile.buffer,
    originalFile.mimetype
  );

  const updated = await prisma.scanRecord.update({
    where: { id: scanId },
    data: {
      driveFileId: driveUpload.driveFileId,
      driveFileUrl: driveUpload.driveFileUrl,
      thumbnailUrl: driveUpload.thumbnailUrl,
    },
    select: SCAN_RECORD_SELECT,
  });

  if (existing.driveFileId && existing.driveFileId !== driveUpload.driveFileId) {
    void deleteScanImageFromDrive(existing.driveFileId);
  }

  await invalidateScanRelatedCaches(userId);
  return updated;
}

export async function createScan(
  userId: string,
  file: Express.Multer.File,
  note?: string
): Promise<CreateScanResult> {
  const [analysis, driveUpload] = await Promise.all([
    analyzeTreadmillImage(file.buffer, file.mimetype),
    uploadScanImageToDrive(userId, file.buffer, file.mimetype),
  ]);

  if (!analysis.isTreadmillScreen || analysis.calories <= 0) {
    await deleteScanImageFromDrive(driveUpload.driveFileId);
    const errorMessage = !analysis.isTreadmillScreen
      ? 'Ảnh không phải màn hình máy chạy bộ. Vui lòng chụp rõ màn hình hiển thị thông số tập luyện.'
      : 'Không đọc được số calo hợp lệ (> 0) trên màn hình máy chạy bộ. Vui lòng chụp rõ nét hơn.';
    throw new AppError(errorMessage, 422);
  }

  const scan = await prisma.scanRecord.create({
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
      scanDate: getVietnamDateString(),
    },
    select: SCAN_RECORD_SELECT,
  });

  const streakResult = await updateStreaksAfterScan(userId);
  await invalidateScanRelatedCaches(userId);

  void notifyTeamsAfterUserScan(userId, scan.distanceKm, scan.calories);
  void checkAndCompleteChallengesForUserTeams(userId);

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

function computeDailyStats(records: ScanRecordItem[]): DailyScanStats {
  const totals = records.reduce(
    (acc, item) => ({
      calories: acc.calories + item.calories,
      minutes: acc.minutes + (item.durationMinutes ?? 0),
      distance: acc.distance + (item.distanceKm ?? 0),
    }),
    { calories: 0, minutes: 0, distance: 0 }
  );

  return {
    totalCalories: Math.round(totals.calories * 10) / 10,
    totalMinutes: Math.round(totals.minutes * 10) / 10,
    totalDistanceKm: Math.round(totals.distance * 100) / 100,
    totalSessions: records.length,
  };
}

function groupScansByVietnamDate(
  records: ScanRecordItem[]
): GroupedScansByDateItem[] {
  const groupsMap = new Map<string, ScanRecordItem[]>();

  for (const record of records) {
    const dateKey = record.scanDate || getVietnamDateString(record.scannedAt);
    const bucket = groupsMap.get(dateKey);
    if (bucket) {
      bucket.push(record);
    } else {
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

export async function getUserScans(
  userId: string,
  query: GetScansQuery
): Promise<GetScansResult> {
  const selectedDate = query.date?.trim() || null;
  const cacheKey = buildUserScansCacheKey(
    userId,
    selectedDate,
    query.page,
    query.limit
  );
  const cached = getCache<GetScansResult>(cacheKey);
  if (cached) {
    return cached;
  }

  let scannedAtFilter: { gte: Date; lt: Date } | undefined;

  if (selectedDate) {
    const dayRange = getVietnamDayRange(selectedDate);
    if (!dayRange) {
      throw new AppError(
        'Ngày không hợp lệ. Vui lòng dùng định dạng YYYY-MM-DD.',
        400
      );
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
    prisma.scanRecord.findMany({
      where: listWhere,
      orderBy: { scannedAt: 'desc' },
      skip,
      take: query.limit,
      select: SCAN_RECORD_SELECT,
    }),
    prisma.scanRecord.count({ where: listWhere }),
    prisma.scanRecord.count({ where: { userId } }),
    prisma.scanRecord.aggregate({
      where: { userId },
      _sum: {
        calories: true,
        durationMinutes: true,
        distanceKm: true,
      },
    }),
  ]);

  const totalPages = Math.max(1, Math.ceil(filteredTotal / query.limit));

  const result: GetScansResult = {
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
      totalDurationMinutes:
        Math.round((aggregates._sum.durationMinutes ?? 0) * 10) / 10,
      totalDistanceKm:
        Math.round((aggregates._sum.distanceKm ?? 0) * 100) / 100,
    },
    selectedDate,
    dailyStats: computeDailyStats(items),
    groupedByDate: groupScansByVietnamDate(items),
  };

  setCache(cacheKey, result);
  return result;
}

export async function updateScan(
  userId: string,
  scanId: string,
  input: UpdateScanInput
): Promise<ScanRecordItem> {
  const existing = await prisma.scanRecord.findFirst({
    where: { id: scanId, userId },
    select: { id: true },
  });

  if (!existing) {
    throw new AppError('Không tìm thấy bản ghi quét ảnh.', 404);
  }

  const updated = await prisma.scanRecord.update({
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

export async function deleteScan(
  userId: string,
  scanId: string
): Promise<{ id: string }> {
  const existing = await prisma.scanRecord.findFirst({
    where: { id: scanId, userId },
    select: { id: true, driveFileId: true },
  });

  if (!existing) {
    throw new AppError('Không tìm thấy bản ghi quét ảnh.', 404);
  }

  await prisma.scanRecord.delete({
    where: { id: existing.id },
  });

  await Promise.all([
    existing.driveFileId
      ? deleteScanImageFromDrive(existing.driveFileId)
      : Promise.resolve(),
    invalidateScanRelatedCaches(userId),
  ]);

  return { id: existing.id };
}
