import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  Brain,
  CalendarClock,
  CheckCircle2,
  Flame,
  Play,
  Sparkles,
  X,
} from 'lucide-react';
import type { Gender } from '../types/anatomy';
import type { AnatomyExplanationRecord } from '../types/anatomyExplanation';
import type { AnatomyCurriculumDatabase } from '../types/anatomyCurriculum';
import type { RecallRating } from '../types/anatomyRevision';
import type {
  AnatomyLearningProgress,
  LastVisitedLessonRef,
} from '../utils/anatomyLearningProgress';
import {
  buildRevisionDashboardSummary,
  buildRevisionSessionQueue,
  buildWeakAreaRecommendations,
} from '../utils/anatomyRevisionEngine';
import { AnatomyRevisionCard } from './AnatomyRevisionCard';

interface AnatomyRevisionDashboardProps {
  progress: AnatomyLearningProgress;
  explanations: Record<string, AnatomyExplanationRecord>;
  curriculum: AnatomyCurriculumDatabase | null;
  questionIdToConceptId: Record<string, string>;
  gender: Gender;
  availableCanonicalIdsForGender: Set<string>;
  /** Optional concept IDs pre-seeded when launched from a specific curriculum lesson */
  initialFocusConceptIds?: string[] | null;
  onRateConcept: (canonicalConceptId: string, rating: RecallRating) => void;
  onFocusRevisionStructure: (canonicalConceptId: string | null, blindfolded: boolean) => void;
  onOpenIn3DModel: (canonicalConceptId: string) => void;
  onOpenLessonRef: (ref: LastVisitedLessonRef) => void;
  onClose: () => void;
}

export const AnatomyRevisionDashboard: React.FC<AnatomyRevisionDashboardProps> = ({
  progress,
  explanations,
  curriculum,
  questionIdToConceptId,
  gender,
  availableCanonicalIdsForGender,
  initialFocusConceptIds,
  onRateConcept,
  onFocusRevisionStructure,
  onOpenIn3DModel,
  onOpenLessonRef,
  onClose,
}) => {
  const [sessionQueue, setSessionQueue] = useState<string[]>([]);
  const [cardIndex, setCardIndex] = useState(0);
  const [revealed, setRevealed] = useState(false);
  const [sessionDone, setSessionDone] = useState(false);

  const authoredIds = useMemo(() => Object.keys(explanations), [explanations]);

  const summary = useMemo(
    () => buildRevisionDashboardSummary(progress.revisionRecords ?? {}, authoredIds),
    [progress.revisionRecords, authoredIds]
  );

  const recommendations = useMemo(
    () =>
      buildWeakAreaRecommendations(
        progress,
        explanations,
        curriculum,
        questionIdToConceptId
      ),
    [progress, explanations, curriculum, questionIdToConceptId]
  );

  // If launched directly from a lesson's "Practice Revision" button, start a focused session on its authored concepts
  useEffect(() => {
    if (initialFocusConceptIds && initialFocusConceptIds.length > 0) {
      const valid = initialFocusConceptIds.filter((cid) => Boolean(explanations[cid]));
      if (valid.length > 0) {
        setSessionQueue(Array.from(new Set(valid)));
        setCardIndex(0);
        setRevealed(false);
        setSessionDone(false);
      }
    }
  }, [initialFocusConceptIds, explanations]);

  const activeConceptId =
    sessionQueue.length > 0 && !sessionDone ? sessionQueue[cardIndex] ?? null : null;

  // Synchronize 3D highlight + blindfold while an active revision card is unrevealed
  useEffect(() => {
    if (activeConceptId && availableCanonicalIdsForGender.has(activeConceptId)) {
      onFocusRevisionStructure(activeConceptId, !revealed);
    } else {
      onFocusRevisionStructure(null, false);
    }
  }, [activeConceptId, revealed, availableCanonicalIdsForGender, onFocusRevisionStructure]);

  const handleStartSession = (customIds?: string[]) => {
    const pool = customIds && customIds.length > 0 ? customIds : authoredIds;
    const queue = buildRevisionSessionQueue(progress.revisionRecords ?? {}, pool, 8);
    if (queue.length === 0) return;
    setSessionQueue(queue);
    setCardIndex(0);
    setRevealed(false);
    setSessionDone(false);
  };

  const handleRateCard = (rating: RecallRating) => {
    if (!activeConceptId) return;
    onRateConcept(activeConceptId, rating);
    if (cardIndex + 1 < sessionQueue.length) {
      setCardIndex((i) => i + 1);
      setRevealed(false);
    } else {
      setSessionDone(true);
      onFocusRevisionStructure(null, false);
    }
  };

  return (
    <section
      data-testid="anatomy-revision-panel"
      aria-label="Personalized Revision & Spaced Repetition"
      className="pointer-events-auto absolute bottom-[calc(4rem+env(safe-area-inset-bottom))] left-3 right-3 z-30 flex max-h-[calc(100dvh-9rem-env(safe-area-inset-bottom))] flex-col overflow-hidden rounded-xl border border-slate-700/90 bg-slate-950/96 text-slate-100 shadow-2xl backdrop-blur-xl sm:left-4 sm:right-auto sm:w-[430px] lg:bottom-4 lg:max-h-[78dvh]"
    >
      {/* Header (always visible) */}
      <div className="flex shrink-0 items-center justify-between gap-2 border-b border-slate-800 px-4 pt-3.5 pb-2.5">
        <div className="flex items-center gap-2 min-w-0">
          <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-cyan-500/15 text-cyan-300 ring-1 ring-cyan-500/30">
            <Brain className="h-4 w-4" />
          </div>
          <div className="min-w-0">
            <h2 className="text-xs font-semibold text-slate-100 truncate">
              Personalized Revision &amp; Spaced Repetition
            </h2>
            <p className="text-[10px] text-slate-400 truncate">
              Local deterministic schedule · Practice aid only (not clinical certification)
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => {
            onFocusRevisionStructure(null, false);
            onClose();
          }}
          aria-label="Close revision dashboard"
          className="shrink-0 rounded-lg border border-slate-800 bg-slate-900 p-1.5 text-slate-400 hover:border-slate-700 hover:text-slate-100"
        >
          <X className="h-3.5 w-3.5" />
        </button>
      </div>

      {/* Dedicated vertical scroll area */}
      <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain px-4 pb-4">
      {/* ACTIVE SESSION CARD */}
      {activeConceptId && explanations[activeConceptId] ? (
        <div className="mt-3 space-y-3">
          <div className="flex items-center justify-between text-[11px] text-slate-400">
            <span>
              Card <strong className="text-slate-100">{cardIndex + 1}</strong> of{' '}
              <strong className="text-slate-100">{sessionQueue.length}</strong>
            </span>
            <button
              type="button"
              onClick={() => {
                setSessionQueue([]);
                setSessionDone(false);
                onFocusRevisionStructure(null, false);
              }}
              className="text-cyan-300 hover:underline"
            >
              Exit session
            </button>
          </div>

          <AnatomyRevisionCard
            canonicalConceptId={activeConceptId}
            explanation={explanations[activeConceptId]}
            revisionRecord={progress.revisionRecords?.[activeConceptId] ?? null}
            gender={gender}
            isAvailableInGender={availableCanonicalIdsForGender.has(activeConceptId)}
            revealed={revealed}
            onReveal={() => setRevealed(true)}
            onRate={handleRateCard}
            onOpenIn3DModel={(cid) => {
              onFocusRevisionStructure(null, false);
              onOpenIn3DModel(cid);
            }}
          />
        </div>
      ) : sessionDone ? (
        <div data-testid="revision-session-complete" className="mt-4 space-y-3 text-xs">
          <div className="flex items-center gap-2 rounded-lg border border-emerald-500/40 bg-emerald-500/10 p-3 text-emerald-100">
            <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-400" />
            <span>
              Revision session complete ({sessionQueue.length} card{sessionQueue.length === 1 ? '' : 's'} scheduled locally).
            </span>
          </div>
          <button
            type="button"
            onClick={() => {
              setSessionQueue([]);
              setSessionDone(false);
            }}
            className="w-full rounded-lg border border-cyan-500/45 bg-cyan-500/15 py-2 text-xs font-medium text-cyan-100 hover:bg-cyan-500/25"
          >
            Back to Revision Dashboard
          </button>
        </div>
      ) : (
        /* DASHBOARD OVERVIEW */
        <div data-testid="revision-dashboard-overview" className="mt-3 space-y-3.5 text-xs">
          {/* KPI Grid */}
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
            <div className="rounded-lg border border-cyan-500/30 bg-cyan-500/10 p-2">
              <div className="text-[9px] uppercase text-cyan-300">Due Today</div>
              <div className="mt-0.5 text-base font-semibold text-cyan-100">
                {summary.dueTodayIds.length}
              </div>
            </div>
            <div className="rounded-lg border border-rose-500/30 bg-rose-500/10 p-2">
              <div className="text-[9px] uppercase text-rose-300">Overdue</div>
              <div className="mt-0.5 text-base font-semibold text-rose-100">
                {summary.overdueIds.length}
              </div>
            </div>
            <div className="rounded-lg border border-slate-800 bg-slate-900/70 p-2">
              <div className="text-[9px] uppercase text-slate-400">Learning</div>
              <div className="mt-0.5 text-base font-semibold text-amber-200">
                {summary.learningIds.length}
              </div>
            </div>
            <div className="rounded-lg border border-slate-800 bg-slate-900/70 p-2">
              <div className="text-[9px] uppercase text-slate-400">New</div>
              <div className="mt-0.5 text-base font-semibold text-slate-200">
                {summary.newToStudyIds.length}
              </div>
            </div>
          </div>

          {/* Streak, Missed & Estimated Workload */}
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-slate-800 bg-slate-900/60 px-3 py-2 text-[11px]">
            <span className="inline-flex items-center gap-1 text-amber-200">
              <Flame className="h-3.5 w-3.5" /> Streak: {summary.revisionStreakDays}d
            </span>
            <span className="inline-flex items-center gap-1 text-slate-300">
              <AlertTriangle className="h-3.5 w-3.5 text-rose-400" /> Missed: {summary.frequentlyMissedIds.length}
            </span>
            <span className="inline-flex items-center gap-1 text-cyan-200">
              <CalendarClock className="h-3.5 w-3.5" /> ~{summary.estimatedWorkloadMinutes} min
            </span>
          </div>

          <button
            type="button"
            data-testid="start-revision-session-btn"
            disabled={authoredIds.length === 0}
            onClick={() => handleStartSession()}
            className="flex w-full items-center justify-center gap-2 rounded-lg border border-cyan-500/50 bg-cyan-500/20 py-2 text-xs font-semibold text-cyan-100 transition hover:bg-cyan-500/30 disabled:opacity-40"
          >
            <Play className="h-3.5 w-3.5" />
            Start Revision Session
          </button>

          {/* Weak-Area Recommendations with Explicit WHY Reasons */}
          <div data-testid="revision-recommendations" className="space-y-2">
            <div className="flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-wider text-slate-400">
              <Sparkles className="h-3.5 w-3.5 text-cyan-400" />
              <span>Recommended Next Steps ({recommendations.length})</span>
            </div>
            {recommendations.length > 0 ? (
              <div className="space-y-1.5">
                {recommendations.map((rec) => (
                  <div
                    key={rec.id}
                    className="rounded-lg border border-slate-800 bg-slate-900/70 p-2.5 space-y-1"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-medium text-slate-100">{rec.title}</span>
                      {rec.canonicalConceptId && (
                        <button
                          type="button"
                          onClick={() => handleStartSession([rec.canonicalConceptId!])}
                          className="shrink-0 rounded border border-cyan-500/40 bg-cyan-500/15 px-2 py-0.5 text-[10px] font-medium text-cyan-200 hover:bg-cyan-500/25"
                        >
                          Revise
                        </button>
                      )}
                      {rec.lessonRef && (
                        <button
                          type="button"
                          onClick={() => onOpenLessonRef(rec.lessonRef!)}
                          className="shrink-0 rounded border border-cyan-500/40 bg-cyan-500/15 px-2 py-0.5 text-[10px] font-medium text-cyan-200 hover:bg-cyan-500/25"
                        >
                          Open Lesson
                        </button>
                      )}
                    </div>
                    <p className="text-[11px] leading-relaxed text-slate-400">{rec.reason}</p>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-[11px] italic text-slate-400">
                Complete a study session, knowledge check, or practice exam to populate personalized weak-area recommendations.
              </p>
            )}
          </div>

          {/* Recently Reviewed */}
          {summary.recentlyReviewedIds.length > 0 && (
            <div className="space-y-1.5 border-t border-slate-800 pt-2.5">
              <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                Recently Reviewed ({summary.recentlyReviewedIds.length})
              </div>
              <div className="flex flex-wrap gap-1.5">
                {summary.recentlyReviewedIds.map((cid) => (
                  <button
                    key={cid}
                    type="button"
                    onClick={() => onOpenIn3DModel(cid)}
                    className="rounded-full border border-slate-700 bg-slate-900 px-2.5 py-0.5 text-[10px] text-slate-200 hover:border-cyan-500/50 hover:text-cyan-200"
                  >
                    {explanations[cid]?.preferredName ?? cid}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
      </div>
    </section>
  );
};
