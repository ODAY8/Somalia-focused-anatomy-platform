import React, { useState } from 'react';
import {
  ArrowLeft,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Circle,
  Clock,
  GraduationCap,
} from 'lucide-react';
import type {
  CurriculumCourse,
  CurriculumLesson,
  CurriculumModule,
  LearningPathway,
} from '../types/anatomyCurriculum';
import {
  computeCourseProgress,
  type AnatomyLearningProgress,
} from '../utils/anatomyLearningProgress';

interface AnatomyCourseDetailProps {
  pathway: LearningPathway;
  course: CurriculumCourse;
  progress: AnatomyLearningProgress;
  onBack: () => void;
  onOpenLesson: (mod: CurriculumModule, lesson: CurriculumLesson) => void;
  onStartCourseAssessment: () => void;
}

export const AnatomyCourseDetail: React.FC<AnatomyCourseDetailProps> = React.memo(
  ({
    pathway,
    course,
    progress,
    onBack,
    onOpenLesson,
    onStartCourseAssessment,
  }) => {
    const [collapsedMods, setCollapsedMods] = useState<Set<string>>(() => new Set());
    const allLessons = course.modules.flatMap((m) => m.lessons);
    const cp = computeCourseProgress(
      allLessons.map((l) => l.lessonId),
      progress.completedLessonIds
    );
    const completedSet = new Set(progress.completedLessonIds);

    const toggleMod = (mid: string) => {
      setCollapsedMods((prev) => {
        const next = new Set(prev);
        if (next.has(mid)) next.delete(mid);
        else next.add(mid);
        return next;
      });
    };

    return (
      <div data-testid="curriculum-course-detail" className="space-y-4 text-xs">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-1.5 text-[11px] font-medium text-cyan-300 hover:underline"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          All Learning Pathways
        </button>

        {/* Course Overview */}
        <div className="rounded-xl border border-slate-800 bg-slate-900/70 p-4 space-y-3">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div>
              <div className="text-[10px] font-semibold uppercase tracking-wider text-cyan-300">
                {pathway.title}
              </div>
              <h2 className="mt-0.5 text-base font-semibold text-slate-50">{course.title}</h2>
            </div>
            <span className="rounded-full border border-slate-700 bg-slate-950 px-2.5 py-0.5 text-[10px] capitalize text-slate-300">
              {course.difficulty} · ~{course.estimatedDurationMinutes} min
            </span>
          </div>

          <p className="text-xs leading-relaxed text-slate-300">{course.description}</p>

          <div>
            <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
              Learning Objectives
            </div>
            <ul className="mt-1 list-disc space-y-1 pl-4 text-[11px] text-slate-300">
              {course.learningObjectives.map((obj, idx) => (
                <li key={idx}>{obj}</li>
              ))}
            </ul>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-800 pt-2.5">
            <div className="text-[11px] text-slate-300">
              Course progress: <strong>{cp.completed}/{cp.total}</strong> lessons ({cp.percent}%)
            </div>
            <button
              type="button"
              data-testid="course-take-assessment-btn"
              onClick={onStartCourseAssessment}
              className="inline-flex items-center gap-1.5 rounded-lg border border-cyan-500/45 bg-cyan-500/15 px-3 py-1.5 text-[11px] font-medium text-cyan-100 hover:bg-cyan-500/25"
            >
              <GraduationCap className="h-3.5 w-3.5" />
              Take Practice Assessment
            </button>
          </div>
        </div>

        {/* Modules & Lessons */}
        <div className="space-y-2.5">
          {course.modules.map((mod) => {
            const isCollapsed = collapsedMods.has(mod.moduleId);
            return (
              <div
                key={mod.moduleId}
                className="overflow-hidden rounded-xl border border-slate-800 bg-slate-900/60"
              >
                <button
                  type="button"
                  onClick={() => toggleMod(mod.moduleId)}
                  className="flex w-full items-center justify-between gap-2 px-3.5 py-2.5 text-left hover:bg-slate-800/60"
                >
                  <div>
                    <div className="text-xs font-semibold text-slate-100">{mod.title}</div>
                    <div className="text-[10px] text-slate-400">{mod.description}</div>
                  </div>
                  {isCollapsed ? (
                    <ChevronDown className="h-4 w-4 shrink-0 text-slate-400" />
                  ) : (
                    <ChevronUp className="h-4 w-4 shrink-0 text-slate-400" />
                  )}
                </button>

                {!isCollapsed && (
                  <div className="divide-y divide-slate-800/80 border-t border-slate-800/80">
                    {mod.lessons.map((les) => {
                      const done = completedSet.has(les.lessonId);
                      return (
                        <button
                          key={les.lessonId}
                          type="button"
                          data-testid={`lesson-item-${les.lessonId}`}
                          onClick={() => onOpenLesson(mod, les)}
                          className="flex w-full items-center justify-between gap-3 px-3.5 py-2.5 text-left transition hover:bg-slate-800/50"
                        >
                          <div className="flex items-start gap-2.5 min-w-0">
                            {done ? (
                              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" />
                            ) : (
                              <Circle className="mt-0.5 h-4 w-4 shrink-0 text-slate-600" />
                            )}
                            <div className="min-w-0">
                              <div className="truncate text-xs font-medium text-slate-100">
                                {les.title}
                              </div>
                              <div className="mt-0.5 flex flex-wrap items-center gap-2 text-[10px] text-slate-400">
                                <span className="inline-flex items-center gap-0.5">
                                  <Clock className="h-2.5 w-2.5" /> {les.estimatedDurationMinutes}m
                                </span>
                                <span>{les.canonicalConceptIds.length} structures</span>
                                {les.prerequisites.length > 0 && (
                                  <span>Prereq: {les.prerequisites.join(', ')}</span>
                                )}
                              </div>
                            </div>
                          </div>

                          <span
                            className={`shrink-0 rounded-full border px-2 py-0.5 text-[9px] font-medium ${
                              les.contentStatus === 'not_yet_developed'
                                ? 'border-slate-700 bg-slate-800 text-slate-400'
                                : 'border-amber-500/35 bg-amber-500/10 text-amber-200'
                            }`}
                          >
                            {les.contentStatus === 'not_yet_developed'
                              ? 'Not yet developed'
                              : 'Pending review'}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    );
  }
);

AnatomyCourseDetail.displayName = 'AnatomyCourseDetail';
