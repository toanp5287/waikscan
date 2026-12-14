import { useEffect, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { squadApi } from '../api/squad.api';
import type { SquadInviteInfo } from '../types';
import {
  captureInviteFromUrl,
  clearPendingInviteCode,
  getPendingInviteCode,
  markAutoJoinAfterLogin,
} from '../utils/invite';

export interface UseLoginInviteInfoResult {
  inviteInfo: SquadInviteInfo | null;
  isLoading: boolean;
}

export function useLoginInviteInfo(): UseLoginInviteInfoResult {
  const [inviteCode] = useState<string | null>(
    () => captureInviteFromUrl() || getPendingInviteCode()
  );

  useEffect(() => {
    if (inviteCode) {
      markAutoJoinAfterLogin();
    }
  }, [inviteCode]);

  const query = useQuery({
    queryKey: ['squad-invite-info', inviteCode],
    queryFn: () => squadApi.getInviteInfo(inviteCode as string),
    enabled: Boolean(inviteCode),
    retry: false,
    staleTime: 60 * 1000,
  });

  useEffect(() => {
    if (query.isError) {
      clearPendingInviteCode();
    }
  }, [query.isError]);

  return {
    inviteInfo: query.data ?? null,
    isLoading: Boolean(inviteCode) && query.isLoading,
  };
}
