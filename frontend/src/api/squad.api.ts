import type {
  ApiResponse,
  CreateSquadPayload,
  CreateTeamChallengePayload,
  JoinSquadPayload,
  LeaveSquadResult,
  SquadDailyFeed,
  SquadDetail,
  SquadInviteInfo,
  TeamChallenge,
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

  async getTeamChallenges(teamId: string): Promise<TeamChallenge[]> {
    const response = await axiosClient.get<ApiResponse<TeamChallenge[]>>(
      `/teams/${teamId}/challenges`
    );
    return response.data.data;
  },

  async createTeamChallenge(
    teamId: string,
    payload: CreateTeamChallengePayload
  ): Promise<TeamChallenge> {
    const response = await axiosClient.post<ApiResponse<TeamChallenge>>(
      `/teams/${teamId}/challenges`,
      payload
    );
    return response.data.data;
  },

  async deleteTeamChallenge(
    teamId: string,
    challengeId: string
  ): Promise<{ id: string }> {
    const response = await axiosClient.delete<ApiResponse<{ id: string }>>(
      `/teams/${teamId}/challenges/${challengeId}`
    );
    return response.data.data;
  },
};
