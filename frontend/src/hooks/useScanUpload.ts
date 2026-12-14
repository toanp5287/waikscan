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
  const activeScanIdRef = useRef<string | null>(null);

  const uploadOriginalInBackground = useCallback(
    (scanId: string, originalFile: File) => {
      activeScanIdRef.current = scanId;
      setDriveUploadStatus('uploading');

      void scanApi
        .uploadOriginalImage(scanId, originalFile)
        .then((updatedScan) => {
          if (activeScanIdRef.current === scanId) {
            setLatestResult((prev) =>
              prev && prev.scan.id === scanId
                ? { ...prev, scan: updatedScan }
                : prev
            );
            setDriveUploadStatus('saved');
          }
          void queryClient.invalidateQueries({ queryKey: QUERY_KEYS.SCANS });
          void queryClient.invalidateQueries({
            queryKey: QUERY_KEYS.SQUAD_FEED,
          });
        })
        .catch(() => {
          if (activeScanIdRef.current === scanId) {
            setDriveUploadStatus('error');
          }
        });
    },
    [queryClient]
  );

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

      // Luồng B: Đẩy ảnh gốc chất lượng cao lên Google Drive chạy ngầm, không chặn UI
      uploadOriginalInBackground(result.scan.id, originalFile);
    },
  });

  const uploadImage = useCallback(
    (file: File) => {
      setDriveUploadStatus('idle');
      uploadMutation.mutate(file);
    },
    [uploadMutation]
  );

  const resetResult = useCallback(() => {
    activeScanIdRef.current = null;
    setLatestResult(null);
    setDriveUploadStatus('idle');
    uploadMutation.reset();
  }, [uploadMutation]);

  return {
    uploadImage,
    resetResult,
    result: latestResult,
    isScanning: uploadMutation.isPending,
    driveUploadStatus,
    scanError: uploadMutation.error
      ? extractErrorMessage(uploadMutation.error)
      : null,
  };
}
