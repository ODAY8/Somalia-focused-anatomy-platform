import React, { useEffect, useRef, useState } from 'react';
import { ArrowLeft, CheckSquare, ChevronLeft, ChevronRight, Clock, Flag, Send } from 'lucide-react';
import type {
  StructuredAssessmentAttemptRecord,
  StructuredAssessmentBreakdown,
  StructuredAssessmentDefinition,
  UnifiedQuestionRecord,
} from '../types/anatomyAssessment';
import { evaluateStructuredAssessment } from '../utils/anatomyAssessmentEngine';
import { AnatomyAssessmentResults } from './AnatomyAssessmentResults';

interface AnatomyAssessmentWorkspaceProps {
  assessment: StructuredAssessmentDefinition;
  questions: UnifiedQuestionRecord[];
  onCompleted: (attempt: StructuredAssessmentAttemptRecord) => void;
  onBackToCentre: () => void;
}

export const AnatomyAssessmentWorkspace: React.FC<AnatomyAssessmentWorkspaceProps> = React.memo(
  ({ assessment, questions, onCompleted, onBackToCentre }) => {
    const [qIndex, setQIndex] = useState<number>(0);
    const [responses, setResponses] = useState<Record<string, string>>({});
    const [flaggedIds, setFlaggedIds] = useState<string[]>([]);
    const [showFlaggedOnly, setShowFlaggedOnly] = useState<boolean>(false);
    const [timerEnabled, setTimerEnabled] = useState<boolean>(false);
    const [elapsedSeconds, setElapsedSeconds] = useState<number>(0);
    const [breakdown, setBreakdown] = useState<StructuredAssessmentBreakdown | null>(null);
    const startedAtRef = useRef<number>(Date.now());

    useEffect(() => {
      if (!timerEnabled || breakdown) return;
      const timer = window.setInterval(() => {
        setElapsedSeconds((s) => s + 1);
      }, 1000);
      return () => window.clearInterval(timer);
    }, [timerEnabled, breakdown]);

    const visibleQuestions = showFlaggedOnly
      ? questions.filter((q) => flaggedIds.includes(q.questionId))
      : questions;
    const activeQuestion = visibleQuestions[qIndex] ?? visibleQuestions[0] ?? null;

    const toggleFlag = (qid: string) => {
      setFlaggedIds((prev) =>
        prev.includes(qid) ? prev.filter((id) => id !== qid) : [...prev, qid]
      );
    };

    const handleSubmit = () => {
      const totalElapsed = timerEnabled
        ? elapsedSeconds
        : Math.max(1, Math.round((Date.now() - startedAtRef.current) / 1000));
      const result = evaluateStructuredAssessment(
        assessment,
        questions,
        responses,
        flaggedIds,
        totalElapsed
      );
      setBreakdown(result);
      onCompleted({
        attemptId: `att_${assessment.assessmentId}_${Date.now()}`,
        assessmentId: assessment.assessmentId,
        assessmentTitle: assessment.title,
        assessmentType: assessment.assessmentType,
        anatomicalSystem: assessment.anatomicalSystem,
        completedAt: new Date().toISOString(),
        totalQuestions: result.totalQuestions,
        correctCount: result.correctCount,
        incorrectCount: result.incorrectCount,
        unansweredCount: result.unansweredCount,
        accuracyPercent: result.accuracyPercent,
        timeSpentSeconds: result.timeSpentSeconds,
        responses,
        flaggedQuestionIds: result.flaggedQuestionIds,
        bySystem: result.bySystem,
        byQuestionType: result.byQuestionType,
      });
    };

    const handleRestart = () => {
      setQIndex(0);
      setResponses({});
      setFlaggedIds([]);
      setShowFlaggedOnly(false);
      setElapsedSeconds(0);
      setBreakdown(null);
      startedAtRef.current = Date.now();
    };

    if (breakdown) {
      return (
        <AnatomyAssessmentResults
          assessment={assessment}
          questions={questions}
          responses={responses}
          breakdown={breakdown}
          onRestartPractice={handleRestart}
          onBackToCentre={onBackToCentre}
        />
      );
    }

    if (!activeQuestion) {
      return (
        <div className="p-3 text-xs text-slate-400 space-y-2">
          <p>No flagged questions to review.</p>
          <button
            type="button"
            onClick={() => {
              setShowFlaggedOnly(false);
              setQIndex(0);
            }}
            className="rounded border border-slate-700 bg-slate-900 px-2.5 py-1 text-cyan-200"
          >
            Show All Questions
          </button>
        </div>
      );
    }

    const chosen = responses[activeQuestion.questionId] ?? null;
    const isFlagged = flaggedIds.includes(activeQuestion.questionId);
    const answeredCount = Object.keys(responses).length;

    return (
      <div
        data-testid="anatomy-assessment-workspace"
        data-assessment-id={assessment.assessmentId}
        className="space-y-3 text-xs text-slate-200"
      >
        {/* Top Bar */}
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-slate-800 bg-slate-900/80 p-2.5">
          <div className="flex items-center gap-2 min-w-0">
            <button
              type="button"
              data-testid="asmt-back-btn"
              aria-label="Back to Assessment Centre"
              onClick={onBackToCentre}
              className="rounded border border-slate-700 bg-slate-950 p-1 text-slate-300 hover:text-white"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
            </button>
            <div className="min-w-0">
              <div className="font-bold text-white truncate">{assessment.title}</div>
              <div className="text-[10px] text-slate-400">
                Answered {answeredCount}/{questions.length} · Local practice (answers hidden until submit)
              </div>
            </div>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              data-testid="asmt-timer-toggle-btn"
              onClick={() => setTimerEnabled((v) => !v)}
              className={`inline-flex items-center gap-1 rounded border px-2 py-0.5 text-[10px] ${
                timerEnabled
                  ? 'border-cyan-500/50 bg-cyan-500/15 text-cyan-200'
                  : 'border-slate-700 bg-slate-950 text-slate-400'
              }`}
            >
              <Clock className="h-3 w-3" />
              {timerEnabled ? `${elapsedSeconds}s` : 'Timer Off'}
            </button>
            {flaggedIds.length > 0 && (
              <button
                type="button"
                data-testid="asmt-review-flagged-btn"
                onClick={() => {
                  setShowFlaggedOnly((v) => !v);
                  setQIndex(0);
                }}
                className={`inline-flex items-center gap-1 rounded border px-2 py-0.5 text-[10px] ${
                  showFlaggedOnly
                    ? 'border-amber-500/50 bg-amber-500/20 text-amber-100'
                    : 'border-slate-700 bg-slate-950 text-amber-300'
                }`}
              >
                <Flag className="h-3 w-3" />
                Flagged ({flaggedIds.length})
              </button>
            )}
          </div>
        </div>

        {/* Question Progress Bar */}
        <div className="h-1.5 rounded-full bg-slate-800 overflow-hidden">
          <div
            className="h-full bg-cyan-400 transition-all"
            style={{
              width: `${Math.round(((qIndex + 1) / Math.max(1, visibleQuestions.length)) * 100)}%`,
            }}
          />
        </div>

        {/* Active Question Card (Correct Answer STRICTLY Hidden Before Submission!) */}
        <div className="rounded-lg border border-slate-800 bg-slate-900/80 p-3 space-y-2.5">
          <div className="flex items-center justify-between gap-2 text-[10px] text-cyan-300 uppercase">
            <span>
              Question {qIndex + 1} of {visibleQuestions.length} · {activeQuestion.anatomicalSystem}
            </span>
            <button
              type="button"
              data-testid="asmt-flag-question-btn"
              onClick={() => toggleFlag(activeQuestion.questionId)}
              className={`inline-flex items-center gap-1 rounded border px-2 py-0.5 normal-case ${
                isFlagged
                  ? 'border-amber-500/50 bg-amber-500/20 text-amber-100'
                  : 'border-slate-700 bg-slate-950 text-slate-400 hover:text-slate-200'
              }`}
            >
              <Flag className="h-3 w-3" />
              {isFlagged ? 'Flagged' : 'Flag'}
            </button>
          </div>

          <p className="text-xs font-medium text-white leading-relaxed">
            {activeQuestion.questionText}
          </p>

          <div className="space-y-1.5" role="radiogroup" aria-label="Answer options">
            {activeQuestion.answerOptions.map((opt) => (
              <button
                key={opt.id}
                type="button"
                role="radio"
                aria-checked={chosen === opt.id}
                data-testid={`asmt-opt-${opt.id}`}
                onClick={() =>
                  setResponses((prev) => ({ ...prev, [activeQuestion.questionId]: opt.id }))
                }
                className={`w-full text-left rounded-md border px-2.5 py-2 text-[11px] transition flex items-center gap-2 ${
                  chosen === opt.id
                    ? 'border-cyan-400/70 bg-cyan-500/20 text-cyan-100 font-medium'
                    : 'border-slate-800 bg-slate-950/80 text-slate-300 hover:border-slate-700'
                }`}
              >
                <CheckSquare
                  className={`h-3.5 w-3.5 shrink-0 ${
                    chosen === opt.id ? 'text-cyan-300' : 'text-slate-600'
                  }`}
                />
                <span>{opt.label}</span>
              </button>
            ))}
          </div>
        </div>

        {/* Navigation & Submit Footer */}
        <div className="flex items-center justify-between gap-2">
          <button
            type="button"
            data-testid="asmt-prev-btn"
            disabled={qIndex <= 0}
            onClick={() => setQIndex((i) => Math.max(0, i - 1))}
            className="inline-flex items-center gap-1 rounded border border-slate-700 bg-slate-950 px-2.5 py-1.5 text-[11px] text-slate-200 disabled:opacity-40"
          >
            <ChevronLeft className="h-3.5 w-3.5" /> Previous
          </button>

          <button
            type="button"
            data-testid="asmt-submit-btn"
            onClick={handleSubmit}
            className="inline-flex items-center gap-1 rounded border border-emerald-500/50 bg-emerald-500/20 px-3 py-1.5 text-[11px] font-semibold text-emerald-100 hover:bg-emerald-500/30"
          >
            <Send className="h-3.5 w-3.5" /> Submit Assessment
          </button>

          <button
            type="button"
            data-testid="asmt-next-btn"
            disabled={qIndex >= visibleQuestions.length - 1}
            onClick={() => setQIndex((i) => Math.min(visibleQuestions.length - 1, i + 1))}
            className="inline-flex items-center gap-1 rounded border border-cyan-500/40 bg-cyan-500/15 px-2.5 py-1.5 text-[11px] text-cyan-100 disabled:opacity-40"
          >
            Next <ChevronRight className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>
    );
  }
);

AnatomyAssessmentWorkspace.displayName = 'AnatomyAssessmentWorkspace';
