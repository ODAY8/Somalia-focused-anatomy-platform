import React from 'react';
import { BookOpen, Clock, Layers, PlayCircle, ShieldAlert } from 'lucide-react';
import type {
  AnatomyCurriculumDatabase,
  CurriculumCourse,
  LearningPathway,
} from '../types/anatomyCurriculum';
import {
  computeCourseProgress,
  type AnatomyLearningProgress,
  type LastVisitedLessonRef,
} from '../utils/anatomyLearningProgress';

interface AnatomyCurriculumDashboardProps {
  curriculum: AnatomyCurriculumDatabase;
  progress: AnatomyLearningProgress;
  onSelectCourse: (pathway: LearningPathway, course: CurriculumCourse) => void;
  onContinueLearning: (ref: LastVisitedLessonRef) => void;
}

export const AnatomyCurriculumDashboard: React.FC<AnatomyCurriculumDashboardProps> = React.memo(
  ({ curriculum, progress, onSelectCourse, onContinueLearning }) => {
    const lastRef = progress.lastVisitedLesson;

    return (
      <div data-testid="curriculum-dashboard" className="space-y-4 text-xs">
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

        {/* Learning Pathways & Course Cards */}
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
          {curriculum.pathways.map((pw) =>
            pw.courses.map((crs) => {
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
            })
          )}
        </div>
      </div>
    );
  }
);

AnatomyCurriculumDashboard.displayName = 'AnatomyCurriculumDashboard';
