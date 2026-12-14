import type {
  ApiResponse,
  CreateSquadPayload,
  JoinSquadPayload,
  LeaveSquadResult,
  SquadDailyFeed,
  SquadDetail,
  SquadInviteInfo,
} from '../types';
import { axiosClient } from './axiosClient';

export const squadApi = {
  async getInviteInfo(inviteCode: string): Promise<SquadInviteInfo> {
    const normalized = inviteCode.trim().toUpperCase();
    const response = await axiosClient.get<ApiResponse<SquadInviteInfo>>(
      `/teams/invite-info/${encodeURIComponent(normalized)}`
    );
    return response.data.data;
  },

  async getSquads(): Promise<SquadDetail[]> {
    const response =
      await axiosClient.get<ApiResponse<SquadDetail[]>>('/squads');
    return response.data.data;
  },

  async createSquad(payload: CreateSquadPayload): Promise<SquadDetail> {
    const response = await axiosClient.post<ApiResponse<SquadDetail>>(
      '/squads',
      payload
    );
    return response.data.data;
  },

  async joinSquad(payload: JoinSquadPayload): Promise<SquadDetail> {
    const response = await axiosClient.post<ApiResponse<SquadDetail>>(
      '/teams/join',
      payload
    );
    return response.data.data;
  },

  async getSquadDailyFeed(
    squadId: string,
    date?: string
  ): Promise<SquadDailyFeed> {
    const response = await axiosClient.get<ApiResponse<SquadDailyFeed>>(
      `/squads/${squadId}/feed`,
      {
        params: date ? { date } : undefined,
      }
    );
    return response.data.data;
  },

  async leaveSquad(squadId: string): Promise<LeaveSquadResult> {
    const response = await axiosClient.delete<ApiResponse<LeaveSquadResult>>(
      `/squads/${squadId}/leave`
    );
    return response.data.data;
  },
};
