import type {
  ApiResponse,
  CreateScanResult,
  GetScansResponse,
  ReactionType,
  ScanCommentItem,
  ScanRecord,
  ToggleReactionResult,
  UpdateScanPayload,
} from '../types';
import { axiosClient } from './axiosClient';

export const scanApi = {
  async analyzeScan(aiFile: File, note?: string): Promise<CreateScanResult> {
    const formData = new FormData();
    formData.append('image', aiFile);
    if (note && note.trim()) {
      formData.append('note', note.trim());
    }

    const response = await axiosClient.post<ApiResponse<CreateScanResult>>(
      '/scans/analyze',
      formData,
      {
        headers: {
          'Content-Type': 'multipart/form-data',
        },
      }
    );
    return response.data.data;
  },

  async uploadOriginalImage(
    scanId: string,
    originalFile: File
  ): Promise<ScanRecord> {
    const formData = new FormData();
    formData.append('scanId', scanId);
    formData.append('image', originalFile);

    const response = await axiosClient.post<ApiResponse<ScanRecord>>(
      '/scans/upload-original',
      formData,
      {
        timeout: 60000,
        headers: {
          'Content-Type': 'multipart/form-data',
        },
      }
    );
    return response.data.data;
  },

  async uploadAndScan(file: File, note?: string): Promise<CreateScanResult> {
    const formData = new FormData();
    formData.append('image', file);
    if (note && note.trim()) {
      formData.append('note', note.trim());
    }

    const response = await axiosClient.post<ApiResponse<CreateScanResult>>(
      '/scans',
      formData,
      {
        headers: {
          'Content-Type': 'multipart/form-data',
        },
      }
    );
    return response.data.data;
  },

  async getScans(
    page = 1,
    limit = 50,
    date?: string
  ): Promise<GetScansResponse> {
    const response = await axiosClient.get<ApiResponse<GetScansResponse>>(
      '/scans',
      {
        params: date ? { page, limit, date } : { page, limit },
      }
    );
    return response.data.data;
  },

  async updateScan(
    scanId: string,
    payload: UpdateScanPayload
  ): Promise<ScanRecord> {
    const response = await axiosClient.patch<ApiResponse<ScanRecord>>(
      `/scans/${scanId}`,
      payload
    );
    return response.data.data;
  },

  async deleteScan(scanId: string): Promise<{ id: string }> {
    const response = await axiosClient.delete<ApiResponse<{ id: string }>>(
      `/scans/${scanId}`
    );
    return response.data.data;
  },

  async toggleScanReaction(
    scanId: string,
    squadId: string,
    type: ReactionType
  ): Promise<ToggleReactionResult> {
    const response = await axiosClient.post<ApiResponse<ToggleReactionResult>>(
      `/scans/${scanId}/reactions`,
      { squadId, type }
    );
    return response.data.data;
  },

  async addScanComment(
    scanId: string,
    squadId: string,
    content: string,
    parentId?: string | null
  ): Promise<ScanCommentItem> {
    const response = await axiosClient.post<ApiResponse<ScanCommentItem>>(
      `/scans/${scanId}/comments`,
      parentId ? { squadId, content, parentId } : { squadId, content }
    );
    return response.data.data;
  },

  async deleteScanComment(
    scanId: string,
    commentId: string
  ): Promise<{ id: string; scanId: string }> {
    const response = await axiosClient.delete<
      ApiResponse<{ id: string; scanId: string }>
    >(`/scans/${scanId}/comments/${commentId}`);
    return response.data.data;
  },
};
