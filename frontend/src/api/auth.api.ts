import { API_BASE_URL } from '../constants/config';
import type { ApiResponse, UserProfile } from '../types';
import { axiosClient } from './axiosClient';

export interface GoogleAuthResult {
  token: string;
  user: UserProfile;
}

let cachedClientId: string | null = null;

export const authApi = {
  getGoogleLoginUrl(platform?: 'mobile'): string {
    const baseUrl = `${API_BASE_URL}/auth/google`;
    return platform === 'mobile' ? `${baseUrl}?platform=mobile` : baseUrl;
  },

  async getGoogleClientId(): Promise<string> {
    const envClientId = import.meta.env.VITE_GOOGLE_CLIENT_ID as
      | string
      | undefined;
    if (envClientId && envClientId.trim()) {
      return envClientId.trim();
    }
    if (cachedClientId) {
      return cachedClientId;
    }
    const response = await axiosClient.get<ApiResponse<{ clientId: string }>>(
      '/auth/google/config'
    );
    cachedClientId = response.data.data.clientId;
    return cachedClientId;
  },

  async loginWithGoogleCode(code: string): Promise<GoogleAuthResult> {
    const response = await axiosClient.post<ApiResponse<GoogleAuthResult>>(
      '/auth/google',
      { code }
    );
    return response.data.data;
  },

  async loginWithGoogleCredential(
    credential: string
  ): Promise<GoogleAuthResult> {
    const response = await axiosClient.post<ApiResponse<GoogleAuthResult>>(
      '/auth/google',
      { credential }
    );
    return response.data.data;
  },

  async getMe(): Promise<UserProfile> {
    const response =
      await axiosClient.get<ApiResponse<UserProfile>>('/auth/me');
    return response.data.data;
  },
};
