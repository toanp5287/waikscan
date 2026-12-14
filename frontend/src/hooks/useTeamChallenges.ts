import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { squadApi } from '../api/squad.api';
import { QUERY_KEYS } from '../constants/config';
import type { CreateTeamChallengePayload } from '../types';
import { extractErrorMessage } from '../utils/formatters';

export function useTeamChallenges(teamId: string | undefined) {
  const queryClient = useQueryClient();

  const query = useQuery({
    queryKey: [...QUERY_KEYS.TEAM_CHALLENGES, teamId ?? ''],
    queryFn: () => squadApi.getTeamChallenges(teamId as string),
    enabled: Boolean(teamId),
    staleTime: 60 * 1000,
  });

  const createMutation = useMutation({
    mutationFn: (payload: CreateTeamChallengePayload) =>
      squadApi.createTeamChallenge(teamId as string, payload),
    onSuccess: () => {
      void queryClient.invalidateQueries({
        queryKey: QUERY_KEYS.TEAM_CHALLENGES,
      });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (challengeId: string) =>
      squadApi.deleteTeamChallenge(teamId as string, challengeId),
    onSuccess: () => {
      void queryClient.invalidateQueries({
        queryKey: QUERY_KEYS.TEAM_CHALLENGES,
      });
    },
  });

  const actionError = createMutation.error || deleteMutation.error;

  return {
    challenges: query.data ?? [],
    isLoading: query.isLoading,
    error: query.error ? extractErrorMessage(query.error) : null,
    createChallenge: createMutation.mutateAsync,
    isCreating: createMutation.isPending,
    deleteChallenge: deleteMutation.mutate,
    deletingId: deleteMutation.isPending ? deleteMutation.variables : null,
    actionError: actionError ? extractErrorMessage(actionError) : null,
    resetErrors: () => {
      createMutation.reset();
      deleteMutation.reset();
    },
  };
}
