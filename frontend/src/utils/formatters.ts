import type {
  GroupedScanDay,
  ScanCommentItem,
  ScanConfidence,
  ScanRecord,
} from '../types';

const VN_TIMEZONE = 'Asia/Ho_Chi_Minh';

export function formatCalories(value: number): string {
  return `${Math.round(value).toLocaleString('vi-VN')} kcal`;
}

export function formatDuration(minutes: number | null | undefined): string {
  if (minutes === null || minutes === undefined || Number.isNaN(minutes)) {
    return '--';
  }
  const totalSeconds = Math.round(minutes * 60);
  if (totalSeconds >= 3600) {
    const hours = Math.floor(totalSeconds / 3600);
    const remainMins = Math.floor((totalSeconds % 3600) / 60);
    return `${hours}g ${remainMins}p`;
  }
  const mins = Math.floor(totalSeconds / 60);
  const secs = totalSeconds % 60;
  if (secs === 0) {
    return `${mins} phút`;
  }
  return `${mins}:${String(secs).padStart(2, '0')} phút`;
}

export function formatDistance(km: number | null | undefined): string {
  if (km === null || km === undefined || Number.isNaN(km)) {
    return '--';
  }
  return `${km.toFixed(2)} km`;
}

export function formatVietnamDate(date: Date | string = new Date()): string {
  const d = typeof date === 'string' ? new Date(date) : date;
  return new Intl.DateTimeFormat('vi-VN', {
    timeZone: VN_TIMEZONE,
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  }).format(d);
}

export function formatVietnamTime(date: Date | string): string {
  const d = typeof date === 'string' ? new Date(date) : date;
  return new Intl.DateTimeFormat('vi-VN', {
    timeZone: VN_TIMEZONE,
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).format(d);
}

export function formatVietnamDateTime(date: Date | string): string {
  return `${formatVietnamTime(date)} • ${formatVietnamDate(date)}`;
}

export function getVietnamDateKey(date: Date | string = new Date()): string {
  const d = typeof date === 'string' ? new Date(date) : date;
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: VN_TIMEZONE,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(d);
}

export function shiftVietnamDateKey(
  dateKey: string,
  deltaDays: number
): string {
  const base = new Date(`${dateKey}T12:00:00.000+07:00`);
  const shifted = new Date(base.getTime() + deltaDays * 24 * 60 * 60 * 1000);
  return getVietnamDateKey(shifted);
}

export function formatDateKeyDisplay(dateKey: string): string {
  const todayKey = getVietnamDateKey(new Date());
  if (dateKey === todayKey) {
    return 'Hôm nay';
  }
  const yesterdayKey = shiftVietnamDateKey(todayKey, -1);
  if (dateKey === yesterdayKey) {
    return 'Hôm qua';
  }
  const [year, month, day] = dateKey.split('-');
  return day && month && year ? `${day}/${month}/${year}` : dateKey;
}

export function formatDateKeyGroupHeader(dateKey: string): string {
  const todayKey = getVietnamDateKey(new Date());
  const [year, month, day] = dateKey.split('-');
  const shortDayMonth = day && month ? `${day}/${month}` : dateKey;

  if (dateKey === todayKey) {
    return `Hôm nay · ${shortDayMonth}`;
  }
  const yesterdayKey = shiftVietnamDateKey(todayKey, -1);
  if (dateKey === yesterdayKey) {
    return `Hôm qua · ${shortDayMonth}`;
  }
  return day && month && year ? `${day}/${month}/${year}` : dateKey;
}

export function getShortFirstName(fullName: string): string {
  const parts = fullName.trim().split(/\s+/);
  return parts[parts.length - 1] || fullName;
}

export function getInitialLetter(name: string): string {
  const shortName = getShortFirstName(name);
  return (shortName[0] || 'W').toUpperCase();
}

export function computeTodaySummary(scans: ScanRecord[]): {
  calories: number;
  durationMinutes: number;
  sessions: number;
} {
  const todayKey = getVietnamDateKey(new Date());
  const todayScans = scans.filter(
    (item) => getVietnamDateKey(item.scannedAt) === todayKey
  );

  return todayScans.reduce(
    (acc, item) => ({
      calories: acc.calories + item.calories,
      durationMinutes: acc.durationMinutes + (item.durationMinutes ?? 0),
      sessions: acc.sessions + 1,
    }),
    { calories: 0, durationMinutes: 0, sessions: 0 }
  );
}

export function groupScansByDate(scans: ScanRecord[]): GroupedScanDay[] {
  const todayKey = getVietnamDateKey(new Date());
  const yesterdayKey = getVietnamDateKey(
    new Date(Date.now() - 24 * 60 * 60 * 1000)
  );

  const map = new Map<string, GroupedScanDay>();

  for (const scan of scans) {
    const key = getVietnamDateKey(scan.scannedAt);
    const existing = map.get(key);
    if (existing) {
      existing.items.push(scan);
      existing.totalCalories += scan.calories;
    } else {
      const formattedDate = formatVietnamDate(scan.scannedAt);
      let label = formattedDate;
      if (key === todayKey) {
        label = `Hôm nay • ${formattedDate}`;
      } else if (key === yesterdayKey) {
        label = `Hôm qua • ${formattedDate}`;
      }
      map.set(key, {
        dateKey: key,
        label,
        totalCalories: scan.calories,
        items: [scan],
      });
    }
  }

  return Array.from(map.values());
}

export function formatConfidenceLabel(confidence: ScanConfidence): {
  label: string;
  tone: 'high' | 'medium' | 'low';
} {
  if (confidence === 'HIGH') {
    return { label: 'Cao', tone: 'high' };
  }
  if (confidence === 'MEDIUM') {
    return { label: 'Trung bình', tone: 'medium' };
  }
  return { label: 'Thấp (nên kiểm tra lại)', tone: 'low' };
}

export function countTotalComments(comments: ScanCommentItem[]): number {
  return comments.reduce(
    (sum, item) => sum + 1 + (item.replies?.length ?? 0),
    0
  );
}

export function getOptimizedDriveImageUrl(
  driveFileId: string | null | undefined,
  size: 'w400' | 'w600' | 'w800' | 'w1600' = 'w600',
  fallbackUrl?: string
): string {
  if (!driveFileId) {
    return fallbackUrl || '';
  }
  return `https://drive.google.com/thumbnail?id=${encodeURIComponent(driveFileId)}&sz=${size}`;
}

export function extractErrorMessage(
  error: unknown,
  fallback = 'Đã có lỗi xảy ra. Vui lòng thử lại.'
): string {
  if (error instanceof Error && error.message) {
    return error.message;
  }
  return fallback;
}
