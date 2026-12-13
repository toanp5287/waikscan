import { API_BASE_URL } from '../constants/config';
import type { ApiResponse, UserProfile } from '../types';
import { axiosClient } from './axiosClient';

export const authApi = {
  getGoogleLoginUrl(platform?: 'mobile'): string {
    const baseUrl = `${API_BASE_URL}/auth/google`;
    return platform === 'mobile' ? `${baseUrl}?platform=mobile` : baseUrl;
  },

  async getMe(): Promise<UserProfile> {
    const response =
      await axiosClient.get<ApiResponse<UserProfile>>('/auth/me');
    return response.data.data;
  },
};
