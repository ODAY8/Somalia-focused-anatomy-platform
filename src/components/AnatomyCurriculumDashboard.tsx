import React, { useEffect, useMemo, useState } from 'react';
import { BookOpen, Clock, Crosshair, Layers, PlayCircle, ShieldAlert } from 'lucide-react';
import type {
  AnatomyCurriculumDatabase,
  CurriculumCourse,
  CurriculumLesson,
  CurriculumModule,
  LearningPathway,
} from '../types/anatomyCurriculum';
import {
  computeCourseProgress,
  type AnatomyLearningProgress,
  type LastVisitedLessonRef,
} from '../utils/anatomyLearningProgress';
import {
  filterCurriculumForCanonicalId,
  type ResolvedAnatomicalContext,
} from '../utils/anatomicalContextResolver';

interface AnatomyCurriculumDashboardProps {
  curriculum: AnatomyCurriculumDatabase;
  progress: AnatomyLearningProgress;
  selectedContext?: ResolvedAnatomicalContext | null;
  onSelectCourse: (pathway: LearningPathway, course: CurriculumCourse) => void;
  onOpenLesson?: (
    pathway: LearningPathway,
    course: CurriculumCourse,
    module: CurriculumModule,
    lesson: CurriculumLesson
  ) => void;
  onOpenIn3DModel?: (canonicalConceptId: string, preferredMeshId?: string | null) => void;
  onClearSelectedContext?: () => void;
  onContinueLearning: (ref: LastVisitedLessonRef) => void;
}

export const AnatomyCurriculumDashboard: React.FC<AnatomyCurriculumDashboardProps> = React.memo(
  ({
    curriculum,
    progress,
    selectedContext = null,
    onSelectCourse,
    onOpenLesson,
    onOpenIn3DModel,
    onClearSelectedContext,
    onContinueLearning,
  }) => {
    const lastRef = progress.lastVisitedLesson;
    const hasSelectedConcept = Boolean(selectedContext?.canonicalConceptId);
    const [scopeMode, setScopeMode] = useState<'focused' | 'broader'>('focused');

    // Reset to Focused mode whenever the selected canonical structure changes
    useEffect(() => {
      setScopeMode('focused');
    }, [selectedContext?.canonicalConceptId]);

    const { matchingLessons, matchingCourses } = useMemo(
      () =>
        filterCurriculumForCanonicalId(
          curriculum,
          selectedContext?.canonicalConceptId ?? null
        ),
      [curriculum, selectedContext?.canonicalConceptId]
    );

    const isFocusedActive = hasSelectedConcept && scopeMode === 'focused';
    const structureLabel = selectedContext?.displayName ?? selectedContext?.canonicalConceptId ?? '';

    return (
      <div data-testid="curriculum-dashboard" className="space-y-4 text-xs">
        {/* PR-11C Selected Structure Context Banner */}
        {selectedContext && (selectedContext.canonicalConceptId || selectedContext.status === 'ambiguous') && (
          <div
            data-testid="learn-focused-context-banner"
            className="rounded-xl border border-cyan-500/45 bg-cyan-500/10 p-3 space-y-2.5 text-slate-100"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 min-w-0">
                <Crosshair className="h-4 w-4 text-cyan-300 shrink-0" />
                <div className="min-w-0">
                  <div className="text-xs font-semibold text-cyan-100 truncate">
                    {selectedContext.status === 'ambiguous'
                      ? `Ambiguous selection: ${selectedContext.displayName ?? 'Multiple structures'}`
                      : `Focused on: ${structureLabel}`}
                  </div>
                  <div className="text-[10px] text-cyan-200/80">
                    {selectedContext.educationalDomain
                      ? `Domain: ${selectedContext.educationalDomain}`
                      : 'Domain: pending classification'}
                    {selectedContext.layerSystem ? ` · 3D Layer: ${selectedContext.layerSystem}` : ''}
                    {selectedContext.anatomicalGroupLabel
                      ? ` · Anatomical Group: ${selectedContext.anatomicalGroupLabel}`
                      : ''}
                    {selectedContext.status === 'missing_model_mapping'
                      ? ` · Not present in ${selectedContext.gender} 3D model`
                      : ''}
                  </div>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-1.5">
                {hasSelectedConcept && (
                  <div className="inline-flex rounded-md border border-cyan-500/40 bg-slate-950 p-0.5 text-[10px]">
                    <button
                      type="button"
                      data-testid="learn-mode-focused-btn"
                      onClick={() => setScopeMode('focused')}
                      className={`rounded px-2 py-1 font-medium ${
                        scopeMode === 'focused' ? 'bg-cyan-500/25 text-cyan-100' : 'text-slate-400'
                      }`}
                    >
                      Focused
                    </button>
                    <button
                      type="button"
                      data-testid="learn-mode-broader-btn"
                      onClick={() => setScopeMode('broader')}
                      className={`rounded px-2 py-1 font-medium ${
                        scopeMode === 'broader' ? 'bg-cyan-500/25 text-cyan-100' : 'text-slate-400'
                      }`}
                    >
                      Browse All
                    </button>
                  </div>
                )}
                {selectedContext.meshId && selectedContext.canonicalConceptId && onOpenIn3DModel && (
                  <button
                    type="button"
                    onClick={() => onOpenIn3DModel(selectedContext.canonicalConceptId!)}
                    className="rounded-md border border-slate-700 bg-slate-900 px-2 py-1 text-[10px] font-medium text-slate-200 hover:border-cyan-500/50"
                  >
                    View in 3D
                  </button>
                )}
                {onClearSelectedContext && (
                  <button
                    type="button"
                    onClick={onClearSelectedContext}
                    className="rounded-md border border-slate-700 bg-slate-900 px-2 py-1 text-[10px] text-slate-400 hover:text-slate-200"
                  >
                    Clear
                  </button>
                )}
              </div>
            </div>

            {scopeMode === 'broader' && hasSelectedConcept && (
              <div
                data-testid="learn-broader-mode-banner"
                className="rounded-md border border-amber-500/35 bg-amber-500/10 px-2.5 py-1.5 text-[10px] text-amber-100"
              >
                Broader mode active — showing all anatomical pathways (no longer restricted to{' '}
                <strong>{structureLabel}</strong>).
              </div>
            )}

            {isFocusedActive && (
              <div className="space-y-2 border-t border-cyan-500/20 pt-2">
                {selectedContext.explanation ? (
                  <div
                    data-testid="learn-focused-explanation"
                    className="rounded-lg border border-slate-800 bg-slate-950/80 p-2.5 text-[11px] text-slate-200 leading-relaxed"
                  >
                    <div className="text-[10px] font-semibold uppercase tracking-wider text-cyan-300 mb-1">
                      Structure Explanation ({selectedContext.explanation.preferredName})
                    </div>
                    <p>{selectedContext.explanation.anatomicalDescription}</p>
                  </div>
                ) : (
                  <div
                    data-testid="learn-missing-explanation-notice"
                    className="rounded-lg border border-slate-800 bg-slate-950/70 p-2.5 text-[11px] text-slate-300"
                  >
                    Curated explanation not yet authored for <strong>{structureLabel}</strong>.
                    Unrelated anatomy is not substituted.
                  </div>
                )}

                {/* PR-11D Explicit Parent-Structure Context Card (never labeled as child-specific) */}
                {selectedContext.parentContext && (
                  <div
                    data-testid="learn-parent-context-card"
                    className="rounded-lg border border-indigo-500/40 bg-indigo-500/10 p-2.5 space-y-1.5 text-[11px] text-indigo-100"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-[10px] font-semibold uppercase tracking-wider text-indigo-200">
                        Parent Structure Context: {selectedContext.parentContext.parentDisplayName}
                      </span>
                      {selectedContext.parentContext.parentMeshId &&
                        selectedContext.parentContext.parentMeshStatus === 'mapped' &&
                        onOpenIn3DModel && (
                        <button
                          type="button"
                          data-testid="learn-navigate-parent-btn"
                          onClick={() =>
                            onOpenIn3DModel(
                              selectedContext.parentContext!.parentConceptId,
                              selectedContext.parentContext!.parentMeshId
                            )
                          }
                          className="rounded border border-indigo-400/50 bg-slate-950 px-2 py-0.5 text-[10px] font-semibold text-indigo-100 hover:bg-slate-900"
                        >
                          Select Parent ({selectedContext.parentContext.parentDisplayName}) →
                        </button>
                      )}
                    </div>
                    {selectedContext.parentContext.parentExplanation && (
                      <p className="text-[11px] text-slate-200 leading-relaxed">
                        <span className="text-[10px] text-indigo-300 font-medium">
                          Parent-level overview (not specific to {structureLabel}):{' '}
                        </span>
                        {selectedContext.parentContext.parentExplanation.anatomicalDescription}
                      </p>
                    )}
                  </div>
                )}

                {matchingLessons.length > 0 ? (
                  <div className="space-y-1.5">
                    <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                      Matching Lessons ({matchingLessons.length})
                    </div>
                    {matchingLessons.map(({ pathway, course, module, lesson }) => (
                      <button
                        key={lesson.lessonId}
                        type="button"
                        data-testid={`learn-focused-lesson-${lesson.lessonId}`}
                        onClick={() =>
                          onOpenLesson
                            ? onOpenLesson(pathway, course, module, lesson)
                            : onSelectCourse(pathway, course)
                        }
                        className="flex w-full items-center justify-between gap-2 rounded-lg border border-slate-800 bg-slate-900/90 px-3 py-2 text-left transition hover:border-cyan-500/50"
                      >
                        <div className="min-w-0">
                          <div className="text-xs font-semibold text-slate-100 truncate">
                            {lesson.title}
                          </div>
                          <div className="text-[10px] text-slate-400 truncate">
                            {pathway.title} · {course.title}
                          </div>
                        </div>
                        <span className="text-[10px] font-semibold text-cyan-300 shrink-0">
                          Open →
                        </span>
                      </button>
                    ))}
                  </div>
                ) : (
                  <div
                    data-testid="learn-focused-empty-state"
                    className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-amber-500/30 bg-amber-500/10 p-2.5 text-[11px] text-amber-100"
                  >
                    <span>
                      No curriculum lessons are mapped specifically to{' '}
                      <strong>{structureLabel}</strong> yet.
                    </span>
                    <button
                      type="button"
                      onClick={() => setScopeMode('broader')}
                      className="rounded-md border border-amber-400/50 bg-slate-950 px-2.5 py-1 text-[10px] font-semibold text-amber-100 hover:bg-slate-900"
                    >
                      Browse All Pathways
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>
        )}
        {/* Non-Accreditation Governance Notice */}
        <div
          data-testid="curriculum-disclaimer"
          className="flex items-start gap-2 rounded-lg border border-amber-500/35 bg-amber-500/10 p-2.5 text-[11px] text-amber-100"
        >
          <ShieldAlert className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-300" />
          <span>
            Unaccredited self-study curriculum. Course completion tracks study progress only and does not represent clinical competency or professional certification.
          </span>
        </div>

        {/* Summary Strip */}
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
          <div className="rounded-lg border border-slate-800 bg-slate-900/70 p-2.5">
            <div className="text-[10px] uppercase text-slate-500">Pathways</div>
            <div className="mt-0.5 text-base font-semibold text-cyan-200">
              {curriculum.summary.totalPathways}
            </div>
          </div>
          <div className="rounded-lg border border-slate-800 bg-slate-900/70 p-2.5">
            <div className="text-[10px] uppercase text-slate-500">Lessons Ready</div>
            <div className="mt-0.5 text-base font-semibold text-amber-200">
              {curriculum.summary.lessonsAvailablePendingClinicalReview}
            </div>
            <div className="text-[9px] text-slate-400">Pending clinical review</div>
          </div>
          <div className="rounded-lg border border-slate-800 bg-slate-900/70 p-2.5">
            <div className="text-[10px] uppercase text-slate-500">Not Yet Developed</div>
            <div className="mt-0.5 text-base font-semibold text-slate-300">
              {curriculum.summary.lessonsNotYetDeveloped}
            </div>
          </div>
          <div className="rounded-lg border border-slate-800 bg-slate-900/70 p-2.5">
            <div className="text-[10px] uppercase text-slate-500">Completed</div>
            <div className="mt-0.5 text-base font-semibold text-emerald-300">
              {progress.completedLessonIds.length} / {curriculum.summary.totalLessons}
            </div>
          </div>
        </div>

        {/* Continue Learning Banner */}
        {lastRef && (
          <button
            type="button"
            data-testid="curriculum-continue-btn"
            onClick={() => onContinueLearning(lastRef)}
            className="flex w-full items-center justify-between gap-2 rounded-xl border border-cyan-500/45 bg-cyan-500/15 px-3.5 py-2.5 text-left transition hover:bg-cyan-500/25"
          >
            <div className="flex items-center gap-2">
              <PlayCircle className="h-4 w-4 shrink-0 text-cyan-300" />
              <div>
                <div className="text-xs font-semibold text-cyan-100">Continue Learning</div>
                <div className="text-[10px] text-cyan-200/80">
                  Resume last visited lesson ({lastRef.lessonId})
                </div>
              </div>
            </div>
            <span className="text-[11px] font-medium text-cyan-200">Resume →</span>
          </button>
        )}

        {/* Learning Pathways & Course Cards (Filtered in Focused Mode; Full Catalog in Broader Mode) */}
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
          {(isFocusedActive
            ? matchingCourses
            : curriculum.pathways.flatMap((pw) =>
                pw.courses.map((crs) => ({ pathway: pw, course: crs }))
              )
          ).map(({ pathway: pw, course: crs }) => {
              const allLessons = crs.modules.flatMap((m) => m.lessons);
              const lessonIds = allLessons.map((l) => l.lessonId);
              const cp = computeCourseProgress(lessonIds, progress.completedLessonIds);
              const hasPlanned = allLessons.some((l) => l.contentStatus === 'not_yet_developed');

              return (
                <button
                  key={crs.courseId}
                  type="button"
                  data-testid={`course-card-${crs.courseId}`}
                  onClick={() => onSelectCourse(pw, crs)}
                  className="flex flex-col justify-between rounded-xl border border-slate-800 bg-slate-900/70 p-3.5 text-left transition hover:border-cyan-500/50 hover:bg-slate-900"
                >
                  <div>
                    <div className="flex flex-wrap items-center justify-between gap-1.5">
                      <span className="text-[10px] font-semibold uppercase tracking-wider text-cyan-300">
                        {pw.title}
                      </span>
                      <span className="rounded-full border border-amber-500/35 bg-amber-500/10 px-2 py-0.5 text-[9px] text-amber-200">
                        {hasPlanned ? 'Partial · Pending review' : 'Available · Pending review'}
                      </span>
                    </div>
                    <h3 className="mt-1 text-sm font-semibold text-slate-100">{crs.title}</h3>
                    <p className="mt-1 text-[11px] leading-relaxed text-slate-400">
                      {crs.description}
                    </p>
                  </div>

                  <div className="mt-3 space-y-2 border-t border-slate-800/80 pt-2.5">
                    <div className="flex flex-wrap items-center gap-3 text-[10px] text-slate-400">
                      <span className="inline-flex items-center gap-1">
                        <Layers className="h-3 w-3" /> {crs.modules.length} module
                        {crs.modules.length === 1 ? '' : 's'}
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <BookOpen className="h-3 w-3" /> {allLessons.length} lesson
                        {allLessons.length === 1 ? '' : 's'}
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <Clock className="h-3 w-3" /> ~{crs.estimatedDurationMinutes} min
                      </span>
                    </div>

                    <div className="space-y-1">
                      <div className="flex items-center justify-between text-[10px]">
                        <span className="text-slate-400">Progress</span>
                        <span className="font-mono text-slate-200">
                          {cp.completed}/{cp.total} ({cp.percent}%)
                        </span>
                      </div>
                      <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-800">
                        <div
                          className="h-full rounded-full bg-cyan-400 transition-all"
                          style={{ width: `${cp.percent}%` }}
                        />
                      </div>
                    </div>
                  </div>
                </button>
              );
            })}
        </div>
      </div>
    );
  }
);

AnatomyCurriculumDashboard.displayName = 'AnatomyCurriculumDashboard';
