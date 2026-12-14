import {
  createContext,
  useCallback,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import { Browser } from '@capacitor/browser';
import { Capacitor } from '@capacitor/core';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { authApi, type GoogleCredentialPayload } from '../api/auth.api';
import { QUERY_KEYS } from '../constants/config';
import type { UserProfile } from '../types';
import {
  clearStoredToken,
  getStoredToken,
  setStoredToken,
} from '../utils/storage';

export interface AuthContextValue {
  user: UserProfile | null;
  token: string | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  loginWithGoogle: () => void;
  loginWithGoogleToken: (payload: GoogleCredentialPayload) => Promise<void>;
  completeLogin: (accessToken: string) => Promise<void>;
  logout: () => void;
  refreshUser: () => Promise<void>;
}

export const AuthContext = createContext<AuthContextValue | null>(null);

interface AuthProviderProps {
  children: ReactNode;
}

export function AuthProvider({ children }: AuthProviderProps) {
  const queryClient = useQueryClient();
  const [token, setToken] = useState<string | null>(() => getStoredToken());

  const {
    data: userData,
    isLoading: isFetchingUser,
    isError,
  } = useQuery({
    queryKey: QUERY_KEYS.ME,
    queryFn: async () => {
      const me = await authApi.getMe();
      if (me.token && me.token !== getStoredToken()) {
        setStoredToken(me.token);
        setToken(me.token);
      }
      return me;
    },
    enabled: Boolean(token),
    retry: false,
    staleTime: 5 * 60 * 1000,
  });

  // Tự động kiểm tra lại phiên đăng nhập khi người dùng quay lại app (VD: vừa đăng nhập xong bên Safari)
  const syncSessionFromServer = useCallback(async () => {
    const stored = getStoredToken();
    if (stored && stored !== token) {
      setToken(stored);
      await queryClient.invalidateQueries({ queryKey: QUERY_KEYS.ME });
      return;
    }

    if (!stored) {
      try {
        const me = await authApi.getMe();
        if (me.token) {
          setStoredToken(me.token);
          setToken(me.token);
        }
        queryClient.setQueryData(QUERY_KEYS.ME, me);
      } catch {
        // Chưa có phiên đăng nhập cookie trên trình duyệt
      }
    }
  }, [token, queryClient]);

  useEffect(() => {
    const handleVisibilityChange = () => {
      if (document.visibilityState === 'visible') {
        void syncSessionFromServer();
      }
    };
    const handleFocus = () => {
      void syncSessionFromServer();
    };

    window.addEventListener('focus', handleFocus);
    document.addEventListener('visibilitychange', handleVisibilityChange);
    return () => {
      window.removeEventListener('focus', handleFocus);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    };
  }, [syncSessionFromServer]);

  const loginWithGoogle = useCallback(() => {
    if (Capacitor.isNativePlatform()) {
      void Browser.open({ url: authApi.getGoogleLoginUrl('mobile') });
      return;
    }
    window.location.assign(authApi.getGoogleLoginUrl());
  }, []);

  const loginWithGoogleToken = useCallback(
    async (payload: GoogleCredentialPayload) => {
      const result = await authApi.loginWithGoogleCredential(payload);
      setStoredToken(result.token);
      setToken(result.token);
      queryClient.setQueryData(QUERY_KEYS.ME, result.user);
    },
    [queryClient]
  );

  const completeLogin = useCallback(
    async (accessToken: string) => {
      setStoredToken(accessToken);
      setToken(accessToken);
      await queryClient.invalidateQueries({ queryKey: QUERY_KEYS.ME });
    },
    [queryClient]
  );

  const logout = useCallback(() => {
    clearStoredToken();
    setToken(null);
    queryClient.clear();
    void authApi.logoutSession().catch(() => {
      // Bỏ qua lỗi mạng khi xóa cookie phiên
    });
  }, [queryClient]);

  const refreshUser = useCallback(async () => {
    await queryClient.invalidateQueries({ queryKey: QUERY_KEYS.ME });
  }, [queryClient]);

  const user = !isError ? (userData ?? null) : null;
  const isAuthenticated = Boolean(user);
  const isLoading = Boolean(token) && isFetchingUser;

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      token,
      isAuthenticated,
      isLoading,
      loginWithGoogle,
      loginWithGoogleToken,
      completeLogin,
      logout,
      refreshUser,
    }),
    [
      user,
      token,
      isAuthenticated,
      isLoading,
      loginWithGoogle,
      loginWithGoogleToken,
      completeLogin,
      logout,
      refreshUser,
    ]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
