export type StreakStatus = 'ACTIVE_TODAY' | 'AT_RISK' | 'BROKEN';
export type ScanConfidence = 'HIGH' | 'MEDIUM' | 'LOW';
export type ReactionType = 'LIKE' | 'HEART' | 'HAHA';

export interface ApiResponse<T> {
  success: boolean;
  message: string;
  data: T;
}

export interface ApiErrorPayload {
  success: false;
  message: string;
}

export interface PersonalStreakInfo {
  currentStreak: number;
  longestStreak: number;
  lastScanDate: string | null;
  status: StreakStatus;
  scannedToday: boolean;
}

// Khớp chính xác trường model User trong backend/prisma/schema.prisma
export interface UserProfile {
  id: string;
  googleId: string;
  email: string;
  name: string;
  avatarUrl: string | null;
  driveFolderId: string | null;
  currentStreak: number;
  longestStreak: number;
  lastScanDate: string | null;
  createdAt: string;
  updatedAt: string;
  streak: PersonalStreakInfo;
}

// Khớp chính xác trường model ScanRecord trong backend/prisma/schema.prisma
export interface ScanRecord {
  id: string;
  userId: string;
  calories: number;
  durationMinutes: number | null;
  distanceKm: number | null;
  confidence: ScanConfidence;
  driveFileId: string;
  driveFileUrl: string;
  thumbnailUrl: string;
  note: string | null;
  scannedAt: string;
  createdAt: string;
}

export interface LitSquadInfo {
  id: string;
  name: string;
  currentStreak: number;
}

export interface ScanStreakUpdate extends PersonalStreakInfo {
  isStreakLitToday: boolean;
  activatedSquadIds: string[];
  litSquads: LitSquadInfo[];
}

export interface CreateScanResult {
  scan: ScanRecord;
  streak: PersonalStreakInfo;
  streakUpdate: ScanStreakUpdate;
  activatedSquadIds: string[];
  needsReview?: boolean;
  reviewWarning?: string | null;
}

export interface ScanSummaryStats {
  totalScans: number;
  totalCalories: number;
  totalDurationMinutes: number;
  totalDistanceKm: number;
}

export interface ScanPagination {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export interface DailyScanStats {
  totalCalories: number;
  totalMinutes: number;
  totalDistanceKm: number;
  totalSessions: number;
}

export interface DailyScanGroup {
  date: string;
  totalCalories: number;
  totalMinutes: number;
  totalDistanceKm: number;
  sessionsCount: number;
  scans: ScanRecord[];
}

export interface GetScansResponse {
  items: ScanRecord[];
  pagination: ScanPagination;
  summary: ScanSummaryStats;
  selectedDate?: string | null;
  dailyStats?: DailyScanStats;
  groupedByDate?: DailyScanGroup[];
}

export interface UpdateScanPayload {
  calories?: number;
  durationMinutes?: number | null;
  distanceKm?: number | null;
  note?: string | null;
}

// Khớp chính xác trường model SquadMember trong backend/prisma/schema.prisma
export interface SquadMemberProgress {
  id: string;
  squadId: string;
  userId: string;
  name: string;
  email: string;
  avatarUrl: string | null;
  lastScanDate: string | null;
  scannedToday: boolean;
  hasScannedToday?: boolean;
  personalStreak?: number;
  isOwner: boolean;
  joinedAt: string;
}

// Khớp chính xác trường model Squad trong backend/prisma/schema.prisma
export interface SquadDetail {
  id: string;
  name: string;
  inviteCode: string;
  maxMembers: number;
  ownerId: string;
  currentStreak: number;
  longestStreak: number;
  lastCompletedDate: string | null;
  streakStatus: StreakStatus;
  completedTodayCount: number;
  totalMembers: number;
  totalMembersCount?: number;
  isCompletedToday: boolean;
  createdAt: string;
  updatedAt: string;
  members: SquadMemberProgress[];
}

export interface CreateSquadPayload {
  name: string;
  maxMembers?: number;
}

export interface JoinSquadPayload {
  inviteCode: string;
}

export interface SquadInviteInfo {
  id: string;
  name: string;
  memberCount: number;
  maxMembers: number;
  ownerName: string;
}

export interface LeaveSquadResult {
  squadId: string;
  dissolved: boolean;
}

export interface ScanReactionsSummary {
  counts: Record<ReactionType, number>;
  myReaction: ReactionType | null;
}

export interface ScanCommentItem {
  id: string;
  content: string;
  createdAt: string;
  parentId?: string | null;
  isMine: boolean;
  user: {
    id: string;
    name: string;
    avatarUrl: string | null;
  };
  replies?: ScanCommentItem[];
}

export interface ToggleReactionResult {
  scanId: string;
  reactions: ScanReactionsSummary;
}

export interface SquadFeedScanItem {
  id: string;
  calories: number;
  durationMinutes: number | null;
  distanceKm: number | null;
  driveFileId: string;
  driveFileUrl: string;
  thumbnailUrl: string;
  note: string | null;
  createdAt: string;
  reactions: ScanReactionsSummary;
  comments: ScanCommentItem[];
}

export interface SquadMemberDailyFeed {
  userId: string;
  name: string;
  avatarUrl: string | null;
  hasScanned: boolean;
  scans: SquadFeedScanItem[];
}

export interface SquadDailyFeed {
  squad: {
    id: string;
    name: string;
    currentStreak: number;
    maxMembers: number;
  };
  date: string;
  isToday: boolean;
  members: SquadMemberDailyFeed[];
}

export interface GroupedScanDay {
  dateKey: string;
  label: string;
  totalCalories: number;
  items: ScanRecord[];
}

export type ChallengeMetricType = 'DISTANCE' | 'CALORIES' | 'WORKOUTS';
export type ChallengeStatus = 'ACTIVE' | 'COMPLETED' | 'EXPIRED';

export interface ChallengeContribution {
  userId: string;
  name: string;
  avatar: string | null;
  value: number;
  percentage: number;
}

export interface TeamChallenge {
  id: string;
  teamId: string;
  creatorId: string;
  title: string;
  metricType: ChallengeMetricType;
  targetValue: number;
  currentValue: number;
  progressPercent: number;
  startDate: string;
  endDate: string;
  status: ChallengeStatus;
  createdAt: string;
  canDelete: boolean;
  contributions: ChallengeContribution[];
}

export interface CreateTeamChallengePayload {
  title: string;
  metricType: ChallengeMetricType;
  targetValue: number;
  durationDays: number;
}
