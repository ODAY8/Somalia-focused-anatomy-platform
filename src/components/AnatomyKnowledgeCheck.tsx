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
        className="rounded-xl border border-[var(--accent-border)] bg-[var(--bg-subtle)] p-3.5 space-y-2.5"
      >
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-[var(--accent-primary)]">
            <HelpCircle className="h-3.5 w-3.5" />
            <span>Knowledge Check</span>
          </div>
          {attemptRecord && (
            <span className="text-[11px] text-[var(--text-muted)]">
              Attempts: {attemptRecord.attempts} ({attemptRecord.correctCount} correct)
            </span>
          )}
        </div>

        <p className="text-xs font-medium leading-snug text-[var(--text-primary)]">{question.prompt}</p>

        <div className="space-y-1.5" role="radiogroup" aria-label="Knowledge check options">
          {question.options.map((opt, idx) => {
            const picked = selectedOption === idx;
            const showCorrect = submitted && idx === question.correctOptionIndex;
            const showWrong = submitted && picked && idx !== question.correctOptionIndex;

            let btnCls =
              'border-[var(--border-default)] bg-[var(--bg-surface)] text-[var(--text-primary)] hover:border-[var(--border-strong)]';
            if (showCorrect) {
              btnCls =
                'border-emerald-500/60 bg-emerald-500/15 text-emerald-800 dark:text-emerald-100';
            } else if (showWrong) {
              btnCls = 'border-rose-500/60 bg-rose-500/15 text-rose-800 dark:text-rose-100';
            } else if (picked) {
              btnCls =
                'border-[var(--accent-border)] bg-[var(--accent-soft)] text-[var(--accent-text)]';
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
                className={`flex w-full min-h-[38px] items-start gap-2 rounded-lg border px-2.5 py-2 text-left text-xs leading-snug transition ${btnCls}`}
              >
                <span className="mt-0.5 font-mono text-[11px] text-[var(--text-muted)]">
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
            className="w-full min-h-[38px] rounded-lg border border-[var(--accent-border)] bg-[var(--accent-soft)] px-3 py-1.5 text-xs font-semibold text-[var(--accent-text)] transition hover:brightness-105 disabled:cursor-not-allowed disabled:opacity-45"
          >
            Check Answer
          </button>
        ) : (
          <div
            data-testid="kc-feedback"
            className={`rounded-lg border p-2.5 text-xs space-y-1.5 ${
              isCorrect
                ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-800 dark:text-emerald-100'
                : 'border-rose-500/40 bg-rose-500/10 text-rose-800 dark:text-rose-100'
            }`}
          >
            <div className="flex items-center justify-between gap-2 font-semibold">
              <span className="inline-flex items-center gap-1.5">
                {isCorrect ? (
                  <>
                    <CheckCircle2 className="h-3.5 w-3.5 text-emerald-500" />
                    Correct
                  </>
                ) : (
                  <>
                    <XCircle className="h-3.5 w-3.5 text-rose-500" />
                    Not quite — review the explanation below
                  </>
                )}
              </span>
              <button
                type="button"
                data-testid="kc-retry-btn"
                onClick={handleRetry}
                className="inline-flex items-center gap-1 rounded border border-[var(--border-default)] bg-[var(--bg-surface)] px-2 py-0.5 text-[11px] font-medium text-[var(--text-primary)]"
              >
                <RotateCcw className="h-3 w-3" />
                Retry
              </button>
            </div>
            <p className="leading-relaxed text-[var(--text-secondary)]">{question.explanation}</p>
            <p className="text-[11px] italic text-[var(--text-muted)]">
              Self-study check grounded in {question.sourceId} — not clinically validated or proof of medical competency.
            </p>
          </div>
        )}
      </div>
    );
  }
);

AnatomyKnowledgeCheck.displayName = 'AnatomyKnowledgeCheck';
