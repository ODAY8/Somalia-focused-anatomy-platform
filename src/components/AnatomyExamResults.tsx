import React from 'react';
import {
  AlertTriangle,
  Award,
  BookOpen,
  CheckCircle2,
  Clock,
  RotateCcw,
  XCircle,
} from 'lucide-react';
import type {
  AnatomyAssessmentQuestion,
  ExamScoreBreakdown,
} from '../types/anatomyAssessment';

interface AnatomyExamResultsProps {
  questions: AnatomyAssessmentQuestion[];
  answers: Record<string, string>;
  score: ExamScoreBreakdown;
  onInspectStructure: (canonicalConceptId: string) => void;
  onReattemptExam: () => void;
  onClose: () => void;
}

function formatDuration(seconds: number): string {
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return `${m}m ${String(s).padStart(2, '0')}s`;
}

export const AnatomyExamResults: React.FC<AnatomyExamResultsProps> = React.memo(
  ({
    questions,
    answers,
    score,
    onInspectStructure,
    onReattemptExam,
    onClose,
  }) => {
    const missedQuestions = questions.filter((q) =>
      score.missedQuestionIds.includes(q.questionId)
    );

    return (
      <div data-testid="anatomy-exam-results" className="space-y-4 text-xs">
        {/* Mandatory Practice Disclaimer */}
        <div
          data-testid="exam-practice-disclaimer"
          className="flex items-start gap-2 rounded-lg border border-amber-500/35 bg-amber-500/10 p-2.5 text-[11px] text-amber-100"
        >
          <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-300" />
          <span>
            This result reflects practice performance only. It does not certify medical or clinical competency.
          </span>
        </div>

        {/* Score Summary Grid */}
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
          <div className="rounded-lg border border-cyan-500/35 bg-cyan-500/10 p-2.5">
            <div className="flex items-center gap-1 text-[10px] uppercase text-cyan-300">
              <Award className="h-3 w-3" /> Score
            </div>
            <div data-testid="exam-score-percent" className="mt-0.5 text-lg font-semibold text-cyan-100">
              {score.scorePercent}%
            </div>
            <div className="text-[10px] text-cyan-200/80">
              {score.correctCount} / {score.totalQuestions} correct
            </div>
          </div>

          <div className="rounded-lg border border-slate-800 bg-slate-900/70 p-2.5">
            <div className="text-[10px] uppercase text-slate-400">Breakdown</div>
            <div className="mt-0.5 space-y-0.5 text-[11px]">
              <div className="text-emerald-300">Correct: {score.correctCount}</div>
              <div className="text-rose-300">Incorrect: {score.incorrectCount}</div>
              <div className="text-slate-400">Unanswered: {score.unansweredCount}</div>
            </div>
          </div>

          <div className="col-span-2 rounded-lg border border-slate-800 bg-slate-900/70 p-2.5 sm:col-span-1">
            <div className="flex items-center gap-1 text-[10px] uppercase text-slate-400">
              <Clock className="h-3 w-3" /> Time Taken
            </div>
            <div className="mt-1 text-sm font-semibold text-slate-100">
              {formatDuration(score.timeTakenSeconds)}
            </div>
            <div className="text-[10px] text-slate-500">Review status: Unvalidated practice</div>
          </div>
        </div>

        {/* Performance by Anatomical System */}
        <div className="rounded-lg border border-slate-800 bg-slate-900/60 p-3 space-y-1.5">
          <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
            Performance by Anatomical System
          </div>
          <div className="divide-y divide-slate-800/70">
            {Object.entries(score.bySystem).map(([sys, st]) => (
              <div key={sys} className="flex items-center justify-between py-1 text-[11px]">
                <span className="capitalize text-slate-200">{sys}</span>
                <span className="font-mono text-slate-300">
                  {st.correct}/{st.total} correct
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* Mistake Review & Further Study */}
        <div data-testid="exam-mistake-review" className="space-y-2">
          <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
            Mistake Review &amp; Further Study ({missedQuestions.length})
          </div>
          {missedQuestions.length === 0 ? (
            <div className="flex items-center gap-2 rounded-lg border border-emerald-500/35 bg-emerald-500/10 p-3 text-xs text-emerald-200">
              <CheckCircle2 className="h-4 w-4 shrink-0" />
              All questions answered correctly in this practice session.
            </div>
          ) : (
            <div className="space-y-2">
              {missedQuestions.map((q) => {
                const userAnsId = answers[q.questionId];
                const userAns = q.answerOptions.find((o) => o.id === userAnsId)?.label ?? 'Unanswered';
                const correctAns =
                  q.answerOptions.find((o) => o.id === q.correctAnswerId)?.label ?? '';

                return (
                  <div
                    key={q.questionId}
                    data-testid={`mistake-item-${q.questionId}`}
                    className="rounded-lg border border-slate-800 bg-slate-900/70 p-3 space-y-1.5"
                  >
                    <div className="flex items-start gap-1.5 font-medium text-slate-100">
                      <XCircle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-rose-400" />
                      <span>{q.questionText}</span>
                    </div>
                    <div className="text-[11px] text-rose-300">Your answer: {userAns}</div>
                    <div className="text-[11px] text-emerald-300">Correct answer: {correctAns}</div>
                    <p className="text-[11px] leading-relaxed text-slate-300">{q.explanation}</p>
                    <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                      <span className="font-mono text-[10px] text-slate-500">
                        Sources: {q.sourceReferences.join(', ')}
                      </span>
                      <button
                        type="button"
                        data-testid={`inspect-3d-${q.questionId}`}
                        onClick={() => onInspectStructure(q.canonicalConceptId)}
                        className="inline-flex items-center gap-1 rounded-md border border-cyan-500/40 bg-cyan-500/15 px-2 py-1 text-[11px] font-medium text-cyan-200 hover:bg-cyan-500/25"
                      >
                        <BookOpen className="h-3 w-3" />
                        Inspect in 3D Model
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Actions */}
        <div className="flex flex-wrap items-center gap-2 border-t border-slate-800 pt-3">
          <button
            type="button"
            data-testid="exam-reattempt-btn"
            onClick={onReattemptExam}
            className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg border border-cyan-500/50 bg-cyan-500/20 px-3 py-1.5 text-xs font-medium text-cyan-100 hover:bg-cyan-500/30"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            New Practice Exam
          </button>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-slate-700 bg-slate-900 px-3 py-1.5 text-xs font-medium text-slate-200 hover:bg-slate-800"
          >
            Return to Viewer
          </button>
        </div>
      </div>
    );
  }
);

AnatomyExamResults.displayName = 'AnatomyExamResults';
