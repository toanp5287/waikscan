import type { ApiResponse, UserProfile } from '../types';
import { axiosClient } from './axiosClient';

export interface GoogleCodePayload {
  code: string;
}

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
  async loginWithGoogleCode(code: string): Promise<GoogleLoginResponse> {
    const response = await axiosClient.post<ApiResponse<GoogleLoginResponse>>(
      '/auth/google/code',
      { code } satisfies GoogleCodePayload
    );
    return response.data.data;
  },

  async loginWithGoogleToken(
    payload: GoogleCredentialPayload
  ): Promise<GoogleLoginResponse> {
    const response = await axiosClient.post<ApiResponse<GoogleLoginResponse>>(
      '/auth/google/token',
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
