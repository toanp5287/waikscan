import { useCallback, useEffect, useRef, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { useLocation, useNavigate } from 'react-router-dom';
import { squadApi } from '../api/squad.api';
import { QUERY_KEYS, ROUTES } from '../constants/config';
import type { SquadInviteInfo } from '../types';
import { extractErrorMessage } from '../utils/formatters';
import {
  captureInviteFromUrl,
  clearPendingInviteCode,
  getPendingInviteCode,
  shouldAutoJoinAfterLogin,
} from '../utils/invite';
import { useAuth } from './useAuth';

export interface InviteToast {
  type: 'success' | 'error';
  message: string;
}

export interface UsePendingInviteResult {
  modalInviteInfo: SquadInviteInfo | null;
  isJoining: boolean;
  modalError: string | null;
  toast: InviteToast | null;
  confirmJoin: () => Promise<void>;
  dismissInvite: () => void;
  dismissToast: () => void;
}

export function usePendingInvite(): UsePendingInviteResult {
  const { isAuthenticated } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const [pendingCode, setPendingCode] = useState<string | null>(
    () => captureInviteFromUrl() || getPendingInviteCode()
  );
  const [modalInviteInfo, setModalInviteInfo] =
    useState<SquadInviteInfo | null>(null);
  const [isJoining, setIsJoining] = useState(false);
  const [modalError, setModalError] = useState<string | null>(null);
  const [toast, setToast] = useState<InviteToast | null>(null);

  const handledCodeRef = useRef<string | null>(null);

  const showToast = useCallback((nextToast: InviteToast) => {
    setToast(nextToast);
    window.setTimeout(() => {
      setToast((prev) => (prev === nextToast ? null : prev));
    }, 4500);
  }, []);

  useEffect(() => {
    const captured = captureInviteFromUrl();
    if (captured) {
      handledCodeRef.current = null;
      setModalError(null);
      setPendingCode(captured);
    }
  }, [location.search]);

  useEffect(() => {
    if (!isAuthenticated || !pendingCode) {
      return;
    }

    if (handledCodeRef.current === pendingCode) {
      return;
    }
    handledCodeRef.current = pendingCode;

    if (shouldAutoJoinAfterLogin()) {
      setIsJoining(true);
      void squadApi
        .joinSquad({ inviteCode: pendingCode })
        .then((joined) => {
          clearPendingInviteCode();
          setPendingCode(null);
          void queryClient.invalidateQueries({ queryKey: QUERY_KEYS.SQUADS });
          showToast({
            type: 'success',
            message: `🎉 Chúc mừng! Bạn đã gia nhập tổ đội "${joined.name}"!`,
          });
          navigate(ROUTES.SQUADS, { replace: true });
        })
        .catch((error: unknown) => {
          clearPendingInviteCode();
          setPendingCode(null);
          showToast({
            type: 'error',
            message: extractErrorMessage(error),
          });
          navigate(ROUTES.SQUADS, { replace: true });
        })
        .finally(() => {
          setIsJoining(false);
        });
      return;
    }

    void squadApi
      .getInviteInfo(pendingCode)
      .then((info) => {
        setModalInviteInfo(info);
        setModalError(null);
      })
      .catch((error: unknown) => {
        clearPendingInviteCode();
        setPendingCode(null);
        showToast({
          type: 'error',
          message: extractErrorMessage(error),
        });
      });
  }, [isAuthenticated, navigate, pendingCode, queryClient, showToast]);

  const confirmJoin = useCallback(async () => {
    if (!pendingCode || isJoining) {
      return;
    }

    setIsJoining(true);
    setModalError(null);
    try {
      const joined = await squadApi.joinSquad({ inviteCode: pendingCode });
      clearPendingInviteCode();
      setPendingCode(null);
      setModalInviteInfo(null);
      void queryClient.invalidateQueries({ queryKey: QUERY_KEYS.SQUADS });
      showToast({
        type: 'success',
        message: `🎉 Chúc mừng! Bạn đã gia nhập tổ đội "${joined.name}"!`,
      });
      navigate(ROUTES.SQUADS);
    } catch (error: unknown) {
      const msg = extractErrorMessage(error);
      setModalError(msg);
    } finally {
      setIsJoining(false);
    }
  }, [isJoining, navigate, pendingCode, queryClient, showToast]);

  const dismissInvite = useCallback(() => {
    clearPendingInviteCode();
    setPendingCode(null);
    setModalInviteInfo(null);
    setModalError(null);
  }, []);

  const dismissToast = useCallback(() => {
    setToast(null);
  }, []);

  return {
    modalInviteInfo,
    isJoining,
    modalError,
    toast,
    confirmJoin,
    dismissInvite,
    dismissToast,
  };
}
