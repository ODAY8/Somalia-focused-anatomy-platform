import React, { useEffect, useState } from 'react';
import { CheckCircle2, HelpCircle, RotateCcw, XCircle } from 'lucide-react';
import type { KnowledgeCheckAttemptRecord } from '../utils/anatomyLearningProgress';

export interface AnatomyKnowledgeCheckQuestion {
  questionId: string;
  canonicalConceptId: string;
  prompt: string;
  options: string[];
  correctOptionIndex: number;
  explanation: string;
  supportedByField: string;
  sourceId: string;
  clinicalReviewStatus: 'not_started' | 'pending_clinical_review' | 'clinically_reviewed';
}

export interface AnatomyKnowledgeChecksDatabase {
  version: string;
  generatedAt: string;
  policyNote: string;
  totalQuestions: number;
  questions: AnatomyKnowledgeCheckQuestion[];
}

interface AnatomyKnowledgeCheckProps {
  question: AnatomyKnowledgeCheckQuestion;
  attemptRecord?: KnowledgeCheckAttemptRecord;
  onRecordAttempt: (questionId: string, isCorrect: boolean) => void;
}

export const AnatomyKnowledgeCheck: React.FC<AnatomyKnowledgeCheckProps> = React.memo(
  ({ question, attemptRecord, onRecordAttempt }) => {
    const [selectedOption, setSelectedOption] = useState<number | null>(null);
    const [submitted, setSubmitted] = useState(false);

    useEffect(() => {
      setSelectedOption(null);
      setSubmitted(false);
    }, [question.questionId]);

    const isCorrect = submitted && selectedOption === question.correctOptionIndex;

    const handleSubmit = () => {
      if (selectedOption === null || submitted) return;
      const ok = selectedOption === question.correctOptionIndex;
      setSubmitted(true);
      onRecordAttempt(question.questionId, ok);
    };

    const handleRetry = () => {
      setSelectedOption(null);
      setSubmitted(false);
    };

    return (
      <div
        data-testid="anatomy-knowledge-check"
        data-question-id={question.questionId}
        className="rounded-lg border border-cyan-500/30 bg-slate-900/70 p-3 space-y-2.5"
      >
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-wider text-cyan-300">
            <HelpCircle className="h-3.5 w-3.5" />
            <span>Knowledge Check</span>
          </div>
          {attemptRecord && (
            <span className="text-[10px] text-slate-400">
              Attempts: {attemptRecord.attempts} ({attemptRecord.correctCount} correct)
            </span>
          )}
        </div>

        <p className="text-xs font-medium leading-snug text-slate-100">{question.prompt}</p>

        <div className="space-y-1.5" role="radiogroup" aria-label="Knowledge check options">
          {question.options.map((opt, idx) => {
            const picked = selectedOption === idx;
            const showCorrect = submitted && idx === question.correctOptionIndex;
            const showWrong = submitted && picked && idx !== question.correctOptionIndex;

            let btnCls = 'border-slate-800 bg-slate-950/60 text-slate-200 hover:border-slate-700';
            if (showCorrect) {
              btnCls = 'border-emerald-500/60 bg-emerald-500/15 text-emerald-100';
            } else if (showWrong) {
              btnCls = 'border-rose-500/60 bg-rose-500/15 text-rose-100';
            } else if (picked) {
              btnCls = 'border-cyan-500/60 bg-cyan-500/15 text-cyan-100';
            }

            return (
              <button
                key={idx}
                type="button"
                role="radio"
                aria-checked={picked}
                disabled={submitted}
                data-testid={`kc-option-${idx}`}
                onClick={() => setSelectedOption(idx)}
                className={`flex w-full items-start gap-2 rounded-lg border px-2.5 py-2 text-left text-[11px] leading-snug transition ${btnCls}`}
              >
                <span className="mt-0.5 font-mono text-[10px] text-slate-400">
                  {String.fromCharCode(65 + idx)}.
                </span>
                <span>{opt}</span>
              </button>
            );
          })}
        </div>

        {!submitted ? (
          <button
            type="button"
            data-testid="kc-submit-btn"
            disabled={selectedOption === null}
            onClick={handleSubmit}
            className="w-full rounded-lg border border-cyan-500/50 bg-cyan-500/20 px-3 py-1.5 text-xs font-medium text-cyan-100 transition hover:bg-cyan-500/30 disabled:cursor-not-allowed disabled:opacity-45"
          >
            Check Answer
          </button>
        ) : (
          <div
            data-testid="kc-feedback"
            className={`rounded-lg border p-2.5 text-[11px] space-y-1.5 ${
              isCorrect
                ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-100'
                : 'border-rose-500/40 bg-rose-500/10 text-rose-100'
            }`}
          >
            <div className="flex items-center justify-between gap-2 font-semibold">
              <span className="inline-flex items-center gap-1.5">
                {isCorrect ? (
                  <>
                    <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400" />
                    Correct
                  </>
                ) : (
                  <>
                    <XCircle className="h-3.5 w-3.5 text-rose-400" />
                    Not quite — review the explanation below
                  </>
                )}
              </span>
              <button
                type="button"
                data-testid="kc-retry-btn"
                onClick={handleRetry}
                className="inline-flex items-center gap-1 rounded border border-slate-700 bg-slate-900 px-2 py-0.5 text-[10px] font-medium text-slate-200 hover:text-cyan-200"
              >
                <RotateCcw className="h-2.5 w-2.5" />
                Retry
              </button>
            </div>
            <p className="leading-relaxed text-slate-200">{question.explanation}</p>
            <p className="text-[10px] italic text-slate-400">
              Self-study check grounded in {question.sourceId} — not clinically validated or proof of medical competency.
            </p>
          </div>
        )}
      </div>
    );
  }
);

AnatomyKnowledgeCheck.displayName = 'AnatomyKnowledgeCheck';
