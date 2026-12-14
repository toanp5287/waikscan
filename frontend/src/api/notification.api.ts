import type { ApiResponse } from '../types';
import { axiosClient } from './axiosClient';

export interface PushSubscriptionPayload {
  endpoint: string;
  keys: {
    p256dh: string;
    auth: string;
  };
}

export interface SendPushSummary {
  sent: number;
  failed: number;
  removed: number;
}

export const notificationApi = {
  async subscribe(
    payload: PushSubscriptionPayload
  ): Promise<{ id: string; endpoint: string }> {
    const response = await axiosClient.post<
      ApiResponse<{ id: string; endpoint: string }>
    >('/notifications/subscribe', payload);
    return response.data.data;
  },

  async unsubscribe(endpoint?: string): Promise<{ deletedCount: number }> {
    const response = await axiosClient.post<
      ApiResponse<{ deletedCount: number }>
    >('/notifications/unsubscribe', endpoint ? { endpoint } : {});
    return response.data.data;
  },

  async sendTest(): Promise<SendPushSummary> {
    const response = await axiosClient.post<ApiResponse<SendPushSummary>>(
      '/notifications/test'
    );
    return response.data.data;
  },
};
