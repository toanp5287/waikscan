import type { ChallengeMetricType, CreateTeamChallengePayload } from '../types';

export interface ChallengePreset {
  label: string;
  sublabel: string;
  payload: CreateTeamChallengePayload;
}

export const CHALLENGE_PRESETS: ReadonlyArray<ChallengePreset> = [
  {
    label: '50 km / 7 ngày',
    sublabel: 'Chạy bộ cùng nhau',
    payload: {
      title: 'Chạy 50km tuần này',
      metricType: 'DISTANCE',
      targetValue: 50,
      durationDays: 7,
    },
  },
  {
    label: '3.000 kcal / 7 ngày',
    sublabel: 'Đốt cháy năng lượng',
    payload: {
      title: 'Đốt 3.000 kcal tuần này',
      metricType: 'CALORIES',
      targetValue: 3000,
      durationDays: 7,
    },
  },
  {
    label: '15 buổi tập / 7 ngày',
    sublabel: 'Duy trì đều đặn',
    payload: {
      title: 'Hoàn thành 15 buổi tập',
      metricType: 'WORKOUTS',
      targetValue: 15,
      durationDays: 7,
    },
  },
];

export function getMetricUnit(metricType: ChallengeMetricType): string {
  if (metricType === 'DISTANCE') return 'km';
  if (metricType === 'CALORIES') return 'kcal';
  return 'buổi';
}

export function formatChallengeMetric(
  value: number,
  metricType: ChallengeMetricType
): string {
  if (metricType === 'WORKOUTS') {
    return `${Math.round(value)}`;
  }
  if (metricType === 'CALORIES') {
    return Math.round(value).toLocaleString('vi-VN');
  }
  return Number.isInteger(value) ? `${value}` : value.toFixed(1);
}

export function formatChallengeCountdown(endDateIso: string): string {
  const diffMs = new Date(endDateIso).getTime() - Date.now();
  if (diffMs <= 0) {
    return 'Đã kết thúc';
  }

  const totalHours = Math.ceil(diffMs / (60 * 60 * 1000));
  if (totalHours < 24) {
    return `Còn ${totalHours} giờ`;
  }

  const days = Math.ceil(diffMs / (24 * 60 * 60 * 1000));
  return `Còn ${days} ngày`;
}
