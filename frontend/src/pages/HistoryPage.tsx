import { useState } from 'react';
import { ClockCounterClockwise, WarningCircle } from '@phosphor-icons/react';
import { ConfirmModal } from '../components/common/ConfirmModal';
import { EmptyState } from '../components/common/EmptyState';
import { ImageLightboxModal } from '../components/common/ImageLightboxModal';
import { ScanListSkeleton } from '../components/common/ScanListSkeleton';
import { DailyScanGroupCard } from '../components/history/DailyScanGroupCard';
import { HistoryDateNavigator } from '../components/history/HistoryDateNavigator';
import { HistorySummaryCard } from '../components/scan/HistorySummaryCard';
import { useAuth } from '../hooks/useAuth';
import { useScanHistory } from '../hooks/useScanHistory';
import type { ScanRecord } from '../types';
import {
  formatCalories,
  formatVietnamDateTime,
  getOptimizedDriveImageUrl,
} from '../utils/formatters';

export function HistoryPage() {
  const { user } = useAuth();
  const {
    dailyGroups,
    summary,
    viewMode,
    setViewMode,
    selectedDate,
    todayKey,
    displayDateLabel,
    canGoNext,
    setSelectedDate,
    goToPrevDay,
    goToNextDay,
    isLoading,
    isFetching,
    error,
    deleteScan,
    isDeleting,
    deletingId,
    deleteError,
  } = useScanHistory();

  const [scanToDelete, setScanToDelete] = useState<ScanRecord | null>(null);
  const [previewScan, setPreviewScan] = useState<ScanRecord | null>(null);

  const handleConfirmDelete = () => {
    if (!scanToDelete) return;
    deleteScan(scanToDelete.id, {
      onSettled: () => setScanToDelete(null),
    });
  };

  return (
    <>
      <header className="shrink-0 sticky top-0 z-20 w-full pt-[env(safe-area-inset-top)] bg-[#080c10]/85 backdrop-blur-xl border-b border-white/[0.06]">
        <div className="px-4 py-3.5 flex items-center justify-between gap-3">
          <h1 className="text-[22px] font-bold tracking-tight text-on-background truncate">
            Lịch sử quét
          </h1>
        </div>
      </header>

      <main className="relative z-10 flex-1 flex flex-col px-4 pt-4 pb-[calc(env(safe-area-inset-bottom,0px)+6.5rem)] space-y-5">
        <HistorySummaryCard
          summary={summary}
          longestStreak={user?.longestStreak ?? user?.streak?.longestStreak ?? 0}
          isLoading={isLoading}
        />

        <HistoryDateNavigator
          viewMode={viewMode}
          selectedDate={selectedDate}
          maxDate={todayKey}
          displayLabel={displayDateLabel}
          canGoNext={canGoNext}
          isFetching={isFetching}
          onChangeViewMode={setViewMode}
          onPrevDay={goToPrevDay}
          onNextDay={goToNextDay}
          onSelectDate={setSelectedDate}
        />

        {(error || deleteError) && (
          <div className="rounded-2xl px-4 py-3 bg-error/15 border border-error/35 flex items-center gap-2.5 text-[13px] text-error">
            <WarningCircle className="w-4 h-4 shrink-0" weight="fill" />
            <span>{deleteError || error}</span>
          </div>
        )}

        <section
          className="flex flex-col gap-4"
          aria-label="Danh sách lịch sử"
        >
          {isLoading ? (
            <ScanListSkeleton />
          ) : dailyGroups.length === 0 ? (
            <EmptyState
              icon={<ClockCounterClockwise className="w-6 h-6" weight="regular" />}
              title={
                viewMode === 'by-day'
                  ? `Không có buổi tập (${displayDateLabel})`
                  : 'Chưa có buổi tập nào'
              }
              description={
                viewMode === 'by-day'
                  ? 'Bấm mũi tên để tời xem các ngày khác hoặc chuyển sang tab Tất cả.'
                  : 'Chụp ảnh màn hình máy chạy bộ ở tab Quét ảnh để AI tự động lưu lại lịch sử của bạn.'
              }
            />
          ) : (
            dailyGroups.map((group) => (
              <DailyScanGroupCard
                key={group.date}
                group={group}
                isDeleting={isDeleting}
                deletingId={deletingId}
                onPreviewImage={setPreviewScan}
                onRequestDelete={setScanToDelete}
              />
            ))
          )}
        </section>
      </main>

      <ImageLightboxModal
        imageUrl={
          previewScan
            ? getOptimizedDriveImageUrl(previewScan.driveFileId, 'w1600', previewScan.thumbnailUrl || previewScan.driveFileUrl)
            : null
        }
        driveFileId={previewScan?.driveFileId}
        driveFileUrl={previewScan?.driveFileUrl}
        caption={
          previewScan
            ? `${formatCalories(previewScan.calories)} • ${formatVietnamDateTime(previewScan.scannedAt)}`
            : undefined
        }
        onClose={() => setPreviewScan(null)}
      />

      <ConfirmModal
        isOpen={Boolean(scanToDelete)}
        title="Xóa bản ghi tập luyện?"
        description={
          scanToDelete
            ? `Xóa kết quả ${formatCalories(scanToDelete.calories)}? Ảnh lưu trên Google Drive cũng sẽ được gỡ bỏ.`
            : ''
        }
        confirmLabel="Xóa"
        isLoading={isDeleting}
        onConfirm={handleConfirmDelete}
        onCancel={() => setScanToDelete(null)}
      />
    </>
  );
}
