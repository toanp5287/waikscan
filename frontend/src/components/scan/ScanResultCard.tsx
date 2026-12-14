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

      <article className="glass-card w-full rounded-[24px] p-4 flex flex-col gap-4">
        <div className="flex flex-col items-center text-center gap-1 pt-1">
          {editingField === 'calories' ? (
            <div className="flex items-center justify-center gap-2">
              <Fire
                className="w-7 h-7 text-calorie-orange flame-glow shrink-0"
                weight="fill"
              />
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
                aria-label="Chỉnh sửa lượng calo"
                className="w-28 h-10 rounded-xl bg-white/10 border border-emerald-accent px-3 text-center text-[22px] font-bold text-white tabular-nums focus:outline-none"
              />
              <span className="text-[14px] font-medium text-on-surface-variant">
                kcal
              </span>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => setEditingField('calories')}
              className="active:scale-95 transition-transform duration-150 inline-flex items-center justify-center gap-2 rounded-2xl px-3 py-1 hover:bg-white/5 cursor-pointer"
              title="Chạm để sửa Calo"
            >
              <Fire
                className="w-7 h-7 text-calorie-orange flame-glow"
                weight="fill"
              />
              <span className="text-[30px] leading-9 font-bold text-on-background tabular-nums tracking-tight">
                {formatCalories(parsedCalories)}
              </span>
              <PencilSimple
                className="w-4 h-4 text-on-surface-variant/70"
                weight="bold"
              />
            </button>
          )}
          <p className="text-[13px] text-on-surface-variant">
            Lượng calo tiêu thụ (chạm số để sửa)
          </p>
        </div>

        <div className="grid grid-cols-2 gap-2">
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
              'rounded-[16px] px-3 py-2.5 flex items-center gap-2.5 border transition-colors cursor-pointer',
              needsReview
                ? 'bg-amber-500/12 border-amber-400/65 shadow-[0_0_16px_rgba(251,191,36,0.18)]'
                : 'glass-tile hover:bg-white/[0.07]',
            ].join(' ')}
          >
            <Timer
              className={[
                'w-5 h-5 shrink-0',
                needsReview ? 'text-amber-400' : 'text-emerald-accent',
              ].join(' ')}
              weight="regular"
            />
            <div className="flex flex-col min-w-0 flex-1">
              {editingField === 'durationMinutes' ? (
                <div className="flex items-center gap-1">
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
                    className="w-full h-7 rounded-lg bg-white/10 border border-emerald-accent px-2 text-[14px] font-semibold text-white tabular-nums focus:outline-none"
                  />
                </div>
              ) : (
                <div className="flex items-center justify-between gap-1">
                  <span className="text-[16px] font-semibold text-on-surface tabular-nums truncate">
                    {formatDuration(parsedDuration)}
                  </span>
                  <PencilSimple
                    className="w-3.5 h-3.5 text-on-surface-variant/70 shrink-0"
                    weight="bold"
                  />
                </div>
              )}
              <span className="text-[12px] text-on-surface-variant">
                Thời gian (phút)
              </span>
            </div>
          </div>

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
            className="glass-tile hover:bg-white/[0.07] rounded-[16px] px-3 py-2.5 flex items-center gap-2.5 transition-colors cursor-pointer"
          >
            <Path
              className="w-5 h-5 text-emerald-accent shrink-0"
              weight="regular"
            />
            <div className="flex flex-col min-w-0 flex-1">
              {editingField === 'distanceKm' ? (
                <input
                  type="text"
                  inputMode="decimal"
                  autoFocus
                  placeholder="VD: 2.5"
                  value={distanceInput}
                  onChange={(e) => setDistanceInput(e.target.value)}
                  onBlur={() => setEditingField(null)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') setEditingField(null);
                  }}
                  onClick={(e) => e.stopPropagation()}
                  aria-label="Chỉnh sửa quãng đường (km)"
                  className="w-full h-7 rounded-lg bg-white/10 border border-emerald-accent px-2 text-[14px] font-semibold text-white tabular-nums focus:outline-none"
                />
              ) : (
                <div className="flex items-center justify-between gap-1">
                  <span className="text-[16px] font-semibold text-on-surface tabular-nums truncate">
                    {formatDistance(parsedDistance)}
                  </span>
                  <PencilSimple
                    className="w-3.5 h-3.5 text-on-surface-variant/70 shrink-0"
                    weight="bold"
                  />
                </div>
              )}
              <span className="text-[12px] text-on-surface-variant">
                Quãng đường (km)
              </span>
            </div>
          </div>
        </div>

        <div className="border-t glass-divider pt-3 flex flex-col gap-1.5 text-[13px]">
          <div className="flex items-center justify-between">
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
          <div className="flex items-center justify-between">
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
