import type { ApiResponse, UserProfile } from '../types';
import { axiosClient } from './axiosClient';

export interface GoogleCodePayload {
  code: string;
}

export interface SendOtpResponse {
  email: string;
  expiresInSeconds: number;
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

  async sendEmailOtp(email: string): Promise<SendOtpResponse> {
    const response = await axiosClient.post<ApiResponse<SendOtpResponse>>(
      '/auth/otp/send',
      { email }
    );
    return response.data.data;
  },

  async verifyEmailOtp(
    email: string,
    otp: string
  ): Promise<GoogleLoginResponse> {
    const response = await axiosClient.post<ApiResponse<GoogleLoginResponse>>(
      '/auth/otp/verify',
      { email, otp }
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
