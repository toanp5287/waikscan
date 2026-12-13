import type { GetScansResponse } from '../types';

const SCAN_CACHE_PREFIX = 'walkscan_scans_cache:';
const SCAN_CACHE_TTL_MS = 24 * 60 * 60 * 1000;

interface CachedScanEntry {
  savedAt: number;
  data: GetScansResponse;
}

export function buildScanCacheKey(
  viewMode: string,
  dateFilter: string | undefined,
  page: number,
  limit: number
): string {
  return `${SCAN_CACHE_PREFIX}${viewMode}:${dateFilter ?? 'all'}:${page}:${limit}`;
}

export function getCachedScans(cacheKey: string): GetScansResponse | undefined {
  if (typeof window === 'undefined') {
    return undefined;
  }

  try {
    const raw = window.localStorage.getItem(cacheKey);
    if (!raw) {
      return undefined;
    }

    const parsed = JSON.parse(raw) as Partial<CachedScanEntry>;
    if (
      typeof parsed.savedAt !== 'number' ||
      !parsed.data ||
      !Array.isArray(parsed.data.items)
    ) {
      return undefined;
    }

    if (Date.now() - parsed.savedAt > SCAN_CACHE_TTL_MS) {
      window.localStorage.removeItem(cacheKey);
      return undefined;
    }

    return parsed.data;
  } catch {
    return undefined;
  }
}

export function setCachedScans(cacheKey: string, data: GetScansResponse): void {
  if (typeof window === 'undefined') {
    return;
  }

  try {
    const entry: CachedScanEntry = {
      savedAt: Date.now(),
      data,
    };
    window.localStorage.setItem(cacheKey, JSON.stringify(entry));
  } catch {
    // Bỏ qua nếu localStorage đầy hoặc bị chặn ở chế độ ẩn danh
  }
}
