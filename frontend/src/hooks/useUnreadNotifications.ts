import { useCallback, useEffect, useRef, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  notificationApi,
  type AppNotificationItem,
} from '../api/notification.api';
import { QUERY_KEYS } from '../constants/config';
import { useAuth } from './useAuth';

const SHOWN_TOAST_IDS_KEY = 'walkscan_shown_toast_ids';
const POLL_INTERVAL_MS = 12_000;
const TOAST_AUTO_HIDE_MS = 4500;

export interface ActiveInAppToast {
  id: string;
  title: string;
  message: string;
  teamId: string | null;
}

function readShownToastIds(): Set<string> {
  try {
    const raw = window.sessionStorage.getItem(SHOWN_TOAST_IDS_KEY);
    if (!raw) return new Set();
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) return new Set();
    return new Set(parsed.filter((v): v is string => typeof v === 'string'));
  } catch {
    return new Set();
  }
}

function saveShownToastIds(ids: Set<string>): void {
  try {
    const trimmed = Array.from(ids).slice(-100);
    window.sessionStorage.setItem(SHOWN_TOAST_IDS_KEY, JSON.stringify(trimmed));
  } catch {
    // Bỏ qua nếu trình duyệt chặn sessionStorage
  }
}

export function useUnreadNotifications() {
  const { isAuthenticated } = useAuth();
  const queryClient = useQueryClient();
  const [activeToast, setActiveToast] = useState<ActiveInAppToast | null>(null);
  const hideTimerRef = useRef<number | null>(null);

  const query = useQuery({
    queryKey: QUERY_KEYS.UNREAD_NOTIFICATIONS,
    queryFn: notificationApi.getUnread,
    enabled: isAuthenticated,
    refetchInterval: isAuthenticated ? POLL_INTERVAL_MS : false,
    refetchOnWindowFocus: true,
    staleTime: 8_000,
  });

  const markReadMutation = useMutation({
    mutationFn: (ids?: string[]) => notificationApi.markRead(ids),
    onSuccess: () => {
      queryClient.setQueryData<AppNotificationItem[]>(
        QUERY_KEYS.UNREAD_NOTIFICATIONS,
        []
      );
    },
  });

  const showToast = useCallback((toast: ActiveInAppToast) => {
    setActiveToast(toast);
    if (hideTimerRef.current !== null) {
      window.clearTimeout(hideTimerRef.current);
    }
    hideTimerRef.current = window.setTimeout(() => {
      setActiveToast(null);
      hideTimerRef.current = null;
    }, TOAST_AUTO_HIDE_MS);
  }, []);

  const dismissToast = useCallback(() => {
    if (hideTimerRef.current !== null) {
      window.clearTimeout(hideTimerRef.current);
      hideTimerRef.current = null;
    }
    setActiveToast(null);
  }, []);

  // Refetch ngay khi người dùng quay lại app (catch-up)
  useEffect(() => {
    if (!isAuthenticated) {
      return;
    }

    const handleVisibilityChange = () => {
      if (document.visibilityState === 'visible') {
        void query.refetch();
      }
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);
    return () => {
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    };
  }, [isAuthenticated, query]);

  // Hiển thị toast cho các thông báo chưa từng trượt lên trong phiên hiện tại
  useEffect(() => {
    const items = query.data;
    if (!isAuthenticated || !items || items.length === 0) {
      return;
    }

    const shownIds = readShownToastIds();
    const unseen = items.filter((item) => !shownIds.has(item.id));
    if (unseen.length === 0) {
      return;
    }

    for (const item of unseen) {
      shownIds.add(item.id);
    }
    saveShownToastIds(shownIds);

    if (unseen.length >= 2) {
      showToast({
        id: `summary-${unseen[0].id}`,
        title: 'Thông báo tổ đội',
        message: `Bạn có ${unseen.length} thông báo mới trong tổ đội — Chạm để xem`,
        teamId: unseen[0].teamId,
      });
    } else {
      const single = unseen[0];
      showToast({
        id: single.id,
        title: single.title,
        message: single.message,
        teamId: single.teamId,
      });
    }
  }, [isAuthenticated, query.data, showToast]);

  const markAllRead = useCallback(() => {
    if (!isAuthenticated || (query.data?.length ?? 0) === 0) {
      return;
    }
    if (markReadMutation.isPending) {
      return;
    }
    markReadMutation.mutate(undefined);
  }, [isAuthenticated, markReadMutation, query.data?.length]);

  return {
    unreadNotifications: query.data ?? [],
    unreadCount: query.data?.length ?? 0,
    activeToast,
    dismissToast,
    markAllRead,
  };
}
