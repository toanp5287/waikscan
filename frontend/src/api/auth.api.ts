import type { ApiResponse, UserProfile } from '../types';
import { axiosClient } from './axiosClient';

export interface GoogleAuthResult {
  token: string;
  user: UserProfile;
}

let cachedClientId: string | null = null;

export const authApi = {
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

  async verifyGoogleCredential(credential: string): Promise<GoogleAuthResult> {
    const response = await axiosClient.post<ApiResponse<GoogleAuthResult>>(
      '/auth/google/verify',
      { credential }
    );
    return response.data.data;
  },

  async verifyGoogleCode(code: string): Promise<GoogleAuthResult> {
    const response = await axiosClient.post<ApiResponse<GoogleAuthResult>>(
      '/auth/google/verify',
      { code }
    );
    return response.data.data;
  },

  async getMe(): Promise<UserProfile> {
    const response =
      await axiosClient.get<ApiResponse<UserProfile>>('/auth/me');
    return response.data.data;
  },
};
