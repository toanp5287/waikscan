import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type ChangeEvent,
} from 'react';

export function useCameraInput(onSelectFile: (file: File) => void) {
  const cameraInputRef = useRef<HTMLInputElement | null>(null);
  const galleryInputRef = useRef<HTMLInputElement | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);

  const revokeCurrentPreview = useCallback((url: string | null) => {
    if (url) {
      URL.revokeObjectURL(url);
    }
  }, []);

  useEffect(() => {
    return () => {
      revokeCurrentPreview(previewUrl);
    };
  }, [previewUrl, revokeCurrentPreview]);

  const openCamera = useCallback(() => {
    cameraInputRef.current?.click();
  }, []);

  const openGallery = useCallback(() => {
    galleryInputRef.current?.click();
  }, []);

  const handleFileChange = useCallback(
    (event: ChangeEvent<HTMLInputElement>) => {
      const file = event.target.files?.[0];
      event.target.value = '';
      if (!file) {
        return;
      }

      const nextUrl = URL.createObjectURL(file);
      setPreviewUrl((prev) => {
        revokeCurrentPreview(prev);
        return nextUrl;
      });
      onSelectFile(file);
    },
    [onSelectFile, revokeCurrentPreview]
  );

  const clearPreview = useCallback(() => {
    setPreviewUrl((prev) => {
      revokeCurrentPreview(prev);
      return null;
    });
  }, [revokeCurrentPreview]);

  return {
    cameraInputRef,
    galleryInputRef,
    previewUrl,
    openCamera,
    openGallery,
    handleFileChange,
    clearPreview,
  };
}
