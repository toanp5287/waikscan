import {
  createContext,
  useCallback,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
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
  loginWithGoogleCredential: (credential: string) => Promise<void>;
  loginWithGoogleCode: (code: string) => Promise<void>;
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
    staleTime: 5 * 60 * 1000,
  });

  const loginWithGoogleCredential = useCallback(
    async (credential: string) => {
      const authResult = await authApi.verifyGoogleCredential(credential);
      setStoredToken(authResult.token);
      setToken(authResult.token);
      queryClient.setQueryData(QUERY_KEYS.ME, authResult.user);
    },
    [queryClient]
  );

  const loginWithGoogleCode = useCallback(
    async (code: string) => {
      const authResult = await authApi.verifyGoogleCode(code);
      setStoredToken(authResult.token);
      setToken(authResult.token);
      queryClient.setQueryData(QUERY_KEYS.ME, authResult.user);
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
      loginWithGoogleCredential,
      loginWithGoogleCode,
      completeLogin,
      logout,
      refreshUser,
    }),
    [
      user,
      token,
      isAuthenticated,
      isLoading,
      loginWithGoogleCredential,
      loginWithGoogleCode,
      completeLogin,
      logout,
      refreshUser,
    ]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
