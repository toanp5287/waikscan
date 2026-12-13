import { useCallback, useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { scanApi } from '../api/scan.api';
import { QUERY_KEYS } from '../constants/config';
import type { CreateScanResult } from '../types';
import { extractErrorMessage } from '../utils/formatters';
import { triggerHaptic } from '../utils/haptic.util';
import { compressWorkoutImage } from '../utils/imageCompress';

export function useScanUpload() {
  const queryClient = useQueryClient();
  const [latestResult, setLatestResult] = useState<CreateScanResult | null>(
    null
  );

  const uploadMutation = useMutation({
    mutationFn: async (rawFile: File) => {
      const compressed = await compressWorkoutImage(rawFile);
      return scanApi.uploadAndScan(compressed);
    },
    onSuccess: (data) => {
      triggerHaptic([20, 40, 20]);
      setLatestResult(data);
      void queryClient.invalidateQueries({ queryKey: QUERY_KEYS.SCANS });
      void queryClient.invalidateQueries({ queryKey: QUERY_KEYS.ME });
      void queryClient.invalidateQueries({ queryKey: QUERY_KEYS.SQUADS });
    },
  });

  const uploadImage = useCallback(
    (file: File) => {
      uploadMutation.mutate(file);
    },
    [uploadMutation]
  );

  const resetResult = useCallback(() => {
    setLatestResult(null);
    uploadMutation.reset();
  }, [uploadMutation]);

  return {
    uploadImage,
    resetResult,
    result: latestResult,
    isScanning: uploadMutation.isPending,
    scanError: uploadMutation.error
      ? extractErrorMessage(uploadMutation.error)
      : null,
  };
}
