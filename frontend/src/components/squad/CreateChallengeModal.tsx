import { useState, type FormEvent } from 'react';
import { Trophy, WarningCircle, X } from '@phosphor-icons/react';
import type {
  ChallengeMetricType,
  CreateTeamChallengePayload,
} from '../../types';
import { CHALLENGE_PRESETS } from '../../utils/challenge';
import { triggerHaptic } from '../../utils/haptic.util';
import { Spinner } from '../common/Spinner';

interface CreateChallengeModalProps {
  isOpen: boolean;
  isCreating: boolean;
  errorMessage: string | null;
  onSubmit: (payload: CreateTeamChallengePayload) => Promise<unknown>;
  onClose: () => void;
}

const METRIC_OPTIONS: ReadonlyArray<{
  value: ChallengeMetricType;
  label: string;
}> = [
  { value: 'DISTANCE', label: 'Quãng đường (km)' },
  { value: 'CALORIES', label: 'Calo (kcal)' },
  { value: 'WORKOUTS', label: 'Số buổi tập' },
];

export function CreateChallengeModal({
  isOpen,
  isCreating,
  errorMessage,
  onSubmit,
  onClose,
}: CreateChallengeModalProps) {
  const [title, setTitle] = useState('Chạy 50km tuần này');
  const [metricType, setMetricType] = useState<ChallengeMetricType>('DISTANCE');
  const [targetValue, setTargetValue] = useState('50');
  const [durationDays, setDurationDays] = useState('7');
  const [localError, setLocalError] = useState<string | null>(null);

  if (!isOpen) {
    return null;
  }

  const applyPreset = (preset: CreateTeamChallengePayload) => {
    triggerHaptic(10);
    setTitle(preset.title);
    setMetricType(preset.metricType);
    setTargetValue(String(preset.targetValue));
    setDurationDays(String(preset.durationDays));
    setLocalError(null);
  };

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const numericTarget = Number(targetValue);
    const numericDays = Number(durationDays);

    if (!title.trim() || title.trim().length < 2) {
      setLocalError('Vui lòng nhập tên thử thách (ít nhất 2 ký tự).');
      return;
    }
    if (!Number.isFinite(numericTarget) || numericTarget <= 0) {
      setLocalError('Mục tiêu phải lớn hơn 0.');
      return;
    }
    if (!Number.isInteger(numericDays) || numericDays < 1 || numericDays > 90) {
      setLocalError('Thời hạn cần từ 1 đến 90 ngày.');
      return;
    }

    setLocalError(null);
    triggerHaptic(15);
    try {
      await onSubmit({
        title: title.trim(),
        metricType,
        targetValue: numericTarget,
        durationDays: numericDays,
      });
      onClose();
    } catch {
      // Lỗi từ server hiển thị qua prop errorMessage
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="create-challenge-title"
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-4 bg-black/75 backdrop-blur-sm"
    >
      <div className="glass-card w-full max-w-md rounded-[28px] p-5 border border-emerald-accent/30 bg-[#0b1116]/95 flex flex-col gap-4 shadow-2xl max-h-[90dvh] overflow-y-auto">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-emerald-accent/15 border border-emerald-accent/35 flex items-center justify-center">
              <Trophy className="w-5 h-5 text-emerald-soft" weight="duotone" />
            </div>
            <h2
              id="create-challenge-title"
              className="text-[18px] font-bold text-white"
            >
              Tạo thử thách chung
            </h2>
          </div>
          <button
            type="button"
            aria-label="Đóng"
            onClick={onClose}
            className="w-8 h-8 rounded-full bg-white/8 flex items-center justify-center text-white/70 hover:text-white cursor-pointer"
          >
            <X className="w-4 h-4" weight="bold" />
          </button>
        </div>

        <div className="flex flex-col gap-1.5">
          <span className="text-[11.5px] font-medium text-white/60">
            Chọn nhanh gợi ý mẫu
          </span>
          <div className="grid grid-cols-3 gap-1.5">
            {CHALLENGE_PRESETS.map((preset) => (
              <button
                key={preset.label}
                type="button"
                onClick={() => applyPreset(preset.payload)}
                className="active:scale-95 transition-transform rounded-xl px-2 py-2 bg-white/5 border border-white/10 hover:border-emerald-accent/45 hover:bg-emerald-accent/10 text-left flex flex-col gap-0.5 cursor-pointer"
              >
                <span className="text-[11.5px] font-semibold text-emerald-soft leading-tight">
                  {preset.label}
                </span>
                <span className="text-[10px] text-white/55 leading-tight">
                  {preset.sublabel}
                </span>
              </button>
            ))}
          </div>
        </div>

        {(localError || errorMessage) && (
          <div
            role="alert"
            className="rounded-xl px-3 py-2 bg-error/15 border border-error/35 flex items-start gap-2 text-[12px] text-error"
          >
            <WarningCircle className="w-4 h-4 shrink-0 mt-0.5" weight="fill" />
            <span>{localError || errorMessage}</span>
          </div>
        )}

        <form onSubmit={(e) => void handleSubmit(e)} className="flex flex-col gap-3">
          <label className="flex flex-col gap-1">
            <span className="text-[12px] text-white/70">Tên thử thách</span>
            <input
              type="text"
              maxLength={60}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="VD: Chạy 50km tuần này"
              className="h-11 rounded-xl bg-white/5 border border-white/15 px-3.5 text-base text-white placeholder:text-white/40 focus:outline-none focus:border-emerald-accent/70"
            />
          </label>

          <div className="grid grid-cols-3 gap-1.5">
            {METRIC_OPTIONS.map((opt) => (
              <button
                key={opt.value}
                type="button"
                onClick={() => setMetricType(opt.value)}
                className={`h-9 rounded-xl text-[11.5px] font-semibold border transition-colors cursor-pointer ${
                  metricType === opt.value
                    ? 'bg-emerald-accent/20 border-emerald-accent/60 text-emerald-soft'
                    : 'bg-white/5 border-white/10 text-white/70'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <label className="flex flex-col gap-1">
              <span className="text-[12px] text-white/70">Mục tiêu</span>
              <input
                type="number"
                inputMode="decimal"
                step="any"
                min="1"
                value={targetValue}
                onChange={(e) => setTargetValue(e.target.value)}
                className="h-11 rounded-xl bg-white/5 border border-white/15 px-3.5 text-base text-white focus:outline-none focus:border-emerald-accent/70"
              />
            </label>
            <label className="flex flex-col gap-1">
              <span className="text-[12px] text-white/70">Số ngày</span>
              <input
                type="number"
                inputMode="numeric"
                min="1"
                max="90"
                value={durationDays}
                onChange={(e) => setDurationDays(e.target.value)}
                className="h-11 rounded-xl bg-white/5 border border-white/15 px-3.5 text-base text-white focus:outline-none focus:border-emerald-accent/70"
              />
            </label>
          </div>

          <button
            type="submit"
            disabled={isCreating}
            className="active:scale-95 transition-transform min-h-[48px] w-full rounded-full bg-[#10b981] text-[#052e16] text-[15px] font-semibold inline-flex items-center justify-center gap-2 hover:opacity-95 disabled:opacity-60 cursor-pointer mt-1"
          >
            {isCreating ? (
              <>
                <Spinner size="sm" />
                <span>Đang tạo thử thách...</span>
              </>
            ) : (
              <span>Bắt đầu thử thách</span>
            )}
          </button>
        </form>
      </div>
    </div>
  );
}
