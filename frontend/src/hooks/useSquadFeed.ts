import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  keepPreviousData,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query';
import { squadApi } from '../api/squad.api';
import { QUERY_KEYS } from '../constants/config';
import {
  extractErrorMessage,
  formatDateKeyDisplay,
  getVietnamDateKey,
  shiftVietnamDateKey,
} from '../utils/formatters';

export function useSquadFeed(squadId: string | undefined) {
  const queryClient = useQueryClient();
  const todayKey = useMemo(() => getVietnamDateKey(new Date()), []);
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

  const query = useQuery({
    queryKey: [...QUERY_KEYS.SQUAD_FEED, squadId, selectedDate],
    queryFn: () => squadApi.getSquadDailyFeed(squadId as string, selectedDate),
    enabled: Boolean(squadId),
    placeholderData: keepPreviousData,
  });

  // Tải ngầm sẵn ảnh tổ đội của ngày liền trước để tời ngày không phải chờ
  useEffect(() => {
    if (!squadId) return;
    const prevDate = shiftVietnamDateKey(selectedDate, -1);
    void queryClient.prefetchQuery({
      queryKey: [...QUERY_KEYS.SQUAD_FEED, squadId, prevDate],
      queryFn: () => squadApi.getSquadDailyFeed(squadId, prevDate),
    });
  }, [squadId, selectedDate, queryClient]);

  return {
    feed: query.data ?? null,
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
  };
}
