import { WarningCircle } from '@phosphor-icons/react';
import { Header } from '../components/layout/Header';
import { CameraBox } from '../components/scan/CameraBox';
import { ScanResultCard } from '../components/scan/ScanResultCard';
import { StreakBanner } from '../components/scan/StreakBanner';
import { TodaySummaryCard } from '../components/scan/TodaySummaryCard';
import { useAuth } from '../hooks/useAuth';
import { useCameraInput } from '../hooks/useCameraInput';
import { useScanHistory } from '../hooks/useScanHistory';
import { useScanUpload } from '../hooks/useScanUpload';

export function ScanPage() {
  const { user, logout } = useAuth();
  const { todaySummary } = useScanHistory(1, 30);
  const {
    uploadImage,
    resetResult,
    retryOriginalUpload,
    saveScanEdits,
    result,
    isScanning,
    isSavingEdits,
    editsSaved,
    editError,
    driveUploadStatus,
    driveUploadError,
    scanError,
  } = useScanUpload();

  const {
    cameraInputRef,
    galleryInputRef,
    previewUrl,
    openCamera,
    openGallery,
    handleFileChange,
    clearPreview,
  } = useCameraInput(uploadImage);

  const handleScanAnother = () => {
    resetResult();
    clearPreview();
  };

  if (!user) return null;

  const activeStreak = result?.streak ?? user.streak;

  return (
    <>
      <Header
        user={user}
        streakDays={activeStreak.currentStreak}
        onLogout={logout}
      />

      <main className="relative z-10 flex-1 flex flex-col px-4 pt-4 pb-[calc(env(safe-area-inset-bottom,0px)+6.5rem)] space-y-5">
        <StreakBanner
          streak={activeStreak}
          isPersonalStreakLitToday={
            result?.streakUpdate?.isStreakLitToday ?? false
          }
          litSquads={result?.streakUpdate?.litSquads ?? []}
        />

        {scanError && (
          <div className="rounded-2xl px-4 py-3 bg-error/15 border border-error/35 flex items-center gap-2.5 text-[13px] text-error">
            <WarningCircle className="w-4 h-4 shrink-0" weight="fill" />
            <span>{scanError}</span>
          </div>
        )}

        {driveUploadError && (
          <div className="rounded-2xl px-4 py-3 bg-error/15 border border-error/35 flex items-center justify-between gap-2.5 text-[13px] text-error">
            <div className="flex items-center gap-2 min-w-0">
              <WarningCircle className="w-4 h-4 shrink-0" weight="fill" />
              <span className="leading-snug">{driveUploadError}</span>
            </div>
            <button
              type="button"
              onClick={retryOriginalUpload}
              className="active:scale-90 transition-transform duration-150 ease-out shrink-0 rounded-full px-3 py-1 bg-error/25 border border-error/45 text-[12px] font-semibold text-white cursor-pointer"
            >
              Thử lại
            </button>
          </div>
        )}

        {result ? (
          <ScanResultCard
            scan={result.scan}
            previewUrl={previewUrl}
            driveUploadStatus={driveUploadStatus}
            needsReview={result.needsReview}
            reviewWarning={result.reviewWarning}
            isSavingEdits={isSavingEdits}
            editsSaved={editsSaved}
            editError={editError}
            onSaveEdits={saveScanEdits}
            onScanAnother={handleScanAnother}
          />
        ) : (
          <>
            <TodaySummaryCard
              calories={todaySummary.calories}
              durationMinutes={todaySummary.durationMinutes}
              sessions={todaySummary.sessions}
            />
            <CameraBox
              cameraInputRef={cameraInputRef}
              galleryInputRef={galleryInputRef}
              previewUrl={previewUrl}
              isScanning={isScanning}
              onOpenCamera={openCamera}
              onOpenGallery={openGallery}
              onFileChange={handleFileChange}
            />
          </>
        )}
      </main>
    </>
  );
}
