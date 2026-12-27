import React from 'react';
import { BookOpen, CheckCircle2, Eye, XCircle } from 'lucide-react';
import type { AnatomyAssessmentQuestion } from '../types/anatomyAssessment';

interface AnatomyIdentificationExamProps {
  question: AnatomyAssessmentQuestion;
  selectedAnswerId: string | null;
  /** In formal exam mode, answers stay unrevealed until exam submission. */
  revealed: boolean;
  onSelectAnswer: (answerId: string) => void;
  onRevealAndOpenExplanation?: (canonicalConceptId: string) => void;
}

/**
 * 3D Structure Identification question renderer.
 * Displays the highlighted 3D structure with its callout & name strictly hidden
 * until the student submits (revealed === true).
 */
export const AnatomyIdentificationExam: React.FC<AnatomyIdentificationExamProps> = React.memo(
  ({
    question,
    selectedAnswerId,
    revealed,
    onSelectAnswer,
    onRevealAndOpenExplanation,
  }) => {
    const isCorrect = revealed && selectedAnswerId === question.correctAnswerId;

    return (
      <div
        data-testid="anatomy-identification-exam"
        data-question-id={question.questionId}
        className="space-y-3"
      >
        <div className="flex items-center justify-between gap-2 rounded-lg border border-cyan-500/35 bg-cyan-500/10 px-3 py-2 text-[11px] text-cyan-100">
          <span className="inline-flex items-center gap-1.5 font-medium">
            <Eye className="h-3.5 w-3.5 text-cyan-300" />
            3D Structure Highlighted — Name Hidden
          </span>
          <span className="text-[10px] text-cyan-200/80">Rotate &amp; zoom freely</span>
        </div>

        <p className="text-xs font-medium leading-relaxed text-slate-100">
          {question.questionText}
        </p>

        <div className="space-y-1.5" role="radiogroup" aria-label="Identification answer options">
          {question.answerOptions.map((opt, idx) => {
            const picked = selectedAnswerId === opt.id;
            const showRight = revealed && opt.id === question.correctAnswerId;
            const showWrong = revealed && picked && opt.id !== question.correctAnswerId;

            let cls = 'border-slate-800 bg-slate-900/70 text-slate-200 hover:border-slate-700';
            if (showRight) {
              cls = 'border-emerald-500/60 bg-emerald-500/15 text-emerald-100';
            } else if (showWrong) {
              cls = 'border-rose-500/60 bg-rose-500/15 text-rose-100';
            } else if (picked) {
              cls = 'border-cyan-500/60 bg-cyan-500/20 text-cyan-100';
            }

            return (
              <button
                key={opt.id}
                type="button"
                role="radio"
                aria-checked={picked}
                disabled={revealed}
                data-testid={`exam-option-${opt.id}`}
                onClick={() => onSelectAnswer(opt.id)}
                className={`flex w-full items-start gap-2 rounded-lg border px-3 py-2 text-left text-xs transition ${cls}`}
              >
                <span className="font-mono text-[10px] uppercase text-slate-400">
                  {String.fromCharCode(65 + idx)}.
                </span>
                <span>{opt.label}</span>
              </button>
            );
          })}
        </div>

        {revealed && (
          <div
            data-testid="identification-feedback"
            className={`rounded-lg border p-3 text-[11px] space-y-2 ${
              isCorrect
                ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-100'
                : 'border-rose-500/40 bg-rose-500/10 text-rose-100'
            }`}
          >
            <div className="flex items-center gap-1.5 font-semibold">
              {isCorrect ? (
                <>
                  <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400" />
                  Correct identification
                </>
              ) : (
                <>
                  <XCircle className="h-3.5 w-3.5 text-rose-400" />
                  Incorrect — review explanation
                </>
              )}
            </div>
            <p className="leading-relaxed text-slate-200">{question.explanation}</p>
            {onRevealAndOpenExplanation && (
              <button
                type="button"
                data-testid="reveal-and-open-explanation-btn"
                onClick={() => onRevealAndOpenExplanation(question.canonicalConceptId)}
                className="inline-flex items-center gap-1.5 rounded-lg border border-cyan-500/40 bg-cyan-500/15 px-2.5 py-1 text-[11px] font-medium text-cyan-100 hover:bg-cyan-500/25"
              >
                <BookOpen className="h-3 w-3" />
                Reveal Structure Name &amp; Open Explanation
              </button>
            )}
          </div>
        )}
      </div>
    );
  }
);

AnatomyIdentificationExam.displayName = 'AnatomyIdentificationExam';
