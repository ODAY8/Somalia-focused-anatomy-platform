import React from 'react';
import { AlertTriangle, CheckCircle2, Clock, RotateCcw, XCircle } from 'lucide-react';
import type {
  StructuredAssessmentBreakdown,
  StructuredAssessmentDefinition,
  UnifiedQuestionRecord,
} from '../types/anatomyAssessment';

interface AnatomyAssessmentResultsProps {
  assessment: StructuredAssessmentDefinition;
  questions: UnifiedQuestionRecord[];
  responses: Record<string, string>;
  breakdown: StructuredAssessmentBreakdown;
  onRestartPractice: () => void;
  onBackToCentre: () => void;
}

export const AnatomyAssessmentResults: React.FC<AnatomyAssessmentResultsProps> = React.memo(
  ({ assessment, questions, responses, breakdown, onRestartPractice, onBackToCentre }) => {
    const missedQuestions = questions.filter((q) => breakdown.missedQuestionIds.includes(q.questionId));

    return (
      <div
        data-testid="anatomy-assessment-results"
        className="space-y-3 text-xs text-slate-200"
      >
        <div className="rounded-md border border-amber-500/30 bg-amber-500/10 p-2 text-[10px] text-amber-100 flex items-start gap-1.5">
          <AlertTriangle className="h-3.5 w-3.5 text-amber-400 shrink-0 mt-0.5" />
          <span>
            <strong>Educational self-assessment result only.</strong> Does not certify clinical
            competency or professional medical qualification.
          </span>
        </div>

        {/* Summary KPI Grid */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
          <div className="rounded-lg border border-slate-800 bg-slate-900/80 p-2.5 text-center">
            <div className="text-[10px] text-slate-400">Accuracy</div>
            <div className="text-lg font-bold text-cyan-300" data-testid="asmt-result-accuracy">
              {breakdown.accuracyPercent}%
            </div>
          </div>
          <div className="rounded-lg border border-slate-800 bg-slate-900/80 p-2.5 text-center">
            <div className="text-[10px] text-slate-400">Correct</div>
            <div className="text-lg font-bold text-emerald-300">
              {breakdown.correctCount}/{breakdown.totalQuestions}
            </div>
          </div>
          <div className="rounded-lg border border-slate-800 bg-slate-900/80 p-2.5 text-center">
            <div className="text-[10px] text-slate-400">Incorrect / Unanswered</div>
            <div className="text-lg font-bold text-rose-300">
              {breakdown.incorrectCount} / {breakdown.unansweredCount}
            </div>
          </div>
          <div className="rounded-lg border border-slate-800 bg-slate-900/80 p-2.5 text-center">
            <div className="text-[10px] text-slate-400 inline-flex items-center gap-1">
              <Clock className="h-3 w-3" /> Time
            </div>
            <div className="text-lg font-bold text-slate-200">{breakdown.timeSpentSeconds}s</div>
          </div>
        </div>

        {/* Performance by Anatomical System */}
        <div className="rounded-lg border border-slate-800 bg-slate-900/70 p-2.5 space-y-1.5">
          <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
            Performance by Anatomical System
          </div>
          {Object.entries(breakdown.bySystem).map(([sys, s]) => {
            const pct = s.total > 0 ? Math.round((s.correct / s.total) * 100) : 0;
            return (
              <div key={sys} className="space-y-0.5">
                <div className="flex justify-between text-[10px]">
                  <span className="capitalize text-slate-200">{sys}</span>
                  <span className="text-slate-400">
                    {s.correct}/{s.total} ({pct}%)
                  </span>
                </div>
                <div className="h-1.5 rounded-full bg-slate-800 overflow-hidden">
                  <div className="h-full bg-cyan-400" style={{ width: `${pct}%` }} />
                </div>
              </div>
            );
          })}
        </div>

        {/* Performance by Question Type */}
        <div className="rounded-lg border border-slate-800 bg-slate-900/70 p-2.5 space-y-1.5">
          <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
            Performance by Question Type
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
            {Object.entries(breakdown.byQuestionType).map(([qt, s]) => (
              <div
                key={qt}
                className="flex items-center justify-between rounded border border-slate-800 bg-slate-950/70 px-2 py-1 text-[10px]"
              >
                <span className="capitalize text-slate-300">{qt.replace('_', ' ')}</span>
                <span className="font-semibold text-cyan-200">
                  {s.correct}/{s.total}
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* Topics Needing Revision */}
        {breakdown.topicsNeedingRevision.length > 0 && (
          <div className="rounded-lg border border-amber-500/30 bg-amber-500/10 p-2.5 text-[11px] text-amber-100">
            <strong>Topics recommended for revision:</strong>{' '}
            {breakdown.topicsNeedingRevision.join(', ')}
          </div>
        )}

        {/* Incorrect / Unanswered Review */}
        {missedQuestions.length > 0 ? (
          <div className="space-y-2">
            <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
              Review Incorrect &amp; Unanswered Questions ({missedQuestions.length})
            </div>
            {missedQuestions.map((q) => {
              const userAns = responses[q.questionId];
              const correctLabel =
                q.answerOptions.find((o) => o.id === q.correctAnswer)?.label ?? q.correctAnswer;
              return (
                <div
                  key={q.questionId}
                  className="rounded-lg border border-rose-500/30 bg-slate-900/80 p-2.5 space-y-1 text-[11px]"
                >
                  <div className="flex items-start gap-1.5 font-medium text-slate-100">
                    <XCircle className="h-3.5 w-3.5 text-rose-400 shrink-0 mt-0.5" />
                    <span>{q.questionText}</span>
                  </div>
                  <div className="text-[10px] text-slate-400">
                    Your answer:{' '}
                    <span className="text-rose-300">{userAns ? userAns.toUpperCase() : 'Unanswered'}</span>{' '}
                    · Correct: <span className="text-emerald-300">{correctLabel}</span>
                  </div>
                  <p className="text-[10px] text-slate-300 leading-relaxed">{q.explanation}</p>
                </div>
              );
            })}
          </div>
        ) : (
          <div className="rounded-lg border border-emerald-500/40 bg-emerald-500/10 p-2.5 flex items-center gap-1.5 text-emerald-100 text-[11px]">
            <CheckCircle2 className="h-4 w-4 text-emerald-400" />
            All questions in {assessment.title} were answered accurately.
          </div>
        )}

        <div className="flex items-center justify-between gap-2 pt-1">
          <button
            type="button"
            data-testid="asmt-results-back-btn"
            onClick={onBackToCentre}
            className="rounded border border-slate-700 bg-slate-950 px-3 py-1.5 text-[11px] text-slate-200 hover:border-slate-600"
          >
            Back to Assessment Centre
          </button>
          <button
            type="button"
            data-testid="asmt-results-restart-btn"
            onClick={onRestartPractice}
            className="inline-flex items-center gap-1 rounded border border-cyan-500/50 bg-cyan-500/20 px-3 py-1.5 text-[11px] font-semibold text-cyan-100 hover:bg-cyan-500/30"
          >
            <RotateCcw className="h-3.5 w-3.5" /> Restart Practice
          </button>
        </div>
      </div>
    );
  }
);

AnatomyAssessmentResults.displayName = 'AnatomyAssessmentResults';
