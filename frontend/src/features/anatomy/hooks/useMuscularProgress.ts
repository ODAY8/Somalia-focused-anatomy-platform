import { useCallback, useState } from 'react';
import type { MuscularSessionProgress, QuizDifficulty } from '../types';

const MUSCULAR_PROGRESS_STORAGE_KEY = 'val.muscularProgress.v1';

const EMPTY_MUSCULAR_PROGRESS: MuscularSessionProgress = {
  inspectedMeshNames: [],
  completedGuidedTrackIds: [],
  quizAttempts: 0,
  quizCorrect: 0,
  quizByDifficulty: {
    foundational: { attempts: 0, correct: 0 },
    intermediate: { attempts: 0, correct: 0 },
    advanced: { attempts: 0, correct: 0 },
  },
  lastUpdatedAt: null,
};

function readStoredMuscularProgress(): MuscularSessionProgress {
  try {
    const raw = globalThis.localStorage?.getItem(MUSCULAR_PROGRESS_STORAGE_KEY);
    if (!raw) {
      return EMPTY_MUSCULAR_PROGRESS;
    }
    const parsed = JSON.parse(raw) as Partial<MuscularSessionProgress>;
    const byDiff = parsed.quizByDifficulty;
    return {
      inspectedMeshNames: Array.isArray(parsed.inspectedMeshNames)
        ? parsed.inspectedMeshNames.filter(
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
      quizByDifficulty: {
        foundational: {
          attempts: byDiff?.foundational?.attempts ?? 0,
          correct: byDiff?.foundational?.correct ?? 0,
        },
        intermediate: {
          attempts: byDiff?.intermediate?.attempts ?? 0,
          correct: byDiff?.intermediate?.correct ?? 0,
        },
        advanced: {
          attempts: byDiff?.advanced?.attempts ?? 0,
          correct: byDiff?.advanced?.correct ?? 0,
        },
      },
      lastUpdatedAt:
        typeof parsed.lastUpdatedAt === 'string' ? parsed.lastUpdatedAt : null,
    };
  } catch {
    return EMPTY_MUSCULAR_PROGRESS;
  }
}

function persistMuscularProgress(next: MuscularSessionProgress): void {
  try {
    globalThis.localStorage?.setItem(
      MUSCULAR_PROGRESS_STORAGE_KEY,
      JSON.stringify(next),
    );
  } catch {
    // Ignore storage quota or private-mode restrictions
  }
}

export function useMuscularProgress() {
  const [muscularProgress, setMuscularProgress] =
    useState<MuscularSessionProgress>(readStoredMuscularProgress);

  const recordInspectedMuscle = useCallback((glbMeshName: string) => {
    setMuscularProgress((prev) => {
      if (prev.inspectedMeshNames.includes(glbMeshName)) {
        return prev;
      }
      const next: MuscularSessionProgress = {
        ...prev,
        inspectedMeshNames: [...prev.inspectedMeshNames, glbMeshName],
        lastUpdatedAt: new Date().toISOString(),
      };
      persistMuscularProgress(next);
      return next;
    });
  }, []);

  const recordMuscularTrackCompleted = useCallback((trackId: string) => {
    setMuscularProgress((prev) => {
      if (prev.completedGuidedTrackIds.includes(trackId)) {
        return prev;
      }
      const next: MuscularSessionProgress = {
        ...prev,
        completedGuidedTrackIds: [...prev.completedGuidedTrackIds, trackId],
        lastUpdatedAt: new Date().toISOString(),
      };
      persistMuscularProgress(next);
      return next;
    });
  }, []);

  const recordMuscularQuizAttempt = useCallback(
    (difficulty: QuizDifficulty, isCorrect: boolean) => {
      setMuscularProgress((prev) => {
        const currentBucket = prev.quizByDifficulty[difficulty];
        const next: MuscularSessionProgress = {
          ...prev,
          quizAttempts: prev.quizAttempts + 1,
          quizCorrect: prev.quizCorrect + (isCorrect ? 1 : 0),
          quizByDifficulty: {
            ...prev.quizByDifficulty,
            [difficulty]: {
              attempts: currentBucket.attempts + 1,
              correct: currentBucket.correct + (isCorrect ? 1 : 0),
            },
          },
          lastUpdatedAt: new Date().toISOString(),
        };
        persistMuscularProgress(next);
        return next;
      });
    },
    [],
  );

  const resetMuscularProgress = useCallback(() => {
    persistMuscularProgress(EMPTY_MUSCULAR_PROGRESS);
    setMuscularProgress(EMPTY_MUSCULAR_PROGRESS);
  }, []);

  return {
    muscularProgress,
    recordInspectedMuscle,
    recordMuscularTrackCompleted,
    recordMuscularQuizAttempt,
    resetMuscularProgress,
  } as const;
}
