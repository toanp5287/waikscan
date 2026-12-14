import {
  createContext,
  useCallback,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { authApi, type GoogleLoginResponse } from '../api/auth.api';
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
  loginWithGoogleCode: (code: string) => Promise<void>;
  completeBridgeLogin: (result: GoogleLoginResponse) => void;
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

  const completeBridgeLogin = useCallback(
    (result: GoogleLoginResponse) => {
      setStoredToken(result.token);
      setToken(result.token);
      queryClient.setQueryData(QUERY_KEYS.ME, result.user);
    },
    [queryClient]
  );

  const loginWithGoogleCode = useCallback(
    async (code: string) => {
      const result = await authApi.loginWithGoogleCode(code);
      completeBridgeLogin(result);
    },
    [completeBridgeLogin]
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
      loginWithGoogleCode,
      completeBridgeLogin,
      logout,
      refreshUser,
    }),
    [
      user,
      token,
      isAuthenticated,
      isLoading,
      loginWithGoogleCode,
      completeBridgeLogin,
      logout,
      refreshUser,
    ]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
