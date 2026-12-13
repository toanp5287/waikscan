import { API_BASE_URL } from '../constants/config';
import type { ApiResponse, UserProfile } from '../types';
import { axiosClient } from './axiosClient';

export const authApi = {
  getGoogleLoginUrl(): string {
    return `${API_BASE_URL}/auth/google`;
  },

  async getMe(): Promise<UserProfile> {
    const response =
      await axiosClient.get<ApiResponse<UserProfile>>('/auth/me');
    return response.data.data;
  },
};
