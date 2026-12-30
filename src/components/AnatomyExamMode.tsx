import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  CheckSquare,
  ChevronLeft,
  ChevronRight,
  Clock,
  Crosshair,
  Flag,
  GraduationCap,
  X,
} from 'lucide-react';
import type { EducationalDomainSystem } from '../types/anatomyExplanation';
import type {
  AnatomyAssessmentQuestion,
  ExamScoreBreakdown,
  ExamSizePreset,
} from '../types/anatomyAssessment';
import {
  extractQuestionConceptIds,
  type ResolvedAnatomicalContext,
} from '../utils/anatomicalContextResolver';
import { AnatomyIdentificationExam } from './AnatomyIdentificationExam';
import { AnatomyExamResults } from './AnatomyExamResults';

interface AnatomyExamModeProps {
  questionsBank: AnatomyAssessmentQuestion[];
  /** Canonical IDs that have at least one active mesh in the currently selected gender's 3D model. */
  availableCanonicalIdsForGender: Set<string>;
  selectedContext?: ResolvedAnatomicalContext | null;
  onFocusQuestionStructure: (canonicalConceptId: string | null) => void;
  onInspectMistakeStructure: (canonicalConceptId: string) => void;
  onExamCompleted: (payload: {
    requestedSize: number;
    timed: boolean;
    score: ExamScoreBreakdown;
  }) => void;
  onClose: () => void;
}

const SYSTEM_OPTIONS: { value: EducationalDomainSystem | 'all'; label: string }[] = [
  { value: 'all', label: 'All Anatomical Systems' },
  { value: 'skeletal', label: 'Skeletal System' },
  { value: 'muscular', label: 'Muscular System' },
  { value: 'cardiovascular', label: 'Cardiovascular System' },
  { value: 'nervous', label: 'Nervous System' },
  { value: 'respiratory', label: 'Respiratory System' },
  { value: 'digestive', label: 'Digestive System' },
  { value: 'urinary', label: 'Urinary System' },
  { value: 'reproductive', label: 'Reproductive System' },
];

export function computeExamScore(
  questions: AnatomyAssessmentQuestion[],
  answers: Record<string, string>,
  timeTakenSeconds: number
): ExamScoreBreakdown {
  let correctCount = 0;
  let incorrectCount = 0;
  let unansweredCount = 0;
  const bySystem: ExamScoreBreakdown['bySystem'] = {};
  const missedQuestionIds: string[] = [];

  for (const q of questions) {
    const bucket = bySystem[q.anatomicalSystem] ?? {
      total: 0,
      correct: 0,
      incorrect: 0,
      unanswered: 0,
    };
    bucket.total += 1;

    const chosen = answers[q.questionId];
    if (!chosen) {
      unansweredCount += 1;
      bucket.unanswered += 1;
      missedQuestionIds.push(q.questionId);
    } else if (chosen === q.correctAnswerId) {
      correctCount += 1;
      bucket.correct += 1;
    } else {
      incorrectCount += 1;
      bucket.incorrect += 1;
      missedQuestionIds.push(q.questionId);
    }
    bySystem[q.anatomicalSystem] = bucket;
  }

  const totalQuestions = questions.length;
  const scorePercent =
    totalQuestions > 0 ? Math.round((correctCount / totalQuestions) * 100) : 0;

  return {
    totalQuestions,
    correctCount,
    incorrectCount,
    unansweredCount,
    scorePercent,
    timeTakenSeconds,
    bySystem,
    missedQuestionIds,
  };
}

export const AnatomyExamMode: React.FC<AnatomyExamModeProps> = ({
  questionsBank,
  availableCanonicalIdsForGender,
  selectedContext = null,
  onFocusQuestionStructure,
  onInspectMistakeStructure,
  onExamCompleted,
  onClose,
}) => {
  const [phase, setPhase] = useState<'setup' | 'active' | 'results'>('setup');
  const [sizePreset, setSizePreset] = useState<ExamSizePreset>(5);
  const [scopeMode, setScopeMode] = useState<'focused' | 'parent' | 'broader'>('focused');
  const [systemFilter, setSystemFilter] = useState<EducationalDomainSystem | 'all'>('all');
  const [timed, setTimed] = useState<boolean>(true);

  const hasSelectedConcept = Boolean(selectedContext?.canonicalConceptId);
  const isFocusedActive = hasSelectedConcept && scopeMode === 'focused';
  const isParentActive =
    hasSelectedConcept && scopeMode === 'parent' && Boolean(selectedContext?.parentConceptId);
  const structureLabel = selectedContext?.displayName ?? selectedContext?.canonicalConceptId ?? '';

  // Reset scope mode when the selected structure changes so stale structure context never lingers
  useEffect(() => {
    setScopeMode('focused');
    if (phase !== 'active') {
      setPhase('setup');
    }
  }, [selectedContext?.canonicalConceptId]);

  const [examQuestions, setExamQuestions] = useState<AnatomyAssessmentQuestion[]>([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [flaggedIds, setFlaggedIds] = useState<Set<string>>(() => new Set());
  const [confirmSubmitOpen, setConfirmSubmitOpen] = useState(false);
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [finalScore, setFinalScore] = useState<ExamScoreBreakdown | null>(null);

  // Filter bank strictly by canonicalConceptId in Focused mode, validated parentConceptId in Parent mode, or systemFilter in Broader mode
  const eligibleQuestions = useMemo(() => {
    return questionsBank.filter((q) => {
      if (isFocusedActive && selectedContext?.canonicalConceptId) {
        if (!extractQuestionConceptIds(q).includes(selectedContext.canonicalConceptId)) {
          return false;
        }
      } else if (isParentActive && selectedContext?.parentConceptId) {
        if (!extractQuestionConceptIds(q).includes(selectedContext.parentConceptId)) {
          return false;
        }
      } else if (systemFilter !== 'all' && q.anatomicalSystem !== systemFilter) {
        return false;
      }
      if (
        q.questionType === 'identify_structure' &&
        !availableCanonicalIdsForGender.has(q.canonicalConceptId)
      ) {
        return false;
      }
      return true;
    });
  }, [
    questionsBank,
    isFocusedActive,
    isParentActive,
    selectedContext?.canonicalConceptId,
    selectedContext?.parentConceptId,
    systemFilter,
    availableCanonicalIdsForGender,
  ]);

  const insufficientBank = eligibleQuestions.length < sizePreset;
  const timeLimitSeconds = sizePreset * 60; // 1 min per question when timed

  // Timer tick during active exam
  useEffect(() => {
    if (phase !== 'active') return;
    const timer = window.setInterval(() => {
      setElapsedSeconds((prev) => prev + 1);
    }, 1000);
    return () => window.clearInterval(timer);
  }, [phase]);

  // Auto-submit if timed limit expires
  useEffect(() => {
    if (phase === 'active' && timed && elapsedSeconds >= timeLimitSeconds && examQuestions.length > 0) {
      const score = computeExamScore(examQuestions, answers, elapsedSeconds);
      setFinalScore(score);
      setPhase('results');
      setConfirmSubmitOpen(false);
      onFocusQuestionStructure(null);
      onExamCompleted({ requestedSize: sizePreset, timed, score });
    }
  }, [phase, timed, elapsedSeconds, timeLimitSeconds, examQuestions, answers, sizePreset, onFocusQuestionStructure, onExamCompleted]);

  // Synchronize 3D viewer highlight when viewing an identify_structure question
  const currentQuestion = phase === 'active' ? examQuestions[currentIndex] ?? null : null;
  useEffect(() => {
    if (phase === 'active' && currentQuestion?.questionType === 'identify_structure') {
      onFocusQuestionStructure(currentQuestion.canonicalConceptId);
    } else {
      onFocusQuestionStructure(null);
    }
  }, [phase, currentQuestion, onFocusQuestionStructure]);

  const handleStartExam = () => {
    if (eligibleQuestions.length === 0) return;
    // Never duplicate questions: take up to min(sizePreset, eligibleQuestions.length) unique questions,
    // prioritizing at least one 3D identification question when available
    const idQs = eligibleQuestions.filter((q) => q.questionType === 'identify_structure');
    const otherQs = eligibleQuestions.filter((q) => q.questionType !== 'identify_structure');
    const ordered = [...idQs, ...otherQs];
    const uniqueSelected: AnatomyAssessmentQuestion[] = [];
    const seen = new Set<string>();
    for (const q of ordered) {
      if (uniqueSelected.length >= sizePreset) break;
      if (!seen.has(q.questionId)) {
        seen.add(q.questionId);
        uniqueSelected.push(q);
      }
    }

    setExamQuestions(uniqueSelected);
    setCurrentIndex(0);
    setAnswers({});
    setFlaggedIds(new Set());
    setElapsedSeconds(0);
    setFinalScore(null);
    setConfirmSubmitOpen(false);
    setPhase('active');
  };

  const handleConfirmSubmit = () => {
    const score = computeExamScore(examQuestions, answers, elapsedSeconds);
    setFinalScore(score);
    setPhase('results');
    setConfirmSubmitOpen(false);
    onFocusQuestionStructure(null);
    onExamCompleted({ requestedSize: sizePreset, timed, score });
  };

  const handleToggleFlag = (qid: string) => {
    setFlaggedIds((prev) => {
      const next = new Set(prev);
      if (next.has(qid)) next.delete(qid);
      else next.add(qid);
      return next;
    });
  };

  const answeredCount = Object.keys(answers).length;
  const remainingSeconds = Math.max(0, timeLimitSeconds - elapsedSeconds);
  const formatClock = (s: number) =>
    `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;

  return (
    <section
      data-testid="anatomy-exam-panel"
      aria-label="Anatomical Assessment & Examination Mode"
      className="pointer-events-auto absolute bottom-[calc(4rem+env(safe-area-inset-bottom))] left-3 right-3 z-30 flex max-h-[calc(100dvh-9rem-env(safe-area-inset-bottom))] flex-col overflow-hidden rounded-xl border border-slate-700/90 bg-slate-950/96 text-slate-100 shadow-2xl backdrop-blur-xl sm:left-4 sm:right-auto sm:w-[430px] lg:bottom-4 lg:max-h-[78dvh]"
    >
      {/* Header (always visible) */}
      <div className="flex shrink-0 items-center justify-between gap-2 border-b border-slate-800 px-4 pt-3.5 pb-2.5">
        <div className="flex items-center gap-2 min-w-0">
          <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-cyan-500/15 text-cyan-300 ring-1 ring-cyan-500/30">
            <GraduationCap className="h-4 w-4" />
          </div>
          <div className="min-w-0">
            <h2 className="text-xs font-semibold text-slate-100 truncate">
              Anatomical Assessment &amp; Exam Mode
            </h2>
            <p className="text-[10px] text-slate-400 truncate">
              Evidence-backed practice · Not clinical competency certification
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => {
            onFocusQuestionStructure(null);
            onClose();
          }}
          aria-label="Close examination mode"
          className="shrink-0 rounded-lg border border-slate-800 bg-slate-900 p-1.5 text-slate-400 hover:border-slate-700 hover:text-slate-100"
        >
          <X className="h-3.5 w-3.5" />
        </button>
      </div>

      {/* Dedicated vertical scroll area */}
      <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain px-4 pb-4">
      {/* PHASE 1: SETUP */}
      {phase === 'setup' && (
        <div data-testid="exam-setup-view" className="mt-3 space-y-3.5 text-xs">
          {/* PR-11C Focused / Broader Exam Mode Banner */}
          {hasSelectedConcept && selectedContext && (
            <div
              data-testid="exam-focused-context-banner"
              className="rounded-lg border border-cyan-500/45 bg-cyan-500/10 p-2.5 space-y-2 text-[11px]"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 font-semibold text-cyan-100 min-w-0 truncate">
                  <Crosshair className="h-3.5 w-3.5 text-cyan-300 shrink-0" />
                  Focused on: {structureLabel}
                </span>
                <div className="inline-flex rounded-md border border-cyan-500/40 bg-slate-950 p-0.5 text-[10px]">
                  <button
                    type="button"
                    data-testid="exam-mode-focused-btn"
                    onClick={() => setScopeMode('focused')}
                    className={`rounded px-2 py-0.5 font-medium ${
                      scopeMode === 'focused' ? 'bg-cyan-500/25 text-cyan-100' : 'text-slate-400'
                    }`}
                  >
                    Focused
                  </button>
                  <button
                    type="button"
                    data-testid="exam-mode-broader-btn"
                    onClick={() => setScopeMode('broader')}
                    className={`rounded px-2 py-0.5 font-medium ${
                      scopeMode === 'broader' ? 'bg-cyan-500/25 text-cyan-100' : 'text-slate-400'
                    }`}
                  >
                    Broader
                  </button>
                </div>
              </div>

              {scopeMode === 'broader' ? (
                <div
                  data-testid="exam-broader-mode-banner"
                  className="rounded border border-amber-500/35 bg-amber-500/10 px-2 py-1 text-[10px] text-amber-100"
                >
                  Broader mode active — this exam is no longer restricted to{' '}
                  <strong>{structureLabel}</strong>.
                </div>
              ) : isParentActive && selectedContext.parentContext ? (
                <div
                  data-testid="exam-parent-mode-banner"
                  className="rounded border border-indigo-500/40 bg-indigo-500/15 px-2 py-1 text-[10px] text-indigo-100"
                >
                  Parent-context mode — questions target validated parent{' '}
                  <strong>{selectedContext.parentContext.parentDisplayName}</strong> (not
                  child-specific to {structureLabel}).
                </div>
              ) : eligibleQuestions.length === 0 ? (
                <div
                  data-testid="exam-focused-empty-state"
                  className="rounded border border-amber-500/35 bg-amber-500/10 p-2 text-[10px] text-amber-100 space-y-1.5"
                >
                  <div>
                    No 3D exam questions are authored specifically for{' '}
                    <strong>{structureLabel}</strong> yet. Unrelated systems are not substituted.
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {selectedContext.parentContext &&
                      selectedContext.parentContext.parentExamQuestions.length > 0 && (
                        <button
                          type="button"
                          data-testid="exam-parent-context-btn"
                          onClick={() => setScopeMode('parent')}
                          className="rounded border border-indigo-400/50 bg-indigo-500/20 px-2 py-1 text-[10px] font-semibold text-indigo-100 hover:bg-indigo-500/30"
                        >
                          Use Parent Context ({selectedContext.parentContext.parentDisplayName})
                        </button>
                      )}
                    <button
                      type="button"
                      onClick={() => setScopeMode('broader')}
                      className="rounded border border-amber-400/50 bg-slate-950 px-2 py-1 text-[10px] font-semibold text-amber-100 hover:bg-slate-900"
                    >
                      Switch to Broader Exam Mode
                    </button>
                  </div>
                </div>
              ) : null}
            </div>
          )}

          <div className="space-y-1.5">
            <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
              Examination Length
            </div>
            <div className="grid grid-cols-3 gap-1.5">
              {([5, 10, 20] as const).map((n) => (
                <button
                  key={n}
                  type="button"
                  data-testid={`exam-size-${n}`}
                  onClick={() => setSizePreset(n)}
                  className={`rounded-lg border py-2 text-center font-medium transition ${
                    sizePreset === n
                      ? 'border-cyan-500/60 bg-cyan-500/20 text-cyan-100'
                      : 'border-slate-800 bg-slate-900 text-slate-300 hover:border-slate-700'
                  }`}
                >
                  <div>{n} Qs</div>
                  <div className="text-[9px] text-slate-400">
                    {n === 5 ? 'Quick Practice' : n === 10 ? 'Standard' : 'Extended'}
                  </div>
                </button>
              ))}
            </div>
          </div>

          {!isFocusedActive && !isParentActive && (
            <label className="block space-y-1">
              <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                Anatomical System Filter
              </span>
              <select
                data-testid="exam-system-select"
                value={systemFilter}
                onChange={(e) => setSystemFilter(e.target.value as EducationalDomainSystem | 'all')}
                className="w-full rounded-lg border border-slate-800 bg-slate-900 px-2.5 py-1.5 text-xs text-slate-200 outline-none focus:border-cyan-500/60"
              >
                {SYSTEM_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </label>
          )}

          <div className="flex items-center justify-between rounded-lg border border-slate-800 bg-slate-900/60 px-3 py-2">
            <span className="inline-flex items-center gap-1.5 text-xs text-slate-200">
              <Clock className="h-3.5 w-3.5 text-cyan-400" />
              Timing Mode
            </span>
            <div className="inline-flex rounded-md border border-slate-700 bg-slate-950 p-0.5 text-[11px]">
              <button
                type="button"
                data-testid="exam-timed-btn"
                onClick={() => setTimed(true)}
                className={`rounded px-2 py-0.5 ${
                  timed ? 'bg-cyan-500/25 text-cyan-100' : 'text-slate-400'
                }`}
              >
                Timed ({sizePreset}m)
              </button>
              <button
                type="button"
                data-testid="exam-untimed-btn"
                onClick={() => setTimed(false)}
                className={`rounded px-2 py-0.5 ${
                  !timed ? 'bg-cyan-500/25 text-cyan-100' : 'text-slate-400'
                }`}
              >
                Untimed
              </button>
            </div>
          </div>

          {insufficientBank && (
            <div
              data-testid="exam-insufficient-bank-notice"
              className="flex items-start gap-2 rounded-lg border border-amber-500/35 bg-amber-500/10 p-2.5 text-[11px] text-amber-100"
            >
              <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-300" />
              <span>
                Only <strong>{eligibleQuestions.length}</strong> evidence-backed question
                {eligibleQuestions.length === 1 ? '' : 's'} are available for this filter (requested{' '}
                {sizePreset}). Questions are never duplicated; starting will run{' '}
                {eligibleQuestions.length} unique question{eligibleQuestions.length === 1 ? '' : 's'}.
              </span>
            </div>
          )}

          <button
            type="button"
            data-testid="exam-start-btn"
            disabled={eligibleQuestions.length === 0}
            onClick={handleStartExam}
            className="w-full rounded-lg border border-cyan-500/50 bg-cyan-500/20 py-2 text-xs font-semibold text-cyan-100 transition hover:bg-cyan-500/30 disabled:opacity-40"
          >
            Start {Math.min(sizePreset, eligibleQuestions.length)}-Question Practice Exam
          </button>
        </div>
      )}

      {/* PHASE 2: ACTIVE EXAM */}
      {phase === 'active' && currentQuestion && (
        <div data-testid="exam-active-view" className="mt-3 space-y-3 text-xs">
          {/* Progress & Timer Bar */}
          <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
            <span className="font-medium text-slate-200">
              Question {currentIndex + 1} of {examQuestions.length}
            </span>
            <div className="flex items-center gap-2">
              <span className="text-slate-400">
                Answered: {answeredCount}/{examQuestions.length}
              </span>
              <span
                data-testid="exam-timer-display"
                className="inline-flex items-center gap-1 rounded-md border border-slate-700 bg-slate-900 px-2 py-0.5 font-mono text-[10px] text-cyan-200"
              >
                <Clock className="h-3 w-3" />
                {timed ? formatClock(remainingSeconds) : formatClock(elapsedSeconds)}
              </span>
            </div>
          </div>

          {/* Question Navigator Pills */}
          <div className="flex flex-wrap gap-1">
            {examQuestions.map((q, i) => {
              const isCurrent = i === currentIndex;
              const isAnswered = Boolean(answers[q.questionId]);
              const isFlagged = flaggedIds.has(q.questionId);
              return (
                <button
                  key={q.questionId}
                  type="button"
                  onClick={() => setCurrentIndex(i)}
                  className={`h-6 min-w-6 rounded border px-1.5 font-mono text-[10px] transition ${
                    isCurrent
                      ? 'border-cyan-400 bg-cyan-500/25 text-cyan-100'
                      : isFlagged
                      ? 'border-amber-500/50 bg-amber-500/15 text-amber-200'
                      : isAnswered
                      ? 'border-emerald-500/40 bg-emerald-500/15 text-emerald-200'
                      : 'border-slate-800 bg-slate-900 text-slate-400'
                  }`}
                >
                  {i + 1}
                </button>
              );
            })}
          </div>

          {/* Question Type & Mark for Review */}
          <div className="flex items-center justify-between gap-2">
            <span className="rounded-full border border-slate-700 bg-slate-900 px-2 py-0.5 text-[10px] capitalize text-slate-300">
              {currentQuestion.questionType.replace(/_/g, ' ')} · {currentQuestion.anatomicalSystem}
            </span>
            <button
              type="button"
              data-testid="exam-flag-btn"
              onClick={() => handleToggleFlag(currentQuestion.questionId)}
              className={`inline-flex items-center gap-1 rounded-md border px-2 py-0.5 text-[10px] font-medium transition ${
                flaggedIds.has(currentQuestion.questionId)
                  ? 'border-amber-500/50 bg-amber-500/15 text-amber-200'
                  : 'border-slate-700 bg-slate-900 text-slate-400 hover:text-slate-200'
              }`}
            >
              <Flag className="h-3 w-3" />
              {flaggedIds.has(currentQuestion.questionId) ? 'Marked for Review' : 'Mark for Review'}
            </button>
          </div>

          {/* Question Body */}
          {currentQuestion.questionType === 'identify_structure' ? (
            <AnatomyIdentificationExam
              question={currentQuestion}
              selectedAnswerId={answers[currentQuestion.questionId] ?? null}
              revealed={false}
              onSelectAnswer={(ansId) =>
                setAnswers((prev) => ({ ...prev, [currentQuestion.questionId]: ansId }))
              }
            />
          ) : (
            <div className="space-y-2.5">
              <p className="text-xs font-medium leading-relaxed text-slate-100">
                {currentQuestion.questionText}
              </p>
              <div className="space-y-1.5" role="radiogroup" aria-label="Question answer options">
                {currentQuestion.answerOptions.map((opt, idx) => {
                  const picked = answers[currentQuestion.questionId] === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      role="radio"
                      aria-checked={picked}
                      data-testid={`exam-option-${opt.id}`}
                      onClick={() =>
                        setAnswers((prev) => ({ ...prev, [currentQuestion.questionId]: opt.id }))
                      }
                      className={`flex w-full items-start gap-2 rounded-lg border px-3 py-2 text-left text-xs transition ${
                        picked
                          ? 'border-cyan-500/60 bg-cyan-500/20 text-cyan-100'
                          : 'border-slate-800 bg-slate-900/70 text-slate-200 hover:border-slate-700'
                      }`}
                    >
                      <span className="font-mono text-[10px] uppercase text-slate-400">
                        {String.fromCharCode(65 + idx)}.
                      </span>
                      <span>{opt.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Confirmation Dialog before Submission */}
          {confirmSubmitOpen ? (
            <div
              data-testid="exam-submit-confirm"
              className="rounded-lg border border-amber-500/40 bg-amber-500/10 p-3 space-y-2"
            >
              <div className="font-semibold text-amber-100">Confirm Examination Submission</div>
              <div className="text-[11px] text-amber-200/90">
                Answered: {answeredCount} · Unanswered: {examQuestions.length - answeredCount} · Marked for review: {flaggedIds.size}
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  data-testid="exam-confirm-submit-btn"
                  onClick={handleConfirmSubmit}
                  className="flex-1 rounded-lg border border-emerald-500/50 bg-emerald-500/20 py-1.5 text-xs font-semibold text-emerald-100 hover:bg-emerald-500/30"
                >
                  Confirm &amp; Submit
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmSubmitOpen(false)}
                  className="rounded-lg border border-slate-700 bg-slate-900 px-3 py-1.5 text-xs text-slate-300"
                >
                  Cancel
                </button>
              </div>
            </div>
          ) : (
            <div className="flex items-center justify-between gap-2 border-t border-slate-800 pt-2.5">
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  disabled={currentIndex === 0}
                  onClick={() => setCurrentIndex((i) => Math.max(0, i - 1))}
                  className="inline-flex items-center gap-1 rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-1.5 text-xs text-slate-200 disabled:opacity-40"
                >
                  <ChevronLeft className="h-3.5 w-3.5" /> Prev
                </button>
                <button
                  type="button"
                  disabled={currentIndex >= examQuestions.length - 1}
                  onClick={() => setCurrentIndex((i) => Math.min(examQuestions.length - 1, i + 1))}
                  className="inline-flex items-center gap-1 rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-1.5 text-xs text-slate-200 disabled:opacity-40"
                >
                  Next <ChevronRight className="h-3.5 w-3.5" />
                </button>
              </div>

              <button
                type="button"
                data-testid="exam-submit-btn"
                onClick={() => setConfirmSubmitOpen(true)}
                className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-500/50 bg-emerald-500/20 px-3 py-1.5 text-xs font-semibold text-emerald-100 hover:bg-emerald-500/30"
              >
                <CheckSquare className="h-3.5 w-3.5" />
                Submit Exam
              </button>
            </div>
          )}
        </div>
      )}

      {/* PHASE 3: RESULTS & MISTAKE REVIEW */}
      {phase === 'results' && finalScore && (
        <div className="mt-3">
          <AnatomyExamResults
            questions={examQuestions}
            answers={answers}
            score={finalScore}
            onInspectStructure={onInspectMistakeStructure}
            onReattemptExam={() => {
              setPhase('setup');
              setFinalScore(null);
            }}
            onClose={() => {
              onFocusQuestionStructure(null);
              onClose();
            }}
          />
        </div>
      )}
      </div>
    </section>
  );
};
