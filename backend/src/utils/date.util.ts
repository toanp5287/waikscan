const VN_TIMEZONE = 'Asia/Ho_Chi_Minh';
const DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/;

export function getVietnamDateString(date: Date = new Date()): string {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: VN_TIMEZONE,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(date);
}

export function getYesterdayVietnamDateString(): string {
  const yesterday = new Date(Date.now() - 24 * 60 * 60 * 1000);
  return getVietnamDateString(yesterday);
}

export function getVietnamDayRange(
  dateString: string
): { start: Date; end: Date } | null {
  if (!DATE_REGEX.test(dateString)) {
    return null;
  }

  const start = new Date(`${dateString}T00:00:00.000+07:00`);
  if (Number.isNaN(start.getTime())) {
    return null;
  }

  // Kiểm tra ngày lịch hợp lệ (VD: tránh 2026-02-31 bị tự nhảy sang tháng 3)
  if (getVietnamDateString(start) !== dateString) {
    return null;
  }

  const end = new Date(start.getTime() + 24 * 60 * 60 * 1000);
  return { start, end };
}
