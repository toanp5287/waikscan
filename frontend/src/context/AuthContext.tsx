import {
  createContext,
  useCallback,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import { Browser } from '@capacitor/browser';
import { Capacitor } from '@capacitor/core';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { authApi } from '../api/auth.api';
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
    queryFn: authApi.getMe,
    enabled: Boolean(token),
    retry: false,
    staleTime: 60 * 1000,
  });

  const loginWithGoogle = useCallback(() => {
    if (Capacitor.isNativePlatform()) {
      void Browser.open({ url: authApi.getGoogleLoginUrl('mobile') });
      return;
    }
    window.location.assign(authApi.getGoogleLoginUrl());
  }, []);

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
  }, [queryClient]);

  const refreshUser = useCallback(async () => {
    await queryClient.invalidateQueries({ queryKey: QUERY_KEYS.ME });
  }, [queryClient]);

  const user = token && !isError ? (userData ?? null) : null;
  const isAuthenticated = Boolean(token && user);
  const isLoading = Boolean(token) && isFetchingUser;

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      token,
      isAuthenticated,
      isLoading,
      loginWithGoogle,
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
      completeLogin,
      logout,
      refreshUser,
    ]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
