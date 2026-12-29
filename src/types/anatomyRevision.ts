export type RevisionStatus = 'new' | 'learning' | 'reviewing' | 'due' | 'mastered';

export type RecallRating = 'again' | 'difficult' | 'good' | 'easy';

export type RecallDifficulty = 'easy' | 'normal' | 'hard';

export interface RevisionHistoryEntry {
  eventId?: string;
  reviewedAt: string;
  rating: RecallRating;
  previousIntervalDays: number;
  nextIntervalDays: number;
}

export interface AnatomyRevisionRecord {
  canonicalConceptId: string;
  firstStudiedAt: string;
  lastReviewedAt: string | null;
  nextReviewAt: string;
  reviewCount: number;
  correctRecallCount: number;
  incorrectRecallCount: number;
  consecutiveCorrectCount: number;
  currentIntervalDays: number;
  recallDifficulty: RecallDifficulty;
  revisionStatus: RevisionStatus;
  reviewHistory: RevisionHistoryEntry[];
}

export interface RevisionScheduleConfig {
  /** Deterministic interval ladder in days for consecutive successful recalls */
  goodIntervalsDays: readonly number[];
  /** Reset interval in days when recall fails ("again") */
  resetIntervalDays: number;
  /** Minimum interval in days required for "mastered" status */
  masteredIntervalDays: number;
  /** Minimum successful recalls required for "mastered" status */
  masteredMinCorrectCount: number;
}

export interface RevisionRecommendation {
  id: string;
  kind: 'structure' | 'system' | 'lesson';
  title: string;
  reason: string;
  priority: number;
  canonicalConceptId?: string;
  system?: string;
  lessonRef?: {
    pathwayId: string;
    courseId: string;
    moduleId: string;
    lessonId: string;
  };
}

export interface RevisionDashboardSummary {
  dueTodayIds: string[];
  overdueIds: string[];
  newToStudyIds: string[];
  learningIds: string[];
  frequentlyMissedIds: string[];
  recentlyReviewedIds: string[];
  revisionStreakDays: number;
  estimatedWorkloadMinutes: number;
}
