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

export type AppNotificationType =
  | 'TEAM_JOIN'
  | 'CHALLENGE_CREATED'
  | 'CHALLENGE_COMPLETED'
  | 'TEAM_SCAN';

export interface AppNotificationItem {
  id: string;
  userId: string;
  type: AppNotificationType;
  title: string;
  message: string;
  teamId: string | null;
  isRead: boolean;
  createdAt: string;
}

export const notificationApi = {
  async getUnread(): Promise<AppNotificationItem[]> {
    const response = await axiosClient.get<ApiResponse<AppNotificationItem[]>>(
      '/notifications/unread'
    );
    return response.data.data;
  },

  async markRead(ids?: string[]): Promise<{ updatedCount: number }> {
    const response = await axiosClient.post<
      ApiResponse<{ updatedCount: number }>
    >('/notifications/mark-read', ids && ids.length > 0 ? { ids } : {});
    return response.data.data;
  },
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
