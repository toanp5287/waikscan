import { useCallback, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { squadApi } from '../api/squad.api';
import { QUERY_KEYS } from '../constants/config';
import type { CreateSquadPayload, SquadDetail } from '../types';
import { extractErrorMessage } from '../utils/formatters';
import { buildSquadInviteUrl } from '../utils/invite';

export function useSquads() {
  const queryClient = useQueryClient();
  const [copiedCode, setCopiedCode] = useState<string | null>(null);
  const [feedbackMessage, setFeedbackMessage] = useState<string | null>(null);

  const query = useQuery({
    queryKey: QUERY_KEYS.SQUADS,
    queryFn: squadApi.getSquads,
  });

  const createMutation = useMutation({
    mutationFn: (payload: CreateSquadPayload) => squadApi.createSquad(payload),
    onSuccess: (created) => {
      setFeedbackMessage(
        `Đã tạo tổ đội "${created.name}"! Bấm "Mời bạn bè" để chia sẻ link tham gia.`
      );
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

  const copyInviteLink = useCallback(async (inviteCode: string) => {
    const inviteUrl = buildSquadInviteUrl(inviteCode);
    try {
      await navigator.clipboard.writeText(inviteUrl);
      setCopiedCode(inviteCode);
      setFeedbackMessage('Đã sao chép link mời tổ đội');
      window.setTimeout(() => {
        setCopiedCode((prev) => (prev === inviteCode ? null : prev));
      }, 2200);
    } catch {
      setFeedbackMessage(`Link mời tổ đội: ${inviteUrl}`);
    }
  }, []);

  const shareInviteLink = useCallback(
    async (squad: Pick<SquadDetail, 'name' | 'inviteCode'>) => {
      const inviteUrl = buildSquadInviteUrl(squad.inviteCode);

      if (navigator.clipboard?.writeText) {
        try {
          await navigator.clipboard.writeText(inviteUrl);
          setCopiedCode(squad.inviteCode);
          setFeedbackMessage('Đã sao chép link mời tổ đội');
          window.setTimeout(() => {
            setCopiedCode((prev) =>
              prev === squad.inviteCode ? null : prev
            );
          }, 2200);
        } catch {
          // Tiếp tục gọi Web Share nếu clipboard bị chặn
        }
      }

      if (typeof navigator.share === 'function') {
        try {
          await navigator.share({
            title: 'Tham gia tổ đội WalkScan',
            text: `Cùng giữ chuỗi chạy bộ mỗi ngày với mình trong tổ đội "${squad.name}" trên WalkScan!`,
            url: inviteUrl,
          });
          return;
        } catch (error: unknown) {
          if (error instanceof Error && error.name === 'AbortError') {
            return;
          }
        }
      }

      setFeedbackMessage('Đã sao chép link mời tổ đội');
    },
    []
  );

  const clearFeedback = useCallback(() => {
    setFeedbackMessage(null);
    createMutation.reset();
    leaveMutation.reset();
  }, [createMutation, leaveMutation]);

  const actionError = createMutation.error || leaveMutation.error;

  return {
    squads: query.data ?? [],
    isLoading: query.isLoading,
    error: query.error ? extractErrorMessage(query.error) : null,
    createSquad: createMutation.mutate,
    isCreating: createMutation.isPending,
    leaveSquad: leaveMutation.mutate,
    isLeaving: leaveMutation.isPending,
    leavingId: leaveMutation.isPending ? leaveMutation.variables : null,
    actionError: actionError ? extractErrorMessage(actionError) : null,
    feedbackMessage,
    copiedCode,
    copyInviteLink,
    shareInviteLink,
    clearFeedback,
  };
}
