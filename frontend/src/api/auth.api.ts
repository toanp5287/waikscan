import type { ApiResponse, UserProfile } from '../types';
import { axiosClient } from './axiosClient';

export interface GoogleCodePayload {
  code: string;
  bridgeSessionId?: string;
}

export interface GoogleLoginResponse {
  token: string;
  user: UserProfile;
}

export type BridgeStatusResponse =
  | {
      status: 'completed';
      token: string;
      user: UserProfile;
    }
  | {
      status: 'pending';
    };

export interface MeResponse extends UserProfile {
  token?: string;
}

export const authApi = {
  async loginWithGoogleCode(
    code: string,
    bridgeSessionId?: string
  ): Promise<GoogleLoginResponse> {
    const payload: GoogleCodePayload = bridgeSessionId
      ? { code, bridgeSessionId }
      : { code };
    const response = await axiosClient.post<ApiResponse<GoogleLoginResponse>>(
      '/auth/google/code',
      payload
    );
    return response.data.data;
  },

  async getBridgeStatus(sessionId: string): Promise<BridgeStatusResponse> {
    const response = await axiosClient.get<ApiResponse<BridgeStatusResponse>>(
      '/auth/bridge/status',
      {
        params: { sessionId },
      }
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
