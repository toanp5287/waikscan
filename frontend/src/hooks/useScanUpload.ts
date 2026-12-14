import { useCallback, useRef, useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { scanApi } from '../api/scan.api';
import { QUERY_KEYS } from '../constants/config';
import type { CreateScanResult } from '../types';
import { extractErrorMessage } from '../utils/formatters';
import { triggerHaptic } from '../utils/haptic.util';
import { prepareDualScanImages } from '../utils/imageCompress';

export type OriginalDriveUploadStatus = 'idle' | 'uploading' | 'saved' | 'error';

interface DualAnalyzeOutput {
  result: CreateScanResult;
  originalFile: File;
}

export function useScanUpload() {
  const queryClient = useQueryClient();
  const [latestResult, setLatestResult] = useState<CreateScanResult | null>(
    null
  );
  const [driveUploadStatus, setDriveUploadStatus] =
    useState<OriginalDriveUploadStatus>('idle');
  const [driveUploadError, setDriveUploadError] = useState<string | null>(null);
  const activeScanIdRef = useRef<string | null>(null);
  const pendingOriginalRef = useRef<{
    scanId: string;
    originalFile: File;
  } | null>(null);

  const uploadOriginalInBackground = useCallback(
    async (scanId: string, originalFile: File) => {
      activeScanIdRef.current = scanId;
      pendingOriginalRef.current = { scanId, originalFile };
      setDriveUploadStatus('uploading');
      setDriveUploadError(null);

      try {
        const updatedScan = await scanApi.uploadOriginalImage(
          scanId,
          originalFile
        );
        if (activeScanIdRef.current === scanId) {
          setLatestResult((prev) =>
            prev && prev.scan.id === scanId
              ? { ...prev, scan: updatedScan }
              : prev
          );
          setDriveUploadStatus('saved');
          pendingOriginalRef.current = null;
        }
        void queryClient.invalidateQueries({ queryKey: QUERY_KEYS.SCANS });
        void queryClient.invalidateQueries({
          queryKey: QUERY_KEYS.SQUAD_FEED,
        });
      } catch (error: unknown) {
        if (activeScanIdRef.current === scanId) {
          setDriveUploadStatus('error');
          setDriveUploadError(
            extractErrorMessage(
              error,
              'Không thể lưu ảnh gốc lên Google Drive. Vui lòng thử lại.'
            )
          );
        }
      }
    },
    [queryClient]
  );

  const retryOriginalUpload = useCallback(() => {
    const pending = pendingOriginalRef.current;
    if (!pending) return;
    void uploadOriginalInBackground(pending.scanId, pending.originalFile);
  }, [uploadOriginalInBackground]);

  const uploadMutation = useMutation({
    mutationFn: async (rawFile: File): Promise<DualAnalyzeOutput> => {
      const { originalFile, aiFile } = await prepareDualScanImages(rawFile);
      const result = await scanApi.analyzeScan(aiFile);
      return { result, originalFile };
    },
    onSuccess: ({ result, originalFile }) => {
      triggerHaptic([20, 40, 20]);
      setLatestResult(result);
      void queryClient.invalidateQueries({ queryKey: QUERY_KEYS.SCANS });
      void queryClient.invalidateQueries({ queryKey: QUERY_KEYS.ME });
      void queryClient.invalidateQueries({ queryKey: QUERY_KEYS.SQUADS });

      // Luồng B: Đẩy ảnh gốc chất lượng cao lên Google Drive chạy nền, không chặn UI
      void uploadOriginalInBackground(result.scan.id, originalFile);
    },
  });

  const uploadImage = useCallback(
    (file: File) => {
      setDriveUploadStatus('idle');
      setDriveUploadError(null);
      pendingOriginalRef.current = null;
      uploadMutation.mutate(file);
    },
    [uploadMutation]
  );

  const resetResult = useCallback(() => {
    activeScanIdRef.current = null;
    pendingOriginalRef.current = null;
    setLatestResult(null);
    setDriveUploadStatus('idle');
    setDriveUploadError(null);
    uploadMutation.reset();
  }, [uploadMutation]);

  return {
    uploadImage,
    resetResult,
    retryOriginalUpload,
    result: latestResult,
    isScanning: uploadMutation.isPending,
    driveUploadStatus,
    driveUploadError,
    scanError: uploadMutation.error
      ? extractErrorMessage(uploadMutation.error)
      : null,
  };
}
