import { useEffect, useMemo, useState } from 'react';
import { ImageSquare } from '@phosphor-icons/react';
import {
  buildDriveThumbnailFallbackUrl,
  extractDriveFileId,
  getDisplayImageUrl,
} from '../../utils/driveImage';

export interface DriveImageProps {
  src?: string | null;
  fileId?: string | null;
  alt: string;
  className?: string;
  placeholderClassName?: string;
  fallbackSize?: 'w600' | 'w1000' | 'w1600';
  loading?: 'lazy' | 'eager';
  decoding?: 'async' | 'sync' | 'auto';
}

type FallbackStage = 'primary' | 'thumbnail' | 'failed';

export function DriveImage({
  src,
  fileId,
  alt,
  className = '',
  placeholderClassName = '',
  fallbackSize = 'w1000',
  loading = 'lazy',
  decoding = 'async',
}: DriveImageProps) {
  const resolvedFileId = useMemo(
    () => fileId?.trim() || extractDriveFileId(src),
    [fileId, src]
  );

  const primaryUrl = useMemo(
    () => getDisplayImageUrl(src, resolvedFileId),
    [src, resolvedFileId]
  );

  const thumbnailFallbackUrl = useMemo(
    () =>
      resolvedFileId
        ? buildDriveThumbnailFallbackUrl(resolvedFileId, fallbackSize)
        : null,
    [resolvedFileId, fallbackSize]
  );

  const [stage, setStage] = useState<FallbackStage>('primary');

  useEffect(() => {
    setStage('primary');
  }, [primaryUrl, thumbnailFallbackUrl]);

  const activeSrc =
    stage === 'primary'
      ? primaryUrl
      : stage === 'thumbnail'
        ? thumbnailFallbackUrl
        : null;

  if (!activeSrc) {
    return (
      <div
        role="img"
        aria-label={alt}
        className={`w-full h-full flex flex-col items-center justify-center gap-1.5 bg-[#101822] text-white/35 ${placeholderClassName || className}`}
      >
        <ImageSquare className="w-6 h-6 shrink-0" weight="duotone" />
      </div>
    );
  }

  return (
    <img
      src={activeSrc}
      alt={alt}
      loading={loading}
      decoding={decoding}
      referrerPolicy="no-referrer"
      onError={() => {
        if (
          stage === 'primary' &&
          thumbnailFallbackUrl &&
          thumbnailFallbackUrl !== primaryUrl
        ) {
          setStage('thumbnail');
        } else {
          setStage('failed');
        }
      }}
      className={className}
    />
  );
}
