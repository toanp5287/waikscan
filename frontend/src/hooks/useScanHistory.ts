import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query';
import { scanApi } from '../api/scan.api';
import { QUERY_KEYS } from '../constants/config';
import {
  computeTodaySummary,
  extractErrorMessage,
  formatDateKeyDisplay,
  getVietnamDateKey,
  shiftVietnamDateKey,
} from '../utils/formatters';
import {
  buildScanCacheKey,
  getCachedScans,
  setCachedScans,
} from '../utils/scanCache';

export type HistoryViewMode = 'by-day' | 'all';

export function useScanHistory(
  page = 1,
  limit = 50,
  initialViewMode: HistoryViewMode = 'by-day'
) {
  const queryClient = useQueryClient();
  const todayKey = useMemo(() => getVietnamDateKey(new Date()), []);

  const [viewMode, setViewMode] = useState<HistoryViewMode>(initialViewMode);
  const [selectedDate, setSelectedDateState] = useState<string>(todayKey);

  const canGoNext = selectedDate < todayKey;
  const displayDateLabel = useMemo(
    () => formatDateKeyDisplay(selectedDate),
    [selectedDate]
  );

  const setSelectedDate = useCallback(
    (nextDate: string) => {
      if (!nextDate) return;
      setSelectedDateState(nextDate > todayKey ? todayKey : nextDate);
    },
    [todayKey]
  );

  const goToPrevDay = useCallback(() => {
    setSelectedDateState((prev) => shiftVietnamDateKey(prev, -1));
  }, []);

  const goToNextDay = useCallback(() => {
    setSelectedDateState((prev) => {
      if (prev >= todayKey) return todayKey;
      const next = shiftVietnamDateKey(prev, 1);
      return next > todayKey ? todayKey : next;
    });
  }, [todayKey]);

  const activeDateFilter = viewMode === 'by-day' ? selectedDate : undefined;
  const cacheKey = useMemo(
    () => buildScanCacheKey(viewMode, activeDateFilter, page, limit),
    [viewMode, activeDateFilter, page, limit]
  );

  const query = useQuery({
    queryKey: [
      ...QUERY_KEYS.SCANS,
      viewMode,
      activeDateFilter ?? 'all',
      page,
      limit,
    ],
    queryFn: () => scanApi.getScans(page, limit, activeDateFilter),
    initialData: () => getCachedScans(cacheKey),
    initialDataUpdatedAt: 0,
    placeholderData: keepPreviousData,
  });

  // Cập nhật localStorage cache (Stale-While-Revalidate) khi có dữ liệu mới từ API
  useEffect(() => {
    if (query.data && query.dataUpdatedAt > 0) {
      setCachedScans(cacheKey, query.data);
    }
  }, [cacheKey, query.data, query.dataUpdatedAt]);

  // Tải ngầm sẵn dữ liệu ngày liền trước để bấm lùi ngày tức thì
  useEffect(() => {
    if (viewMode !== 'by-day') return;
    const prevDate = shiftVietnamDateKey(selectedDate, -1);
    void queryClient.prefetchQuery({
      queryKey: [...QUERY_KEYS.SCANS, 'by-day', prevDate, page, limit],
      queryFn: () => scanApi.getScans(page, limit, prevDate),
    });
  }, [viewMode, selectedDate, page, limit, queryClient]);

  const deleteMutation = useMutation({
    mutationFn: (scanId: string) => scanApi.deleteScan(scanId),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: QUERY_KEYS.SCANS });
    },
  });

  const items = query.data?.items ?? [];
  const dailyGroups = query.data?.groupedByDate ?? [];
  const todaySummary = useMemo(() => computeTodaySummary(items), [items]);

  const summary = query.data?.summary ?? {
    totalScans: 0,
    totalCalories: 0,
    totalDurationMinutes: 0,
    totalDistanceKm: 0,
  };

  return {
    items,
    dailyGroups,
    todaySummary,
    summary,
    viewMode,
    setViewMode,
    selectedDate,
    todayKey,
    displayDateLabel,
    canGoNext,
    setSelectedDate,
    goToPrevDay,
    goToNextDay,
    isLoading: query.isLoading,
    isFetching: query.isFetching,
    error: query.error ? extractErrorMessage(query.error) : null,
    deleteScan: deleteMutation.mutate,
    isDeleting: deleteMutation.isPending,
    deletingId: deleteMutation.isPending ? deleteMutation.variables : null,
    deleteError: deleteMutation.error
      ? extractErrorMessage(deleteMutation.error)
      : null,
  };
}
