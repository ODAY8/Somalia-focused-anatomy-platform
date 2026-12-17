import { useCallback, useState } from 'react';
import type { SkeletalSessionProgress } from '../types';

const PROGRESS_STORAGE_KEY = 'val.skeletalProgress.v1';

const EMPTY_PROGRESS: SkeletalSessionProgress = {
  inspectedNodeNames: [],
  completedGuidedTrackIds: [],
  quizAttempts: 0,
  quizCorrect: 0,
  lastUpdatedAt: null,
};

function readStoredProgress(): SkeletalSessionProgress {
  try {
    const raw = globalThis.localStorage?.getItem(PROGRESS_STORAGE_KEY);
    if (!raw) {
      return EMPTY_PROGRESS;
    }
    const parsed = JSON.parse(raw) as Partial<SkeletalSessionProgress>;
    return {
      inspectedNodeNames: Array.isArray(parsed.inspectedNodeNames)
        ? parsed.inspectedNodeNames.filter(
            (item): item is string => typeof item === 'string',
          )
        : [],
      completedGuidedTrackIds: Array.isArray(parsed.completedGuidedTrackIds)
        ? parsed.completedGuidedTrackIds.filter(
            (item): item is string => typeof item === 'string',
          )
        : [],
      quizAttempts:
        typeof parsed.quizAttempts === 'number' ? parsed.quizAttempts : 0,
      quizCorrect:
        typeof parsed.quizCorrect === 'number' ? parsed.quizCorrect : 0,
      lastUpdatedAt:
        typeof parsed.lastUpdatedAt === 'string' ? parsed.lastUpdatedAt : null,
    };
  } catch {
    return EMPTY_PROGRESS;
  }
}

function persistProgress(next: SkeletalSessionProgress): void {
  try {
    globalThis.localStorage?.setItem(
      PROGRESS_STORAGE_KEY,
      JSON.stringify(next),
    );
  } catch {
    // Ignore storage quota or private-mode restrictions
  }
}

/**
 * Local session progress hook prepared for future PostgreSQL/FastAPI persistence.
 * Tracks inspected GLB structures, completed guided tracks, and spotter quiz accuracy.
 */
export function useSkeletalProgress() {
  const [progress, setProgress] =
    useState<SkeletalSessionProgress>(readStoredProgress);

  const recordInspectedNode = useCallback((glbNodeName: string) => {
    setProgress((prev) => {
      if (prev.inspectedNodeNames.includes(glbNodeName)) {
        return prev;
      }
      const next: SkeletalSessionProgress = {
        ...prev,
        inspectedNodeNames: [...prev.inspectedNodeNames, glbNodeName],
        lastUpdatedAt: new Date().toISOString(),
      };
      persistProgress(next);
      return next;
    });
  }, []);

  const recordGuidedTrackCompleted = useCallback((trackId: string) => {
    setProgress((prev) => {
      if (prev.completedGuidedTrackIds.includes(trackId)) {
        return prev;
      }
      const next: SkeletalSessionProgress = {
        ...prev,
        completedGuidedTrackIds: [...prev.completedGuidedTrackIds, trackId],
        lastUpdatedAt: new Date().toISOString(),
      };
      persistProgress(next);
      return next;
    });
  }, []);

  const recordQuizAttempt = useCallback((isCorrect: boolean) => {
    setProgress((prev) => {
      const next: SkeletalSessionProgress = {
        ...prev,
        quizAttempts: prev.quizAttempts + 1,
        quizCorrect: prev.quizCorrect + (isCorrect ? 1 : 0),
        lastUpdatedAt: new Date().toISOString(),
      };
      persistProgress(next);
      return next;
    });
  }, []);

  const resetProgress = useCallback(() => {
    persistProgress(EMPTY_PROGRESS);
    setProgress(EMPTY_PROGRESS);
  }, []);

  return {
    progress,
    recordInspectedNode,
    recordGuidedTrackCompleted,
    recordQuizAttempt,
    resetProgress,
  } as const;
}
