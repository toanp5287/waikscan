import { useEffect, useState } from 'react';
import {
  Camera,
  Check,
  CheckCircle,
  CircleNotch,
  Fire,
  Path,
  PencilSimple,
  Timer,
  Warning,
} from '@phosphor-icons/react';
import type { OriginalDriveUploadStatus } from '../../hooks/useScanUpload';
import type { ScanRecord, UpdateScanPayload } from '../../types';
import {
  formatCalories,
  formatConfidenceLabel,
  formatDistance,
  formatDuration,
  formatVietnamDateTime,
} from '../../utils/formatters';
import { ScanPreviewFrame } from './ScanPreviewFrame';

type EditableField = 'calories' | 'durationMinutes' | 'distanceKm';

interface ScanResultCardProps {
  scan: ScanRecord;
  previewUrl: string | null;
  driveUploadStatus?: OriginalDriveUploadStatus;
  needsReview?: boolean;
  reviewWarning?: string | null;
  isSavingEdits?: boolean;
  editsSaved?: boolean;
  editError?: string | null;
  onSaveEdits: (payload: UpdateScanPayload) => void;
  onScanAnother: () => void;
}

function parseOptionalNumber(raw: string): number | null {
  const normalized = raw.replace(',', '.').trim();
  if (!normalized) return null;
  const parsed = Number(normalized);
  if (Number.isNaN(parsed) || parsed < 0) return null;
  return parsed;
}

export function ScanResultCard({
  scan,
  previewUrl,
  driveUploadStatus = 'saved',
  needsReview = false,
  reviewWarning = null,
  isSavingEdits = false,
  editsSaved = false,
  editError = null,
  onSaveEdits,
  onScanAnother,
}: ScanResultCardProps) {
  const confidenceInfo = formatConfidenceLabel(scan.confidence);

  const [editingField, setEditingField] = useState<EditableField | null>(null);
  const [caloriesInput, setCaloriesInput] = useState<string>(
    String(scan.calories)
  );
  const [durationInput, setDurationInput] = useState<string>(
    scan.durationMinutes !== null ? String(scan.durationMinutes) : ''
  );
  const [distanceInput, setDistanceInput] = useState<string>(
    scan.distanceKm !== null ? String(scan.distanceKm) : ''
  );

  useEffect(() => {
    setCaloriesInput(String(scan.calories));
    setDurationInput(
      scan.durationMinutes !== null ? String(scan.durationMinutes) : ''
    );
    setDistanceInput(scan.distanceKm !== null ? String(scan.distanceKm) : '');
    setEditingField(null);
  }, [scan.id, scan.calories, scan.durationMinutes, scan.distanceKm]);

  const parsedCalories = parseOptionalNumber(caloriesInput) ?? scan.calories;
  const parsedDuration = parseOptionalNumber(durationInput);
  const parsedDistance = parseOptionalNumber(distanceInput);

  const hasChanges =
    Math.abs(parsedCalories - scan.calories) > 0.01 ||
    parsedDuration !== scan.durationMinutes ||
    parsedDistance !== scan.distanceKm;

  const handleConfirmSave = () => {
    setEditingField(null);
    onSaveEdits({
      calories: Math.round(parsedCalories * 10) / 10,
      durationMinutes:
        parsedDuration !== null ? Math.round(parsedDuration * 10) / 10 : null,
      distanceKm:
        parsedDistance !== null ? Math.round(parsedDistance * 100) / 100 : null,
    });
  };

  return (
    <div className="flex flex-col gap-4">
      <ScanPreviewFrame
        imageSrc={previewUrl || scan.thumbnailUrl || scan.driveFileUrl}
        driveFileId={previewUrl ? null : scan.driveFileId}
        driveUploadStatus={driveUploadStatus}
      />

      {needsReview && (
        <div className="rounded-2xl px-4 py-3 bg-amber-500/15 border border-amber-400/45 flex items-start gap-2.5 text-[13px] text-amber-200">
          <Warning
            className="w-4 h-4 text-amber-400 shrink-0 mt-0.5"
            weight="fill"
          />
          <div className="flex flex-col gap-0.5">
            <span className="font-semibold">
              {reviewWarning || 'Ảnh hơi mờ, vui lòng kiểm tra lại số liệu.'}
            </span>
            <span className="text-[12px] text-amber-200/80">
              Chạm trực tiếp vào ô Calo, Thời gian hoặc Quãng đường bên dưới để
              sửa nhanh.
            </span>
          </div>
        </div>
      )}

      {editError && (
        <div className="rounded-2xl px-4 py-2.5 bg-error/15 border border-error/35 text-[13px] text-error">
          {editError}
        </div>
      )}

      {editsSaved && !hasChanges && (
        <div className="rounded-2xl px-4 py-2.5 bg-emerald-accent/15 border border-emerald-accent/35 flex items-center gap-2 text-[13px] text-emerald-soft">
          <CheckCircle className="w-4 h-4 shrink-0" weight="fill" />
          <span>Đã xác nhận và cập nhật số liệu thành công!</span>
        </div>
      )}

      <article className="glass-card w-full rounded-2xl p-4 space-y-3.5">
        {/* Bento Grid: Thẻ lớn Quãng đường (km) + 2 thẻ con Calo & Thời gian */}
        <div
          onClick={() => {
            if (editingField !== 'distanceKm') {
              setEditingField('distanceKm');
            }
          }}
          role="button"
          tabIndex={0}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              setEditingField('distanceKm');
            }
          }}
          className="rounded-2xl p-4 bg-emerald-accent/[0.08] border border-emerald-accent/30 flex items-center justify-between gap-3 transition-colors hover:bg-emerald-accent/[0.12] cursor-pointer"
        >
          <div className="flex items-center gap-3 min-w-0 flex-1">
            <div className="w-11 h-11 rounded-xl bg-emerald-accent/15 border border-emerald-accent/35 flex items-center justify-center shrink-0">
              <Path className="w-6 h-6 text-emerald-accent" weight="duotone" />
            </div>
            <div className="flex flex-col min-w-0 flex-1">
              <span className="text-[12px] font-medium text-emerald-soft/90">
                Quãng đường (chạm để sửa)
              </span>
              {editingField === 'distanceKm' ? (
                <input
                  type="text"
                  inputMode="decimal"
                  autoFocus
                  placeholder="VD: 5.2"
                  value={distanceInput}
                  onChange={(e) => setDistanceInput(e.target.value)}
                  onBlur={() => setEditingField(null)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') setEditingField(null);
                  }}
                  onClick={(e) => e.stopPropagation()}
                  aria-label="Chỉnh sửa quãng đường (km)"
                  className="mt-1 w-32 h-9 rounded-xl bg-white/10 border border-emerald-accent px-3 text-base font-bold text-white tabular-nums focus:outline-none"
                />
              ) : (
                <span className="text-[30px] leading-9 font-bold text-white tabular-nums tracking-tight truncate">
                  {formatDistance(parsedDistance)}
                </span>
              )}
            </div>
          </div>
          <PencilSimple
            className="w-4 h-4 text-emerald-soft/75 shrink-0"
            weight="bold"
          />
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div
            onClick={() => {
              if (editingField !== 'calories') {
                setEditingField('calories');
              }
            }}
            role="button"
            tabIndex={0}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                setEditingField('calories');
              }
            }}
            className="glass-tile hover:bg-white/[0.07] rounded-2xl p-3 flex flex-col gap-1.5 transition-colors cursor-pointer min-w-0"
          >
            <div className="flex items-center justify-between gap-2">
              <Fire
                className="w-5 h-5 text-amber-400 flame-glow shrink-0"
                weight="fill"
              />
              <PencilSimple
                className="w-3.5 h-3.5 text-on-surface-variant/70 shrink-0"
                weight="bold"
              />
            </div>
            {editingField === 'calories' ? (
              <input
                type="text"
                inputMode="decimal"
                autoFocus
                value={caloriesInput}
                onChange={(e) => setCaloriesInput(e.target.value)}
                onBlur={() => setEditingField(null)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') setEditingField(null);
                }}
                onClick={(e) => e.stopPropagation()}
                aria-label="Chỉnh sửa lượng calo"
                className="w-full h-8 rounded-lg bg-white/10 border border-emerald-accent px-2 text-base font-bold text-white tabular-nums focus:outline-none"
              />
            ) : (
              <span className="text-[19px] font-bold text-amber-200 tabular-nums truncate">
                {formatCalories(parsedCalories)}
              </span>
            )}
            <span className="text-[11.5px] text-on-surface-variant">
              Calo tiêu hao
            </span>
          </div>

          <div
            onClick={() => {
              if (editingField !== 'durationMinutes') {
                setEditingField('durationMinutes');
              }
            }}
            role="button"
            tabIndex={0}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                setEditingField('durationMinutes');
              }
            }}
            className={[
              'rounded-2xl p-3 flex flex-col gap-1.5 border transition-colors cursor-pointer min-w-0',
              needsReview
                ? 'bg-amber-500/12 border-amber-400/65 shadow-[0_0_16px_rgba(251,191,36,0.18)]'
                : 'glass-tile hover:bg-white/[0.07]',
            ].join(' ')}
          >
            <div className="flex items-center justify-between gap-2">
              <Timer
                className={[
                  'w-5 h-5 shrink-0',
                  needsReview ? 'text-amber-400' : 'text-emerald-accent',
                ].join(' ')}
                weight="duotone"
              />
              <PencilSimple
                className="w-3.5 h-3.5 text-on-surface-variant/70 shrink-0"
                weight="bold"
              />
            </div>
            {editingField === 'durationMinutes' ? (
              <input
                type="text"
                inputMode="decimal"
                autoFocus
                placeholder="VD: 20.9"
                value={durationInput}
                onChange={(e) => setDurationInput(e.target.value)}
                onBlur={() => setEditingField(null)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') setEditingField(null);
                }}
                onClick={(e) => e.stopPropagation()}
                aria-label="Chỉnh sửa thời gian tập (phút)"
                className="w-full h-8 rounded-lg bg-white/10 border border-emerald-accent px-2 text-base font-bold text-white tabular-nums focus:outline-none"
              />
            ) : (
              <span className="text-[19px] font-bold text-on-surface tabular-nums truncate">
                {formatDuration(parsedDuration)}
              </span>
            )}
            <span className="text-[11.5px] text-on-surface-variant">
              Thời gian tập
            </span>
          </div>
        </div>

        <div className="border-t border-white/[0.06] pt-3 flex flex-col gap-2 text-[13px]">
          <div className="flex items-center justify-between gap-3">
            <span className="text-on-surface-variant">Google Drive</span>
            <span className="inline-flex items-center gap-1.5 text-emerald-soft font-medium">
              <CheckCircle className="w-4 h-4 shrink-0" weight="fill" />
              {driveUploadStatus === 'uploading'
                ? 'Đang lưu ảnh lên Google Drive...'
                : driveUploadStatus === 'error'
                  ? 'Chưa lưu được ảnh gốc'
                  : 'Đã lưu ảnh vào Google Drive'}
            </span>
          </div>
          <div className="flex items-center justify-between gap-3">
            <span className="text-on-surface-variant">Độ tin cậy AI</span>
            <span
              className={
                confidenceInfo.tone === 'high'
                  ? 'text-emerald-soft font-medium'
                  : confidenceInfo.tone === 'medium'
                    ? 'text-amber-300 font-medium'
                    : 'text-error font-medium'
              }
            >
              {confidenceInfo.label}
            </span>
          </div>
          <div className="flex items-center justify-between gap-3">
            <span className="text-on-surface-variant">Thời gian quét</span>
            <span className="text-on-surface tabular-nums">
              {formatVietnamDateTime(scan.scannedAt)}
            </span>
          </div>
          {scan.note && (
            <div className="flex items-center justify-between gap-4">
              <span className="text-on-surface-variant shrink-0">Ghi chú</span>
              <span className="text-on-surface truncate">{scan.note}</span>
            </div>
          )}
        </div>
      </article>

      {(hasChanges || needsReview) && (
        <button
          type="button"
          disabled={isSavingEdits}
          onClick={handleConfirmSave}
          className="emerald-cta-glow active:scale-90 transition-transform duration-150 ease-out min-h-[48px] w-full inline-flex items-center justify-center gap-2 rounded-full bg-emerald-accent text-on-emerald-accent px-6 py-3.5 text-[16px] font-semibold hover:opacity-95 disabled:opacity-60 cursor-pointer"
        >
          {isSavingEdits ? (
            <>
              <CircleNotch className="w-5 h-5 animate-spin" weight="bold" />
              <span>Đang lưu chỉnh sửa...</span>
            </>
          ) : (
            <>
              <Check className="w-5 h-5" weight="bold" />
              <span>Xác nhận lưu</span>
            </>
          )}
        </button>
      )}

      <button
        type="button"
        onClick={onScanAnother}
        className={[
          'active:scale-90 transition-transform duration-150 ease-out min-h-[48px] w-full inline-flex items-center justify-center gap-2 rounded-full px-6 py-3.5 text-[16px] font-semibold cursor-pointer',
          hasChanges || needsReview
            ? 'glass-pill text-on-surface hover:bg-white/10'
            : 'emerald-cta-glow bg-emerald-accent text-on-emerald-accent hover:opacity-95',
        ].join(' ')}
      >
        <Camera className="w-5 h-5" weight="bold" />
        <span>Quét thêm ảnh mới</span>
      </button>
    </div>
  );
}
