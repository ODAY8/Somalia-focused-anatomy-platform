import React, { useEffect, useMemo, useState } from 'react';
import {
  Activity,
  AlertTriangle,
  ArrowLeft,
  Box,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  Highlighter,
  RotateCcw,
  X,
  XCircle,
} from 'lucide-react';
import type { Gender } from '../types/anatomy';
import type {
  AnatomyCaseDefinition,
  CaseProgressRecord,
} from '../types/anatomyCase';
import type { AnatomySimulationsDatabase } from '../types/anatomySimulation';
import {
  checkCaseGenderAvailability,
  evaluateCaseQuestion,
  getOrderedCaseSections,
  resolveCaseSimulations,
} from '../utils/anatomyCaseEngine';

interface AnatomyCaseWorkspaceProps {
  caseDef: AnatomyCaseDefinition;
  simulationsDb: AnatomySimulationsDatabase | null;
  gender: Gender;
  availableCanonicalIdsForGender: Set<string>;
  progressRecord: CaseProgressRecord | undefined;
  resolveConceptLabel: (canonicalConceptId: string) => string;
  onHighlightStructure: (canonicalConceptId: string | null) => void;
  onInspectStructure: (canonicalConceptId: string) => void;
  onLaunchSimulation: (simulationId: string) => void;
  onRecordSectionProgress: (sectionId: string, markCompleted: boolean) => void;
  onRecordQuestionAnswered: (sectionId: string, questionId: string, isCorrect: boolean) => void;
  onRestartCase: () => void;
  onBackToLibrary: () => void;
  onClose: () => void;
}

export const AnatomyCaseWorkspace: React.FC<AnatomyCaseWorkspaceProps> = React.memo(
  ({
    caseDef,
    simulationsDb,
    gender,
    availableCanonicalIdsForGender,
    progressRecord,
    resolveConceptLabel,
    onHighlightStructure,
    onInspectStructure,
    onLaunchSimulation,
    onRecordSectionProgress,
    onRecordQuestionAnswered,
    onRestartCase,
    onBackToLibrary,
    onClose,
  }) => {
    const sections = useMemo(() => getOrderedCaseSections(caseDef), [caseDef]);
    const [sectionIndex, setSectionIndex] = useState<number>(0);
    const [selectedOptions, setSelectedOptions] = useState<Record<string, string>>({});
    const [submittedResults, setSubmittedResults] = useState<
      Record<string, { isCorrect: boolean; explanation: string }>
    >({});

    useEffect(() => {
      setSectionIndex(0);
      setSelectedOptions({});
      setSubmittedResults({});
    }, [caseDef.caseId]);

    useEffect(() => {
      return () => {
        onHighlightStructure(null);
      };
    }, [onHighlightStructure]);

    const currentSection = sections[sectionIndex] ?? null;
    const completedSet = useMemo(
      () => new Set(progressRecord?.completedSectionIds ?? []),
      [progressRecord]
    );
    const genderCheck = useMemo(
      () => checkCaseGenderAvailability(caseDef, availableCanonicalIdsForGender),
      [caseDef, availableCanonicalIdsForGender]
    );
    const simRes = useMemo(
      () => resolveCaseSimulations(caseDef, simulationsDb),
      [caseDef, simulationsDb]
    );

    const goToSection = (idx: number) => {
      const clamped = Math.max(0, Math.min(sections.length - 1, idx));
      setSectionIndex(clamped);
      const sec = sections[clamped];
      if (sec) onRecordSectionProgress(sec.sectionId, false);
    };

    const handleMarkSectionComplete = () => {
      if (!currentSection) return;
      onRecordSectionProgress(currentSection.sectionId, true);
    };

    const handleRestart = () => {
      onRestartCase();
      setSectionIndex(0);
      setSelectedOptions({});
      setSubmittedResults({});
      onHighlightStructure(null);
    };

    if (!currentSection) return null;

    return (
      <aside
        data-testid="anatomy-case-workspace"
        data-case-id={caseDef.caseId}
        aria-label={`Case Workspace: ${caseDef.title}`}
        className="w-full md:w-[440px] max-w-full bg-slate-950/95 border-l border-slate-800 flex flex-col h-full overflow-hidden text-slate-100 shrink-0 z-20"
      >
        {/* Header */}
        <div className="px-3.5 py-2.5 border-b border-slate-800 flex items-center justify-between gap-2 bg-slate-900/80">
          <div className="min-w-0 flex items-center gap-2">
            <button
              type="button"
              data-testid="case-back-to-library-btn"
              aria-label="Return to Case Library"
              onClick={onBackToLibrary}
              className="rounded border border-slate-700 bg-slate-900 p-1 text-slate-300 hover:text-white shrink-0"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
            </button>
            <div className="min-w-0">
              <h2 className="text-xs font-bold tracking-tight text-white truncate">{caseDef.title}</h2>
              <p className="text-[10px] text-slate-400 truncate">
                {caseDef.anatomicalSystem} · {caseDef.difficulty} · {gender} model
              </p>
            </div>
          </div>
          <div className="flex items-center gap-1 shrink-0">
            <button
              type="button"
              data-testid="case-restart-btn"
              aria-label="Restart Case"
              onClick={handleRestart}
              className="rounded border border-slate-700 bg-slate-900 p-1 text-slate-300 hover:text-white"
              title="Restart case"
            >
              <RotateCcw className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              data-testid="close-case-workspace-btn"
              aria-label="Close Case Workspace"
              onClick={onClose}
              className="rounded border border-slate-700 bg-slate-900 p-1 text-slate-300 hover:text-white"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>

        {/* Section Progress Strip */}
        <div className="px-3 py-2 border-b border-slate-800 bg-slate-900/40 space-y-1.5">
          <div className="flex items-center justify-between text-[10px] text-slate-400">
            <span>
              Section <strong className="text-cyan-300">{sectionIndex + 1}</strong> of {sections.length}
            </span>
            <span>
              Completed: {completedSet.size}/{sections.length}
            </span>
          </div>
          <div className="flex gap-1 overflow-x-auto pb-0.5">
            {sections.map((sec, idx) => (
              <button
                key={sec.sectionId}
                type="button"
                data-testid={`case-section-tab-${sec.sectionType}`}
                onClick={() => goToSection(idx)}
                className={`rounded border px-2 py-0.5 text-[10px] whitespace-nowrap transition ${
                  idx === sectionIndex
                    ? 'border-cyan-400/70 bg-cyan-500/20 text-cyan-100 font-semibold'
                    : completedSet.has(sec.sectionId)
                      ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-200'
                      : 'border-slate-800 bg-slate-900 text-slate-400 hover:text-slate-200'
                }`}
              >
                {idx + 1}
              </button>
            ))}
          </div>
        </div>

        {/* Body */}
        <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain p-3 pb-[calc(5rem+env(safe-area-inset-bottom))] lg:pb-3 space-y-3 text-xs">
          {/* Fictional Educational Notice */}
          <div
            data-testid="case-fictional-notice"
            className="rounded-md border border-amber-500/30 bg-amber-500/10 p-2 text-[10px] text-amber-100 leading-relaxed flex items-start gap-1.5"
          >
            <AlertTriangle className="h-3.5 w-3.5 text-amber-400 shrink-0 mt-0.5" />
            <span>{caseDef.fictionalCaseNotice}</span>
          </div>

          {/* Current Section Card */}
          <div
            data-testid={`case-section-body-${currentSection.sectionType}`}
            className="rounded-lg border border-slate-800 bg-slate-900/80 p-3 space-y-2.5"
          >
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-xs font-bold text-white">{currentSection.title}</h3>
              <button
                type="button"
                data-testid="case-mark-section-complete-btn"
                onClick={handleMarkSectionComplete}
                className={`inline-flex items-center gap-1 rounded border px-2 py-0.5 text-[10px] font-medium ${
                  completedSet.has(currentSection.sectionId)
                    ? 'border-emerald-500/50 bg-emerald-500/20 text-emerald-200'
                    : 'border-slate-700 bg-slate-950 text-slate-300 hover:border-cyan-500/40'
                }`}
              >
                <CheckCircle2 className="h-3 w-3" />
                {completedSet.has(currentSection.sectionId) ? 'Completed' : 'Mark Complete'}
              </button>
            </div>

            {currentSection.sectionType === 'learning_objectives' ? (
              <ul className="list-disc pl-4 space-y-1 text-[11px] text-slate-300">
                {caseDef.learningObjectives.map((obj, i) => (
                  <li key={i}>{obj}</li>
                ))}
              </ul>
            ) : (
              <p className="text-[11px] text-slate-300 leading-relaxed">{currentSection.body}</p>
            )}

            {/* 3D Anatomical Exploration & Structure Identification */}
            {(currentSection.sectionType === 'anatomical_exploration' ||
              currentSection.sectionType === 'structure_identification') && (
              <div className="space-y-1.5 pt-1">
                <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                  3D Anatomical Structures ({genderCheck.availableStructureIds.length}/
                  {caseDef.relevantStructureIds.length} in {gender} model)
                </div>
                {caseDef.relevantStructureIds.map((cid) => {
                  const avail = availableCanonicalIdsForGender.has(cid);
                  return (
                    <div
                      key={cid}
                      className="flex items-center justify-between gap-2 rounded border border-slate-800 bg-slate-950/80 px-2 py-1.5"
                    >
                      <span className="text-[11px] text-slate-200 truncate">
                        {resolveConceptLabel(cid)}
                      </span>
                      {avail ? (
                        <div className="flex items-center gap-1 shrink-0">
                          <button
                            type="button"
                            data-testid={`case-highlight-3d-${cid}`}
                            onClick={() => onHighlightStructure(cid)}
                            className="inline-flex items-center gap-1 rounded border border-amber-500/40 bg-amber-500/15 px-1.5 py-0.5 text-[10px] text-amber-200 hover:bg-amber-500/25"
                          >
                            <Highlighter className="h-2.5 w-2.5" /> Highlight
                          </button>
                          <button
                            type="button"
                            data-testid={`case-inspect-3d-${cid}`}
                            onClick={() => onInspectStructure(cid)}
                            className="inline-flex items-center gap-1 rounded border border-cyan-500/40 bg-cyan-500/15 px-1.5 py-0.5 text-[10px] text-cyan-100 hover:bg-cyan-500/25"
                          >
                            <Box className="h-2.5 w-2.5" /> Inspect
                          </button>
                        </div>
                      ) : (
                        <span className="text-[10px] text-amber-300">Not in {gender} model</span>
                      )}
                    </div>
                  );
                })}
              </div>
            )}

            {/* Physiological Concepts -> Linked Simulation Launch */}
            {currentSection.sectionType === 'physiological_concepts' && (
              <div className="space-y-2 pt-1">
                <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                  Linked Interactive Physiology Simulation
                </div>
                {simRes.availableSimulations.map((sim) => (
                  <button
                    key={sim.simulationId}
                    type="button"
                    data-testid={`case-launch-sim-${sim.simulationId}`}
                    onClick={() => onLaunchSimulation(sim.simulationId)}
                    className="w-full inline-flex items-center justify-center gap-1.5 rounded-md border border-cyan-500/50 bg-cyan-500/20 px-3 py-1.5 text-[11px] font-semibold text-cyan-100 hover:bg-cyan-500/30"
                  >
                    <Activity className="h-3.5 w-3.5" />
                    Launch {sim.title}
                  </button>
                ))}
                {simRes.missingSimulationIds.length > 0 && (
                  <div className="rounded border border-amber-500/30 bg-amber-500/10 p-2 text-[10px] text-amber-200">
                    Some referenced simulations are currently unavailable ({simRes.missingSimulationIds.join(', ')}).
                  </div>
                )}
              </div>
            )}

            {/* Guided Educational Questions */}
            {currentSection.sectionType === 'guided_questions' && (
              <div className="space-y-3 pt-1">
                {caseDef.questions.map((q, qIdx) => {
                  const chosen = selectedOptions[q.questionId] ?? null;
                  const result = submittedResults[q.questionId] ?? null;
                  return (
                    <div
                      key={q.questionId}
                      data-testid={`case-question-${q.questionId}`}
                      className="rounded-md border border-slate-800 bg-slate-950/80 p-2.5 space-y-2"
                    >
                      <div className="flex items-center justify-between gap-2 text-[10px] text-cyan-300 uppercase">
                        <span>Question {qIdx + 1}</span>
                        <span>{q.questionType.replace('_', ' ')}</span>
                      </div>
                      <p className="text-[11px] font-medium text-slate-100">{q.prompt}</p>
                      <div className="space-y-1">
                        {q.options.map((opt) => (
                          <button
                            key={opt.optionId}
                            type="button"
                            data-testid={`case-opt-${q.questionId}-${opt.optionId}`}
                            onClick={() =>
                              setSelectedOptions((prev) => ({
                                ...prev,
                                [q.questionId]: opt.optionId,
                              }))
                            }
                            className={`w-full text-left rounded border px-2 py-1.5 text-[11px] transition ${
                              chosen === opt.optionId
                                ? 'border-cyan-400/70 bg-cyan-500/20 text-cyan-100'
                                : 'border-slate-800 bg-slate-900 text-slate-300 hover:border-slate-700'
                            }`}
                          >
                            {opt.text}
                          </button>
                        ))}
                      </div>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          data-testid={`case-submit-${q.questionId}`}
                          disabled={!chosen}
                          onClick={() => {
                            const ev = evaluateCaseQuestion(q, chosen);
                            setSubmittedResults((prev) => ({
                              ...prev,
                              [q.questionId]: {
                                isCorrect: ev.isCorrect,
                                explanation: ev.explanation,
                              },
                            }));
                            onRecordQuestionAnswered(
                              currentSection.sectionId,
                              q.questionId,
                              ev.isCorrect
                            );
                          }}
                          className="rounded border border-cyan-500/50 bg-cyan-500/20 px-2.5 py-1 text-[10px] font-semibold text-cyan-100 disabled:opacity-40"
                        >
                          Submit Answer
                        </button>
                        {result && (
                          <button
                            type="button"
                            data-testid={`case-retry-${q.questionId}`}
                            onClick={() => {
                              setSelectedOptions((prev) => {
                                const copy = { ...prev };
                                delete copy[q.questionId];
                                return copy;
                              });
                              setSubmittedResults((prev) => {
                                const copy = { ...prev };
                                delete copy[q.questionId];
                                return copy;
                              });
                            }}
                            className="rounded border border-slate-700 bg-slate-900 px-2 py-1 text-[10px] text-slate-300"
                          >
                            Retry
                          </button>
                        )}
                      </div>
                      {result && (
                        <div
                          data-testid={
                            result.isCorrect
                              ? `case-feedback-correct-${q.questionId}`
                              : `case-feedback-incorrect-${q.questionId}`
                          }
                          className={`rounded border p-2 text-[10px] space-y-1 ${
                            result.isCorrect
                              ? 'border-emerald-500/40 bg-emerald-500/15 text-emerald-100'
                              : 'border-rose-500/40 bg-rose-500/15 text-rose-100'
                          }`}
                        >
                          <div className="flex items-center gap-1 font-semibold">
                            {result.isCorrect ? (
                              <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400" />
                            ) : (
                              <XCircle className="h-3.5 w-3.5 text-rose-400" />
                            )}
                            {result.isCorrect ? 'Correct educational answer' : 'Incorrect — review explanation and retry'}
                          </div>
                          <p className="opacity-90">{result.explanation}</p>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}

            {/* Evidence & Limitations */}
            {currentSection.sectionType === 'evidence_explanation' && (
              <div className="space-y-2 pt-1 text-[10px]">
                <div className="font-semibold uppercase tracking-wider text-slate-400">
                  Authoritative Evidence References
                </div>
                {caseDef.evidenceReferences.map((ev, i) => (
                  <a
                    key={i}
                    href={ev.directUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="flex items-center gap-1 text-cyan-300 hover:underline"
                  >
                    <ExternalLink className="h-3 w-3 shrink-0" />
                    <span>
                      {ev.title} ({ev.editionOrPublication}) — {ev.relevantSection} ({ev.licenseOrUsage})
                    </span>
                  </a>
                ))}
                <div className="font-semibold uppercase tracking-wider text-slate-400 pt-1">
                  Known Educational Limitations
                </div>
                <ul className="list-disc pl-4 space-y-0.5 text-amber-200/85">
                  {caseDef.limitations.map((lim, i) => (
                    <li key={i}>{lim}</li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        </div>

        {/* Footer Navigation */}
        <div className="px-3 py-2 border-t border-slate-800 bg-slate-900/80 flex items-center justify-between gap-2">
          <button
            type="button"
            data-testid="case-prev-section-btn"
            disabled={sectionIndex <= 0}
            onClick={() => goToSection(sectionIndex - 1)}
            className="inline-flex items-center gap-1 rounded border border-slate-700 bg-slate-950 px-2.5 py-1 text-[11px] text-slate-200 disabled:opacity-40"
          >
            <ChevronLeft className="h-3.5 w-3.5" /> Previous
          </button>
          <button
            type="button"
            data-testid="case-next-section-btn"
            disabled={sectionIndex >= sections.length - 1}
            onClick={() => goToSection(sectionIndex + 1)}
            className="inline-flex items-center gap-1 rounded border border-cyan-500/40 bg-cyan-500/15 px-2.5 py-1 text-[11px] font-medium text-cyan-100 disabled:opacity-40"
          >
            Next <ChevronRight className="h-3.5 w-3.5" />
          </button>
        </div>
      </aside>
    );
  }
);

AnatomyCaseWorkspace.displayName = 'AnatomyCaseWorkspace';
