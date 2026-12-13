import { Prisma } from '@prisma/client';
import { prisma } from '../config/prisma';
import { AppError } from '../utils/appError';
import {
  getVietnamDateString,
  getYesterdayVietnamDateString,
} from '../utils/date.util';

export type StreakStatus = 'ACTIVE_TODAY' | 'AT_RISK' | 'BROKEN';

export interface PersonalStreakInfo {
  currentStreak: number;
  longestStreak: number;
  lastScanDate: string | null;
  status: StreakStatus;
  scannedToday: boolean;
}

export interface LitSquadInfo {
  id: string;
  name: string;
  currentStreak: number;
}

export interface StreakUpdateResult {
  personalStreak: PersonalStreakInfo;
  isPersonalStreakLitToday: boolean;
  activatedSquadIds: string[];
  litSquads: LitSquadInfo[];
}

export function computeStreakState(
  currentStreak: number,
  longestStreak: number,
  lastActiveDate: string | null
): PersonalStreakInfo {
  const today = getVietnamDateString();
  const yesterday = getYesterdayVietnamDateString();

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

export async function tryActivateSquadStreakTx(
  tx: Prisma.TransactionClient,
  squadId: string
): Promise<LitSquadInfo | null> {
  const today = getVietnamDateString();
  const yesterday = getYesterdayVietnamDateString();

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
  const allScannedToday = squad.members.every(
    (member) => member.lastScanDate === today
  );

  if (
    !isValidSquadSize ||
    !allScannedToday ||
    squad.lastCompletedDate === today
  ) {
    return null;
  }

  const nextSquadStreak =
    squad.lastCompletedDate === yesterday ? squad.currentStreak + 1 : 1;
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

export async function updateStreaksAfterScan(
  userId: string
): Promise<StreakUpdateResult> {
  const today = getVietnamDateString();
  const yesterday = getYesterdayVietnamDateString();

  return prisma.$transaction(async (tx) => {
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
      throw new AppError('Không tìm thấy thông tin người dùng.', 404);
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

    const litSquads: LitSquadInfo[] = [];

    for (const squad of userSquads) {
      const lit = await tryActivateSquadStreakTx(tx, squad.id);
      if (lit) {
        litSquads.push(lit);
      }
    }

    const personalStreak = computeStreakState(
      updatedCurrentStreak,
      updatedLongestStreak,
      today
    );

    return {
      personalStreak,
      isPersonalStreakLitToday,
      activatedSquadIds: litSquads.map((s) => s.id),
      litSquads,
    };
  });
}
