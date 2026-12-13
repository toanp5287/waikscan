import {
  useMutation,
  useQueryClient,
  type QueryKey,
} from '@tanstack/react-query';
import { scanApi } from '../api/scan.api';
import { QUERY_KEYS } from '../constants/config';
import type { ReactionType, SquadDailyFeed } from '../types';
import { extractErrorMessage } from '../utils/formatters';
import { triggerHaptic } from '../utils/haptic.util';
import {
  applyOptimisticComment,
  applyOptimisticDeleteComment,
  applyOptimisticReaction,
} from '../utils/socialCache';
import { useAuth } from './useAuth';

interface OptimisticContext {
  previousFeeds: Array<[QueryKey, SquadDailyFeed | undefined]>;
}

export function useScanSocial() {
  const queryClient = useQueryClient();
  const { user } = useAuth();

  const snapshotAndPatchFeeds = async (
    patcher: (feed: SquadDailyFeed) => SquadDailyFeed
  ): Promise<OptimisticContext> => {
    await queryClient.cancelQueries({ queryKey: QUERY_KEYS.SQUAD_FEED });
    const previousFeeds = queryClient.getQueriesData<SquadDailyFeed>({
      queryKey: QUERY_KEYS.SQUAD_FEED,
    });

    queryClient.setQueriesData<SquadDailyFeed>(
      { queryKey: QUERY_KEYS.SQUAD_FEED },
      (old) => (old ? patcher(old) : old)
    );

    return { previousFeeds };
  };

  const rollbackFeeds = (context: OptimisticContext | undefined) => {
    if (!context) return;
    for (const [key, data] of context.previousFeeds) {
      queryClient.setQueryData(key, data);
    }
  };

  const invalidateFeeds = () => {
    void queryClient.invalidateQueries({ queryKey: QUERY_KEYS.SQUAD_FEED });
  };

  const reactionMutation = useMutation({
    mutationFn: ({ scanId, type }: { scanId: string; type: ReactionType }) =>
      scanApi.toggleScanReaction(scanId, type),
    onMutate: ({ scanId, type }) =>
      snapshotAndPatchFeeds((feed) =>
        applyOptimisticReaction(feed, scanId, type)
      ),
    onError: (_err, _vars, context) => rollbackFeeds(context),
    onSettled: invalidateFeeds,
  });

  const commentMutation = useMutation({
    mutationFn: ({
      scanId,
      content,
      parentId,
    }: {
      scanId: string;
      content: string;
      parentId?: string | null;
    }) => scanApi.addScanComment(scanId, content, parentId),
    onMutate: ({ scanId, content, parentId }) =>
      snapshotAndPatchFeeds((feed) =>
        applyOptimisticComment(feed, scanId, content, parentId, user)
      ),
    onError: (_err, _vars, context) => rollbackFeeds(context),
    onSettled: invalidateFeeds,
  });

  const deleteCommentMutation = useMutation({
    mutationFn: ({
      scanId,
      commentId,
    }: {
      scanId: string;
      commentId: string;
    }) => scanApi.deleteScanComment(scanId, commentId),
    onMutate: ({ scanId, commentId }) =>
      snapshotAndPatchFeeds((feed) =>
        applyOptimisticDeleteComment(feed, scanId, commentId)
      ),
    onError: (_err, _vars, context) => rollbackFeeds(context),
    onSettled: invalidateFeeds,
  });

  const activeError =
    reactionMutation.error ||
    commentMutation.error ||
    deleteCommentMutation.error;

  return {
    toggleReaction: (scanId: string, type: ReactionType) => {
      triggerHaptic(15);
      reactionMutation.mutate({ scanId, type });
    },
    submitComment: (
      scanId: string,
      content: string,
      parentId?: string | null
    ) => {
      triggerHaptic(15);
      commentMutation.mutate({ scanId, content, parentId });
    },
    removeComment: (scanId: string, commentId: string) =>
      deleteCommentMutation.mutate({ scanId, commentId }),
    isTogglingReaction: false,
    isSubmittingComment: commentMutation.isPending,
    isDeletingComment: deleteCommentMutation.isPending,
    socialError: activeError ? extractErrorMessage(activeError) : null,
  };
}
