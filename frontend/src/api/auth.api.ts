import { API_BASE_URL } from '../constants/config';
import type { ApiResponse, UserProfile } from '../types';
import { axiosClient } from './axiosClient';

export interface GoogleCredentialPayload {
  credential?: string;
  accessToken?: string;
}

export interface GoogleLoginResponse {
  token: string;
  user: UserProfile;
}

export interface MeResponse extends UserProfile {
  token?: string;
}

export const authApi = {
  getGoogleLoginUrl(platform?: 'mobile'): string {
    const baseUrl = `${API_BASE_URL}/auth/google`;
    return platform === 'mobile' ? `${baseUrl}?platform=mobile` : baseUrl;
  },

  async loginWithGoogleCredential(
    payload: GoogleCredentialPayload
  ): Promise<GoogleLoginResponse> {
    const response = await axiosClient.post<ApiResponse<GoogleLoginResponse>>(
      '/auth/google/credential',
      payload
    );
    return response.data.data;
  },

  async logoutSession(): Promise<void> {
    await axiosClient.post<ApiResponse<{ loggedOut: boolean }>>('/auth/logout');
  },

  async getMe(): Promise<MeResponse> {
    const response =
      await axiosClient.get<ApiResponse<MeResponse>>('/auth/me');
    return response.data.data;
  },
};
