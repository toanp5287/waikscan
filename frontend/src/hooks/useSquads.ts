import { useCallback, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { squadApi } from '../api/squad.api';
import { QUERY_KEYS } from '../constants/config';
import type { CreateSquadPayload, JoinSquadPayload } from '../types';
import { extractErrorMessage } from '../utils/formatters';

export function useSquads() {
  const queryClient = useQueryClient();
  const [copiedCode, setCopiedCode] = useState<string | null>(null);
  const [feedbackMessage, setFeedbackMessage] = useState<string | null>(null);

  const query = useQuery({
    queryKey: QUERY_KEYS.SQUADS,
    queryFn: squadApi.getSquads,
    staleTime: 30 * 1000,
  });

  const createMutation = useMutation({
    mutationFn: (payload: CreateSquadPayload) => squadApi.createSquad(payload),
    onSuccess: (created) => {
      setFeedbackMessage(
        `Đã tạo tổ đội "${created.name}" • Mã mời: ${created.inviteCode}`
      );
      void queryClient.invalidateQueries({ queryKey: QUERY_KEYS.SQUADS });
    },
  });

  const joinMutation = useMutation({
    mutationFn: (payload: JoinSquadPayload) => squadApi.joinSquad(payload),
    onSuccess: (joined) => {
      setFeedbackMessage(`Đã tham gia tổ đội "${joined.name}"!`);
      void queryClient.invalidateQueries({ queryKey: QUERY_KEYS.SQUADS });
    },
  });

  const leaveMutation = useMutation({
    mutationFn: (squadId: string) => squadApi.leaveSquad(squadId),
    onSuccess: (result) => {
      setFeedbackMessage(
        result.dissolved
          ? 'Bạn đã rời nhóm và nhóm đã được giải tán.'
          : 'Bạn đã rời tổ đội.'
      );
      void queryClient.invalidateQueries({ queryKey: QUERY_KEYS.SQUADS });
    },
  });

  const copyInviteCode = useCallback(async (inviteCode: string) => {
    try {
      await navigator.clipboard.writeText(inviteCode);
      setCopiedCode(inviteCode);
      window.setTimeout(() => {
        setCopiedCode((prev) => (prev === inviteCode ? null : prev));
      }, 2000);
    } catch {
      setFeedbackMessage(`Mã mời của bạn: ${inviteCode}`);
    }
  }, []);

  const clearFeedback = useCallback(() => {
    setFeedbackMessage(null);
    createMutation.reset();
    joinMutation.reset();
    leaveMutation.reset();
  }, [createMutation, joinMutation, leaveMutation]);

  const actionError =
    createMutation.error || joinMutation.error || leaveMutation.error;

  return {
    squads: query.data ?? [],
    isLoading: query.isLoading,
    error: query.error ? extractErrorMessage(query.error) : null,
    createSquad: createMutation.mutate,
    isCreating: createMutation.isPending,
    joinSquad: joinMutation.mutate,
    isJoining: joinMutation.isPending,
    leaveSquad: leaveMutation.mutate,
    isLeaving: leaveMutation.isPending,
    leavingId: leaveMutation.isPending ? leaveMutation.variables : null,
    actionError: actionError ? extractErrorMessage(actionError) : null,
    feedbackMessage,
    copiedCode,
    copyInviteCode,
    clearFeedback,
  };
}
