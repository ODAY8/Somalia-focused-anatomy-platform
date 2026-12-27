import React from 'react';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Box,
  Brain,
  CheckSquare,
  Square,
} from 'lucide-react';
import type { Gender } from '../types/anatomy';
import type { AnatomyExplanationRecord } from '../types/anatomyExplanation';
import type {
  CurriculumCourse,
  CurriculumLesson,
  CurriculumModule,
} from '../types/anatomyCurriculum';
import {
  AnatomyKnowledgeCheck,
  type AnatomyKnowledgeCheckQuestion,
} from './AnatomyKnowledgeCheck';
import type { AnatomyLearningProgress } from '../utils/anatomyLearningProgress';

interface AnatomyLessonViewProps {
  course: CurriculumCourse;
  module: CurriculumModule;
  lesson: CurriculumLesson;
  gender: Gender;
  availableCanonicalIdsForGender: Set<string>;
  explanationsMap: Record<string, AnatomyExplanationRecord>;
  questionsById: Record<string, AnatomyKnowledgeCheckQuestion>;
  progress: AnatomyLearningProgress;
  prevLesson: { mod: CurriculumModule; lesson: CurriculumLesson } | null;
  nextLesson: { mod: CurriculumModule; lesson: CurriculumLesson } | null;
  onBackToCourse: () => void;
  onSelectLesson: (mod: CurriculumModule, lesson: CurriculumLesson) => void;
  onOpenIn3DModel: (canonicalConceptId: string) => void;
  onStartLessonRevision?: (conceptIds: string[]) => void;
  onToggleLessonCompleted: (lessonId: string) => void;
  onRecordAttempt: (questionId: string, isCorrect: boolean) => void;
}

export const AnatomyLessonView: React.FC<AnatomyLessonViewProps> = React.memo(
  ({
    course,
    module,
    lesson,
    gender,
    availableCanonicalIdsForGender,
    explanationsMap,
    questionsById,
    progress,
    prevLesson,
    nextLesson,
    onBackToCourse,
    onSelectLesson,
    onOpenIn3DModel,
    onStartLessonRevision,
    onToggleLessonCompleted,
    onRecordAttempt,
  }) => {
    const isCompleted = progress.completedLessonIds.includes(lesson.lessonId);
    const linkedExplanations = lesson.explanationReferences
      .map((cid) => explanationsMap[cid])
      .filter((r): r is AnatomyExplanationRecord => Boolean(r));
    const linkedQuestions = lesson.knowledgeCheckIds
      .map((qid) => questionsById[qid])
      .filter((q): q is AnatomyKnowledgeCheckQuestion => Boolean(q));

    return (
      <div data-testid="curriculum-lesson-view" data-lesson-id={lesson.lessonId} className="space-y-4 text-xs">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <button
            type="button"
            onClick={onBackToCourse}
            className="inline-flex items-center gap-1.5 text-[11px] font-medium text-cyan-300 hover:underline"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Back to {course.title}
          </button>

          <div className="flex flex-wrap items-center gap-1.5">
            {onStartLessonRevision && linkedExplanations.length > 0 && (
              <button
                type="button"
                data-testid="lesson-practice-revision-btn"
                onClick={() =>
                  onStartLessonRevision(linkedExplanations.map((e) => e.canonicalConceptId))
                }
                className="inline-flex items-center gap-1.5 rounded-lg border border-cyan-500/45 bg-cyan-500/15 px-2.5 py-1 text-[11px] font-medium text-cyan-100 hover:bg-cyan-500/25"
              >
                <Brain className="h-3.5 w-3.5" />
                Practice Revision
              </button>
            )}
            <button
              type="button"
              data-testid="lesson-complete-toggle"
              onClick={() => onToggleLessonCompleted(lesson.lessonId)}
              className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-[11px] font-medium transition ${
                isCompleted
                  ? 'border-emerald-500/45 bg-emerald-500/15 text-emerald-200'
                  : 'border-slate-700 bg-slate-900 text-slate-200 hover:border-cyan-500/50'
              }`}
            >
              {isCompleted ? <CheckSquare className="h-3.5 w-3.5" /> : <Square className="h-3.5 w-3.5" />}
              {isCompleted ? 'Lesson Completed' : 'Mark Lesson Complete'}
            </button>
          </div>
        </div>

        {/* Lesson Header */}
        <div className="rounded-xl border border-slate-800 bg-slate-900/70 p-4 space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-[10px] font-semibold uppercase tracking-wider text-cyan-300">
              {module.title}
            </span>
            <span className="rounded-full border border-amber-500/35 bg-amber-500/10 px-2 py-0.5 text-[9px] text-amber-200">
              {lesson.contentStatus === 'not_yet_developed'
                ? 'Content not yet developed'
                : 'Content available · Pending clinical review'}
            </span>
          </div>
          <h2 className="text-base font-semibold text-slate-50">{lesson.title}</h2>
          <p className="text-xs leading-relaxed text-slate-300">{lesson.description}</p>

          <div>
            <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
              Learning Objectives
            </div>
            <ul className="mt-1 list-disc space-y-1 pl-4 text-[11px] text-slate-300">
              {lesson.learningObjectives.map((obj, i) => (
                <li key={i}>{obj}</li>
              ))}
            </ul>
          </div>
        </div>

        {/* Linked Anatomical Structures & 3D Exploration (Strict Gender Availability Check) */}
        <div className="rounded-xl border border-slate-800 bg-slate-900/60 p-3.5 space-y-2">
          <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
            Linked Anatomical Structures ({lesson.canonicalConceptIds.length})
          </div>
          <div className="space-y-1.5">
            {lesson.canonicalConceptIds.map((cid) => {
              const exp = explanationsMap[cid];
              const label = exp?.preferredName ?? cid.split(':').slice(1).join(' ').replace(/_/g, ' ');
              const inCurrentGender = availableCanonicalIdsForGender.has(cid);
              return (
                <div
                  key={cid}
                  className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-slate-800 bg-slate-950/60 px-3 py-2"
                >
                  <div>
                    <div className="font-medium capitalize text-slate-100">{label}</div>
                    <div className="font-mono text-[10px] text-slate-500">{cid}</div>
                  </div>
                  {inCurrentGender ? (
                    <button
                      type="button"
                      data-testid={`open-3d-${cid}`}
                      onClick={() => onOpenIn3DModel(cid)}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-cyan-500/45 bg-cyan-500/15 px-2.5 py-1 text-[11px] font-medium text-cyan-100 hover:bg-cyan-500/25"
                    >
                      <Box className="h-3 w-3" />
                      Open in 3D Model
                    </button>
                  ) : (
                    <span
                      data-testid={`unavailable-gender-${cid}`}
                      className="inline-flex items-center gap-1 rounded-md border border-amber-500/35 bg-amber-500/10 px-2 py-1 text-[10px] text-amber-200"
                    >
                      <AlertCircle className="h-3 w-3 shrink-0" />
                      Not available in {gender} 3D model
                    </span>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        {/* Referenced Educational Content (Never Duplicated — Pulled Live from anatomy_explanations.json) */}
        {lesson.contentStatus === 'not_yet_developed' || linkedExplanations.length === 0 ? (
          <div
            data-testid="lesson-not-developed-notice"
            className="rounded-xl border border-slate-800 bg-slate-900/60 p-4 text-xs italic text-slate-300"
          >
            Structured educational explanations for this lesson have not yet been developed. You may still explore available 3D structures above.
          </div>
        ) : (
          <div className="space-y-2.5">
            <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
              Referenced Educational Summaries ({linkedExplanations.length})
            </div>
            {linkedExplanations.map((exp) => (
              <div
                key={exp.canonicalConceptId}
                className="rounded-xl border border-slate-800 bg-slate-900/60 p-3.5 space-y-1.5"
              >
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-xs font-semibold text-slate-100">{exp.preferredName}</h3>
                  <span className="rounded-full border border-amber-500/30 bg-amber-500/10 px-2 py-0.5 text-[9px] text-amber-200">
                    Clinical: {exp.clinicalReviewStatus.replace(/_/g, ' ')}
                  </span>
                </div>
                <p className="text-[11px] leading-relaxed text-slate-300">{exp.anatomicalDescription}</p>
                <p className="text-[11px] leading-relaxed text-slate-400">
                  <strong className="text-slate-300">Function: </strong>
                  {exp.primaryFunction}
                </p>
              </div>
            ))}
          </div>
        )}

        {/* Linked Knowledge Checks */}
        {linkedQuestions.length > 0 && (
          <div className="space-y-2.5">
            <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
              Lesson Knowledge Checks ({linkedQuestions.length})
            </div>
            {linkedQuestions.map((q) => (
              <AnatomyKnowledgeCheck
                key={q.questionId}
                question={q}
                attemptRecord={progress.attemptsByQuestionId[q.questionId]}
                onRecordAttempt={onRecordAttempt}
              />
            ))}
          </div>
        )}

        {/* Previous / Next Lesson Navigation */}
        <div className="flex items-center justify-between gap-2 border-t border-slate-800 pt-3">
          {prevLesson ? (
            <button
              type="button"
              onClick={() => onSelectLesson(prevLesson.mod, prevLesson.lesson)}
              className="inline-flex items-center gap-1 rounded-lg border border-slate-700 bg-slate-900 px-3 py-1.5 text-[11px] text-slate-200 hover:border-cyan-500/50"
            >
              <ArrowLeft className="h-3 w-3" /> Previous Lesson
            </button>
          ) : (
            <span />
          )}
          {nextLesson && (
            <button
              type="button"
              data-testid="lesson-next-btn"
              onClick={() => onSelectLesson(nextLesson.mod, nextLesson.lesson)}
              className="inline-flex items-center gap-1 rounded-lg border border-cyan-500/45 bg-cyan-500/15 px-3 py-1.5 text-[11px] font-medium text-cyan-100 hover:bg-cyan-500/25"
            >
              Next Lesson <ArrowRight className="h-3 w-3" />
            </button>
          )}
        </div>
      </div>
    );
  }
);

AnatomyLessonView.displayName = 'AnatomyLessonView';
