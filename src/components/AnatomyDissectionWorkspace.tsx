import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Compass,
  ExternalLink,
  Highlighter,
  Pause,
  Play,
  RotateCcw,
  X,
} from 'lucide-react';
import type { Gender, SystemKey } from '../types/anatomy';
import type {
  AnatomyDissectionDatabase,
  DissectionLessonProgressRecord,
  GuidedDissectionLesson,
  GuidedDissectionStep,
} from '../types/anatomyDissection';
import type { AnatomyRelationshipsDatabase } from '../types/anatomyRelationship';
import {
  computeLayerOpacityForStep,
  computeLayerVisibilityForStep,
  getLessonsForRegion,
  getOrderedLessonSteps,
  getRegionById,
  getSubregions,
  getTopLevelRegions,
} from '../utils/anatomyDissectionEngine';
import { AnatomyLayerNavigator } from './AnatomyLayerNavigator';
import { AnatomyStructureIdentification } from './AnatomyStructureIdentification';

interface AnatomyDissectionWorkspaceProps {
  dissectionDb: AnatomyDissectionDatabase | null;
  relationshipsDb: AnatomyRelationshipsDatabase | null;
  gender: Gender;
  layerVisibility: Record<SystemKey, boolean>;
  layerOpacity: Record<SystemKey, number>;
  selectedCanonicalConceptId: string | null;
  availableCanonicalIdsForGender: Set<string>;
  dissectionProgressByLesson: Record<string, DissectionLessonProgressRecord>;
  exploredRegionIds: string[];
  resolveConceptLabel: (canonicalConceptId: string) => string;
  onToggleSystemVisibility: (sys: SystemKey) => void;
  onSetLayerVisibility: (next: Record<SystemKey, boolean>) => void;
  onSetLayerOpacity: (next: Record<SystemKey, number>) => void;
  onSetSystemOpacity: (sys: SystemKey, opacity: number) => void;
  onRestoreAllLayers: () => void;
  onResetVisualState: () => void;
  onFocusCameraPreset: (preset: {
    target: [number, number, number];
    distance?: number;
    direction?: [number, number, number];
  }) => void;
  onHighlightRelatedConcept: (canonicalConceptId: string | null) => void;
  onRevealExplanation: (canonicalConceptId: string) => void;
  onRecordRegionExplored: (regionId: string) => void;
  onRecordStepProgress: (
    lessonId: string,
    regionId: string,
    stepId: string,
    totalSteps: number,
    options?: { markStepCompleted?: boolean; identifiedConceptId?: string; additionalSeconds?: number }
  ) => void;
  onClose: () => void;
}

export const AnatomyDissectionWorkspace: React.FC<AnatomyDissectionWorkspaceProps> = React.memo(
  ({
    dissectionDb,
    relationshipsDb,
    gender,
    layerVisibility,
    layerOpacity,
    selectedCanonicalConceptId,
    availableCanonicalIdsForGender,
    dissectionProgressByLesson,
    exploredRegionIds,
    resolveConceptLabel,
    onToggleSystemVisibility,
    onSetLayerVisibility,
    onSetLayerOpacity,
    onSetSystemOpacity,
    onRestoreAllLayers,
    onResetVisualState,
    onFocusCameraPreset,
    onHighlightRelatedConcept,
    onRevealExplanation,
    onRecordRegionExplored,
    onRecordStepProgress,
    onClose,
  }) => {
    const topRegions = useMemo(() => getTopLevelRegions(dissectionDb), [dissectionDb]);
    const [selectedRegionId, setSelectedRegionId] = useState<string>('upper_limb');
    const [activeLessonId, setActiveLessonId] = useState<string | null>(null);
    const [stepIndex, setStepIndex] = useState<number>(0);
    const [isPaused, setIsPaused] = useState<boolean>(false);
    const [mobileTab, setMobileTab] = useState<'guide' | 'layers'>('guide');
    const stepStartedAtRef = useRef<number>(Date.now());

    const selectedRegion = useMemo(
      () => getRegionById(dissectionDb, selectedRegionId) ?? topRegions[0] ?? null,
      [dissectionDb, selectedRegionId, topRegions]
    );

    const subregions = useMemo(
      () =>
        selectedRegion
          ? getSubregions(dissectionDb, selectedRegion.parentRegionId ?? selectedRegion.regionId)
          : [],
      [dissectionDb, selectedRegion]
    );

    const regionLessons = useMemo(
      () => (selectedRegion ? getLessonsForRegion(dissectionDb, selectedRegion.regionId) : []),
      [dissectionDb, selectedRegion]
    );

    const activeLesson: GuidedDissectionLesson | null = useMemo(() => {
      if (!dissectionDb || !activeLessonId) return null;
      return dissectionDb.lessons.find((l) => l.lessonId === activeLessonId) ?? null;
    }, [dissectionDb, activeLessonId]);

    const orderedSteps: GuidedDissectionStep[] = useMemo(
      () => getOrderedLessonSteps(activeLesson),
      [activeLesson]
    );

    const currentStep: GuidedDissectionStep | null = orderedSteps[stepIndex] ?? null;

    const relById = useMemo(() => {
      const map = new Map<string, AnatomyRelationshipsDatabase['relationships'][number]>();
      for (const r of relationshipsDb?.relationships ?? []) {
        map.set(r.relationshipId, r);
      }
      return map;
    }, [relationshipsDb]);

    const applyStepVisuals = (step: GuidedDissectionStep, regionId: string) => {
      const nextVis = computeLayerVisibilityForStep(step, layerVisibility);
      const nextOp = computeLayerOpacityForStep(step, layerOpacity);
      onSetLayerVisibility(nextVis);
      onSetLayerOpacity(nextOp);
      const reg = getRegionById(dissectionDb, regionId);
      if (reg?.cameraPreset) {
        onFocusCameraPreset(reg.cameraPreset);
      }
    };

    const handleSelectRegion = (regionId: string) => {
      setSelectedRegionId(regionId);
      setActiveLessonId(null);
      setStepIndex(0);
      setIsPaused(false);
      onRecordRegionExplored(regionId);
      const reg = getRegionById(dissectionDb, regionId);
      if (reg?.cameraPreset) {
        onFocusCameraPreset(reg.cameraPreset);
      }
    };

    const handleStartLesson = (lesson: GuidedDissectionLesson) => {
      const steps = getOrderedLessonSteps(lesson);
      setActiveLessonId(lesson.lessonId);
      setSelectedRegionId(lesson.regionId);
      setStepIndex(0);
      setIsPaused(false);
      stepStartedAtRef.current = Date.now();
      onRecordRegionExplored(lesson.regionId);
      if (steps[0]) {
        applyStepVisuals(steps[0], lesson.regionId);
        onRecordStepProgress(lesson.lessonId, lesson.regionId, steps[0].stepId, steps.length);
      }
    };

    const goToStep = (nextIdx: number) => {
      if (!activeLesson || nextIdx < 0 || nextIdx >= orderedSteps.length) return;
      const elapsedSec = Math.max(0, Math.round((Date.now() - stepStartedAtRef.current) / 1000));
      if (currentStep) {
        onRecordStepProgress(
          activeLesson.lessonId,
          activeLesson.regionId,
          currentStep.stepId,
          orderedSteps.length,
          { additionalSeconds: elapsedSec }
        );
      }
      stepStartedAtRef.current = Date.now();
      setStepIndex(nextIdx);
      setIsPaused(false);
      applyStepVisuals(orderedSteps[nextIdx], activeLesson.regionId);
      onRecordStepProgress(
        activeLesson.lessonId,
        activeLesson.regionId,
        orderedSteps[nextIdx].stepId,
        orderedSteps.length
      );
    };

    const handleRestartLesson = () => {
      if (!activeLesson) return;
      goToStep(0);
    };

    const handleResetRegion = () => {
      onResetVisualState();
      if (selectedRegion?.cameraPreset) {
        onFocusCameraPreset(selectedRegion.cameraPreset);
      }
    };

    useEffect(() => {
      return () => {
        onHighlightRelatedConcept(null);
      };
    }, [onHighlightRelatedConcept]);

    if (!dissectionDb || !selectedRegion) {
      return null;
    }

    const activeLessonProgress = activeLesson
      ? dissectionProgressByLesson[activeLesson.lessonId]
      : undefined;

    return (
      <aside
        data-testid="anatomy-dissection-workspace"
        className="w-full md:w-[390px] max-w-full bg-slate-950/95 border-l border-slate-800 flex flex-col h-full overflow-hidden text-slate-100 shrink-0 z-20"
      >
        {/* Header */}
        <div className="px-3.5 py-2.5 border-b border-slate-800 flex items-center justify-between gap-2 bg-slate-900/80">
          <div className="min-w-0">
            <div className="flex items-center gap-1.5">
              <Compass className="h-4 w-4 text-cyan-400 shrink-0" />
              <h2 className="text-xs font-bold tracking-tight text-white truncate">
                Guided Dissection Lab
              </h2>
            </div>
            <p className="text-[10px] text-slate-400 truncate">
              Educational exploration sequence · Pending clinical review
            </p>
          </div>
          <div className="flex items-center gap-1 shrink-0">
            <button
              type="button"
              data-testid="dissection-reset-visual-btn"
              onClick={onResetVisualState}
              className="rounded border border-slate-700 bg-slate-900 p-1 text-slate-300 hover:text-white"
              title="Reset visual state"
            >
              <RotateCcw className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              data-testid="close-dissection-workspace-btn"
              onClick={onClose}
              className="rounded border border-slate-700 bg-slate-900 p-1 text-slate-300 hover:text-white"
              title="Exit Guided Dissection Lab"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>

        {/* Mobile Sub-Tabs */}
        <div className="flex md:hidden border-b border-slate-800 bg-slate-900/50 text-[11px]">
          <button
            type="button"
            onClick={() => setMobileTab('guide')}
            className={`flex-1 py-1.5 font-medium ${
              mobileTab === 'guide'
                ? 'text-cyan-300 border-b-2 border-cyan-400'
                : 'text-slate-400'
            }`}
          >
            Region &amp; Guide
          </button>
          <button
            type="button"
            onClick={() => setMobileTab('layers')}
            className={`flex-1 py-1.5 font-medium ${
              mobileTab === 'layers'
                ? 'text-cyan-300 border-b-2 border-cyan-400'
                : 'text-slate-400'
            }`}
          >
            Layers ({selectedRegion.layers.filter((l) => l.representationMode !== 'not_available').length})
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain p-3 pb-[calc(5rem+env(safe-area-inset-bottom))] lg:pb-3 space-y-3">
          {/* Governance Notice */}
          <div className="rounded-md border border-slate-800 bg-slate-900/60 px-2.5 py-1.5 text-[10px] text-slate-400 leading-relaxed">
            Educational activity only (not an accredited medical training or clinical competency
            system). Surface transparency does not modify 3D geometry.
          </div>

          {/* Region Selector */}
          <div className={mobileTab === 'layers' ? 'hidden md:block space-y-2' : 'space-y-2'}>
            <div className="flex items-center justify-between text-[10px] uppercase tracking-wider text-slate-400 font-semibold">
              <span>Anatomical Region ({topRegions.length})</span>
              <span>Explored: {exploredRegionIds.length}</span>
            </div>
            <div className="grid grid-cols-2 gap-1.5">
              {topRegions.map((reg) => {
                const isSelected =
                  selectedRegion.regionId === reg.regionId ||
                  selectedRegion.parentRegionId === reg.regionId;
                return (
                  <button
                    key={reg.regionId}
                    type="button"
                    data-testid={`region-btn-${reg.regionId}`}
                    onClick={() => handleSelectRegion(reg.regionId)}
                    className={`rounded-md border px-2 py-1.5 text-left text-[11px] font-medium transition ${
                      isSelected
                        ? 'border-cyan-500/60 bg-cyan-500/15 text-cyan-100'
                        : 'border-slate-800 bg-slate-900/70 text-slate-300 hover:border-slate-700'
                    }`}
                  >
                    {reg.regionName}
                  </button>
                );
              })}
            </div>

            {subregions.length > 0 && (
              <div className="flex flex-wrap gap-1 pt-0.5">
                {subregions.map((sub) => (
                  <button
                    key={sub.regionId}
                    type="button"
                    data-testid={`subregion-btn-${sub.regionId}`}
                    onClick={() => handleSelectRegion(sub.regionId)}
                    className={`rounded-full border px-2 py-0.5 text-[10px] ${
                      selectedRegion.regionId === sub.regionId
                        ? 'border-cyan-400/60 bg-cyan-500/20 text-cyan-100'
                        : 'border-slate-800 bg-slate-900 text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    {sub.regionName}
                  </button>
                ))}
              </div>
            )}

            <div className="rounded-md border border-slate-800 bg-slate-900/50 p-2 text-[11px] text-slate-300">
              <div className="flex items-center justify-between gap-2">
                <span className="font-semibold text-white">{selectedRegion.regionName}</span>
                <span className="rounded-full border border-slate-700 bg-slate-950 px-1.5 py-0.5 text-[9px] uppercase text-slate-300">
                  {selectedRegion.developmentStatus.replace('_', ' ')}
                </span>
              </div>
              <p className="mt-1 text-[10px] text-slate-400 leading-relaxed">
                {selectedRegion.coverageNote}
              </p>
            </div>
          </div>

          {/* Active Guided Lesson OR Lesson Picker */}
          <div className={mobileTab === 'layers' ? 'hidden md:block space-y-2.5' : 'space-y-2.5'}>
            {!activeLesson ? (
              <div className="space-y-2">
                <div className="text-[10px] uppercase tracking-wider text-slate-400 font-semibold">
                  Guided Exploration Lessons ({regionLessons.length})
                </div>
                {regionLessons.length === 0 ? (
                  <div className="rounded-lg border border-slate-800 bg-slate-900/50 p-3 text-[11px] italic text-slate-400">
                    Guided exploration lessons for this region are under development. You can still
                    explore available layers below.
                  </div>
                ) : (
                  regionLessons.map((lesson) => {
                    const prog = dissectionProgressByLesson[lesson.lessonId];
                    const doneCount = prog?.completedStepIds.length ?? 0;
                    return (
                      <div
                        key={lesson.lessonId}
                        data-testid={`dissection-lesson-card-${lesson.lessonId}`}
                        className="rounded-lg border border-slate-800 bg-slate-900/80 p-3 space-y-2"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <div className="text-xs font-semibold text-white">{lesson.title}</div>
                            <p className="text-[10px] text-slate-400 mt-0.5">{lesson.overview}</p>
                          </div>
                          <span className="shrink-0 rounded-full border border-slate-700 bg-slate-950 px-1.5 py-0.5 text-[9px] text-cyan-300">
                            {doneCount}/{lesson.steps.length} steps
                          </span>
                        </div>
                        <ul className="list-disc pl-4 space-y-0.5 text-[10px] text-slate-300">
                          {lesson.learningObjectives.map((obj, idx) => (
                            <li key={idx}>{obj}</li>
                          ))}
                        </ul>
                        <button
                          type="button"
                          data-testid={`start-dissection-lesson-${lesson.lessonId}`}
                          onClick={() => handleStartLesson(lesson)}
                          className="w-full inline-flex items-center justify-center gap-1.5 rounded-md border border-cyan-500/50 bg-cyan-500/20 px-3 py-1.5 text-[11px] font-semibold text-cyan-100 hover:bg-cyan-500/30"
                        >
                          <Play className="h-3.5 w-3.5" />
                          {doneCount > 0 ? 'Resume Guided Exploration' : 'Start Guided Exploration'}
                        </button>
                      </div>
                    );
                  })
                )}
              </div>
            ) : (
              <div
                data-testid="active-dissection-session"
                className="rounded-lg border border-cyan-500/30 bg-slate-900/90 p-3 space-y-2.5"
              >
                {/* Lesson Progress Header */}
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="text-xs font-bold text-white">{activeLesson.title}</div>
                    <div className="text-[10px] text-cyan-300 mt-0.5">
                      Step {stepIndex + 1} of {orderedSteps.length}
                      {activeLessonProgress?.completed ? ' · Completed' : ''}
                    </div>
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      data-testid="dissection-pause-resume-btn"
                      onClick={() => setIsPaused((p) => !p)}
                      className="rounded border border-slate-700 bg-slate-950 px-1.5 py-0.5 text-[10px] text-slate-300 hover:text-white inline-flex items-center gap-1"
                    >
                      {isPaused ? <Play className="h-2.5 w-2.5" /> : <Pause className="h-2.5 w-2.5" />}
                      {isPaused ? 'Resume' : 'Pause'}
                    </button>
                    <button
                      type="button"
                      data-testid="dissection-restart-btn"
                      onClick={handleRestartLesson}
                      className="rounded border border-slate-700 bg-slate-950 px-1.5 py-0.5 text-[10px] text-slate-300 hover:text-white"
                    >
                      Restart
                    </button>
                    <button
                      type="button"
                      data-testid="dissection-exit-lesson-btn"
                      onClick={() => {
                        setActiveLessonId(null);
                        onHighlightRelatedConcept(null);
                      }}
                      className="rounded border border-slate-700 bg-slate-950 px-1.5 py-0.5 text-[10px] text-slate-400 hover:text-white"
                    >
                      Exit
                    </button>
                  </div>
                </div>

                {/* Progress Bar */}
                <div className="h-1.5 w-full rounded-full bg-slate-800 overflow-hidden">
                  <div
                    className="h-full bg-cyan-400 transition-all"
                    style={{
                      width: `${Math.round(((stepIndex + 1) / Math.max(1, orderedSteps.length)) * 100)}%`,
                    }}
                  />
                </div>

                {isPaused ? (
                  <div
                    data-testid="dissection-paused-banner"
                    className="rounded-md border border-amber-500/30 bg-amber-500/10 p-2.5 text-[11px] text-amber-200"
                  >
                    Guided exploration paused. Your progress is saved locally — click{' '}
                    <strong>Resume</strong> to continue.
                  </div>
                ) : (
                  currentStep && (
                    <div className="space-y-2.5">
                      <div className="text-xs font-semibold text-cyan-100">{currentStep.title}</div>

                      <AnatomyStructureIdentification
                        step={currentStep}
                        gender={gender}
                        selectedCanonicalConceptId={selectedCanonicalConceptId}
                        availableCanonicalIdsForGender={availableCanonicalIdsForGender}
                        resolveConceptLabel={resolveConceptLabel}
                        onIdentifiedCorrect={(cid) => {
                          onRecordStepProgress(
                            activeLesson.lessonId,
                            activeLesson.regionId,
                            currentStep.stepId,
                            orderedSteps.length,
                            { markStepCompleted: true, identifiedConceptId: cid }
                          );
                        }}
                        onRevealExplanation={(cid) => onRevealExplanation(cid)}
                        onSkipStep={() => {
                          if (stepIndex + 1 < orderedSteps.length) {
                            goToStep(stepIndex + 1);
                          }
                        }}
                        onNextStep={() => goToStep(stepIndex + 1)}
                        hasNextStep={stepIndex + 1 < orderedSteps.length}
                      />

                      {/* Relevant Relationships */}
                      {currentStep.relationshipReferences.length > 0 && (
                        <div className="rounded-md border border-slate-800 bg-slate-950/70 p-2 space-y-1.5">
                          <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                            Related Anatomical Connections
                          </div>
                          {currentStep.relationshipReferences.map((rid) => {
                            const rel = relById.get(rid);
                            if (!rel) return null;
                            const targetCid =
                              rel.sourceConceptId === currentStep.targetStructureIds[0]
                                ? rel.targetConceptId
                                : rel.sourceConceptId;
                            return (
                              <div
                                key={rid}
                                className="flex items-center justify-between gap-2 text-[10px] text-slate-300"
                              >
                                <span className="truncate">
                                  {resolveConceptLabel(rel.sourceConceptId)} →{' '}
                                  {resolveConceptLabel(rel.targetConceptId)}
                                </span>
                                {availableCanonicalIdsForGender.has(targetCid) && (
                                  <button
                                    type="button"
                                    data-testid={`dissection-highlight-rel-${targetCid}`}
                                    onClick={() => onHighlightRelatedConcept(targetCid)}
                                    className="inline-flex items-center gap-1 rounded border border-amber-500/40 bg-amber-500/15 px-1.5 py-0.5 text-[9px] text-amber-200 hover:bg-amber-500/25 shrink-0"
                                  >
                                    <Highlighter className="h-2.5 w-2.5" />
                                    Highlight
                                  </button>
                                )}
                              </div>
                            );
                          })}
                        </div>
                      )}

                      {/* Evidence References */}
                      {currentStep.evidenceReferences.length > 0 && (
                        <div className="space-y-1">
                          {currentStep.evidenceReferences.map((ev, i) => (
                            <a
                              key={i}
                              href={ev.directUrl}
                              target="_blank"
                              rel="noreferrer"
                              className="inline-flex items-center gap-1 text-[10px] text-cyan-300 hover:underline"
                            >
                              <ExternalLink className="h-2.5 w-2.5" />
                              {ev.title} — {ev.relevantSection} ({ev.licenseOrUsage})
                            </a>
                          ))}
                        </div>
                      )}
                    </div>
                  )
                )}

                {/* Previous / Next Controls */}
                <div className="flex items-center justify-between pt-1 border-t border-slate-800">
                  <button
                    type="button"
                    data-testid="dissection-prev-step-btn"
                    disabled={stepIndex <= 0}
                    onClick={() => goToStep(stepIndex - 1)}
                    className="inline-flex items-center gap-1 rounded border border-slate-700 bg-slate-950 px-2.5 py-1 text-[11px] text-slate-200 disabled:opacity-40 hover:border-slate-600"
                  >
                    <ChevronLeft className="h-3.5 w-3.5" />
                    Previous
                  </button>
                  <button
                    type="button"
                    data-testid="dissection-next-step-btn"
                    disabled={stepIndex >= orderedSteps.length - 1}
                    onClick={() => goToStep(stepIndex + 1)}
                    className="inline-flex items-center gap-1 rounded border border-cyan-500/40 bg-cyan-500/15 px-2.5 py-1 text-[11px] font-medium text-cyan-100 disabled:opacity-40 hover:bg-cyan-500/25"
                  >
                    Next
                    <ChevronRight className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* Layer Navigator */}
          <div className={mobileTab === 'guide' ? 'hidden md:block' : 'block'}>
            <AnatomyLayerNavigator
              region={selectedRegion}
              layerVisibility={layerVisibility}
              layerOpacity={layerOpacity}
              onToggleSystemVisibility={onToggleSystemVisibility}
              onSetLayerVisibility={onSetLayerVisibility}
              onSetSystemOpacity={onSetSystemOpacity}
              onRestoreAllLayers={onRestoreAllLayers}
              onResetRegion={handleResetRegion}
            />
          </div>
        </div>
      </aside>
    );
  }
);

AnatomyDissectionWorkspace.displayName = 'AnatomyDissectionWorkspace';
