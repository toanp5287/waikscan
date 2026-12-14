import { useCallback, useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { authApi } from '../api/auth.api';
import { ROUTES } from '../constants/config';
import { useAuth } from './useAuth';

const BRIDGE_SESSION_STORAGE_KEY = 'walkscan_ios16_bridge_session';
const POLL_INTERVAL_MS = 2500;

function generateUuid(): string {
  if (
    typeof crypto !== 'undefined' &&
    typeof crypto.randomUUID === 'function'
  ) {
    return crypto.randomUUID();
  }
  return `ws-${Date.now().toString(36)}-${Math.random()
    .toString(36)
    .slice(2, 12)}`;
}

function getOrCreateBridgeSessionId(): string {
  try {
    const existing = window.localStorage.getItem(BRIDGE_SESSION_STORAGE_KEY);
    if (existing && existing.length >= 8) {
      return existing;
    }
    const created = generateUuid();
    window.localStorage.setItem(BRIDGE_SESSION_STORAGE_KEY, created);
    return created;
  } catch {
    return generateUuid();
  }
}

function clearStoredBridgeSessionId(): void {
  try {
    window.localStorage.removeItem(BRIDGE_SESSION_STORAGE_KEY);
  } catch {
    // Bỏ qua nếu trình duyệt chặn localStorage
  }
}

export interface UseIos16SafariBridgeResult {
  bridgeUrl: string;
  isPolling: boolean;
  hasCopiedLink: boolean;
  statusMessage: string | null;
  openSafariBridge: () => Promise<void>;
}

export function useIos16SafariBridge(): UseIos16SafariBridgeResult {
  const navigate = useNavigate();
  const { completeBridgeLogin } = useAuth();
  const [sessionId] = useState<string>(() => getOrCreateBridgeSessionId());
  const [isPolling, setIsPolling] = useState(false);
  const [hasCopiedLink, setHasCopiedLink] = useState(false);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  const checkingRef = useRef(false);
  const completedRef = useRef(false);

  const origin =
    typeof window !== 'undefined'
      ? window.location.origin
      : 'https://waikscan.vercel.app';
  const bridgeUrl = `${origin}/login?bridge_session=${encodeURIComponent(
    sessionId
  )}`;

  const checkBridgeStatus = useCallback(async () => {
    if (checkingRef.current || completedRef.current) {
      return;
    }

    checkingRef.current = true;
    try {
      const result = await authApi.getBridgeStatus(sessionId);
      if (result.status === 'completed') {
        completedRef.current = true;
        clearStoredBridgeSessionId();
        completeBridgeLogin({ token: result.token, user: result.user });
        navigate(ROUTES.HOME, { replace: true });
      }
    } catch {
      // Bỏ qua lỗi mạng tạm thời trong lúc polling
    } finally {
      checkingRef.current = false;
    }
  }, [completeBridgeLogin, navigate, sessionId]);

  useEffect(() => {
    if (!isPolling) {
      return;
    }

    const intervalId = window.setInterval(() => {
      void checkBridgeStatus();
    }, POLL_INTERVAL_MS);

    const handleVisibilityChange = () => {
      if (document.visibilityState === 'visible') {
        void checkBridgeStatus();
      }
    };

    const handleFocus = () => {
      void checkBridgeStatus();
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);
    window.addEventListener('focus', handleFocus);

    return () => {
      window.clearInterval(intervalId);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      window.removeEventListener('focus', handleFocus);
    };
  }, [checkBridgeStatus, isPolling]);

  const openSafariBridge = useCallback(async () => {
    setIsPolling(true);
    setStatusMessage(null);

    if (navigator.clipboard?.writeText) {
      try {
        await navigator.clipboard.writeText(bridgeUrl);
        setHasCopiedLink(true);
      } catch {
        setHasCopiedLink(false);
      }
    }

    if (typeof navigator.share === 'function') {
      try {
        await navigator.share({
          title: 'Đăng nhập WalkScan',
          url: bridgeUrl,
        });
        setStatusMessage(
          'Đang chờ bạn hoàn tất đăng nhập trên Safari rồi quay lại WalkScan...'
        );
        void checkBridgeStatus();
        return;
      } catch (error: unknown) {
        if (error instanceof Error && error.name === 'AbortError') {
          setStatusMessage(
            'Đã sao chép link! Hãy mở ứng dụng Safari và dán link để đăng nhập.'
          );
          return;
        }
      }
    }

    setStatusMessage(
      'Đã sao chép link đăng nhập! Hãy mở Safari, dán link để đăng nhập rồi quay lại WalkScan.'
    );
  }, [bridgeUrl, checkBridgeStatus]);

  return {
    bridgeUrl,
    isPolling,
    hasCopiedLink,
    statusMessage,
    openSafariBridge,
  };
}
