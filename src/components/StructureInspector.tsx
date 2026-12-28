import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowRight,
  BookOpen,
  CheckSquare,
  ChevronDown,
  ChevronUp,
  Crosshair,
  ExternalLink,
  Eye,
  EyeOff,
  Focus,
  GitFork,
  Info,
  Maximize2,
  Minimize2,
  ShieldCheck,
  Square,
  Stethoscope,
  Tag,
  X,
} from 'lucide-react';
import { AnatomyStructure, Gender, SYSTEM_MAP, SystemKey } from '../types/anatomy';
import type {
  LanguageMode,
  SomaliLocalizationDatabase,
  SourceCitation,
  TerminologyRegistryRecord,
  VerificationStatus,
} from '../types/terminology';
import type {
  AnatomyExplanationRecord,
  ExplanationReviewState,
} from '../types/anatomyExplanation';
import {
  classifyMuscularStructure,
  MUSCLE_SUBCATEGORY_MAP,
} from '../utils/muscleCategories';
import { resolveLocalizedPresentation } from '../utils/somaliLocalization';
import type { IndexedRelationshipGraph } from '../utils/anatomyRelationshipGraph';
import type { AnatomyLearningProgress } from '../utils/anatomyLearningProgress';
import { AnatomyRelationshipsPanel } from './AnatomyRelationshipsPanel';
import {
  AnatomyKnowledgeCheck,
  type AnatomyKnowledgeCheckQuestion,
} from './AnatomyKnowledgeCheck';
import { Badge, type BadgeTone } from './ui/Badge';
import { Tabs, type TabItem } from './ui/Tabs';

export type StructureInspectorTab = 'overview' | 'learn' | 'relationships' | 'clinical';
export type SheetDisplayMode = 'peek' | 'expanded' | 'minimized';

export interface StructureInspectorProps {
  gender: Gender;
  languageMode: LanguageMode;
  selectedId: string | null;
  selectedSystem: SystemKey | null;
  structure: AnatomyStructure | null;
  registryRecord: TerminologyRegistryRecord | null;
  explanationRecord: AnatomyExplanationRecord | null;
  questionForConcept: AnatomyKnowledgeCheckQuestion | null;
  relationshipGraph: IndexedRelationshipGraph;
  availableCanonicalIdsForGender: Set<string>;
  highlightedRelatedConceptId: string | null;
  originConceptId: string | null;
  resolveConceptLabel: (cid: string) => string;
  somaliDb: SomaliLocalizationDatabase | null;
  somaliLoadError: boolean;
  citations: Record<string, SourceCitation>;
  progress: AnatomyLearningProgress;
  isHidden: boolean;
  isIsolated: boolean;
  showCallout: boolean;
  availableNextConceptId: string | null;
  availableNextConceptName: string | null;
  onClose: () => void;
  onToggleHide: (id: string) => void;
  onToggleIsolate: (id: string) => void;
  onFocusStructure: (structure: AnatomyStructure) => void;
  onToggleCallout: () => void;
  onToggleSectionCompleted: (canonicalConceptId: string, sectionKey: string) => void;
  onRecordAttempt: (questionId: string, isCorrect: boolean) => void;
  onHighlightRelatedConcept: (cid: string | null) => void;
  onFocusAndInspectRelated: (cid: string) => void;
  onReturnToOriginal: () => void;
  onNavigateToConcept: (canonicalConceptId: string) => void;
}

function verificationToneAndLabel(status: VerificationStatus): { label: string; tone: BadgeTone } {
  switch (status) {
    case 'clinically_reviewed':
      return { label: 'Clinically reviewed', tone: 'success' };
    case 'source_verified':
      return { label: 'Source verified', tone: 'info' };
    case 'needs_review':
      return { label: 'Needs review', tone: 'warning' };
    default:
      return { label: 'Not yet reviewed', tone: 'warning' };
  }
}

function explanationToneAndLabel(state: ExplanationReviewState): { label: string; tone: BadgeTone } {
  switch (state) {
    case 'clinically_reviewed':
      return { label: 'Clinically reviewed', tone: 'success' };
    case 'evidence_available':
      return { label: 'Evidence available', tone: 'info' };
    case 'research_in_progress':
      return { label: 'Research in progress', tone: 'info' };
    case 'pending_clinical_review':
      return { label: 'Pending clinical review', tone: 'warning' };
    default:
      return { label: 'Not started', tone: 'neutral' };
  }
}

function formatCategory(cat?: string): string {
  if (!cat) return 'Anatomical structure';
  return cat.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());
}

function formatBodyRegion(region?: string | null): string {
  if (!region) return 'Not yet curated';
  return region.replace(/_/g, ' & ').replace(/\b\w/g, (c) => c.toUpperCase());
}

export const StructureInspector: React.FC<StructureInspectorProps> = React.memo(
  ({
    gender,
    languageMode,
    selectedId,
    selectedSystem,
    structure,
    registryRecord,
    explanationRecord,
    questionForConcept,
    relationshipGraph,
    availableCanonicalIdsForGender,
    highlightedRelatedConceptId,
    originConceptId,
    resolveConceptLabel,
    somaliDb,
    somaliLoadError,
    citations,
    progress,
    isHidden,
    isIsolated,
    showCallout,
    availableNextConceptId,
    availableNextConceptName,
    onClose,
    onToggleHide,
    onToggleIsolate,
    onFocusStructure,
    onToggleCallout,
    onToggleSectionCompleted,
    onRecordAttempt,
    onHighlightRelatedConcept,
    onFocusAndInspectRelated,
    onReturnToOriginal,
    onNavigateToConcept,
  }) => {
    const [activeTab, setActiveTab] = useState<StructureInspectorTab>('overview');
    const [sheetMode, setSheetMode] = useState<SheetDisplayMode>('peek');
    const [provenanceOpen, setProvenanceOpen] = useState<boolean>(false);

    // Reset collapsible provenance drawer when selecting a different structure; persist activeTab deterministically
    useEffect(() => {
      setProvenanceOpen(false);
      if (selectedId && sheetMode === 'minimized') {
        setSheetMode('peek');
      }
    }, [selectedId]);

    // Escape key minimizes or closes inspector cleanly
    useEffect(() => {
      if (!selectedId) return;
      const onKeyDown = (e: KeyboardEvent) => {
        if (e.key === 'Escape') {
          if (sheetMode === 'expanded') {
            setSheetMode('peek');
          } else {
            onClose();
          }
        }
      };
      window.addEventListener('keydown', onKeyDown);
      return () => window.removeEventListener('keydown', onKeyDown);
    }, [selectedId, sheetMode, onClose]);

    const resolvedCitations = useMemo(() => {
      const list: SourceCitation[] = [];
      if (!registryRecord || !citations) return list;
      const seen = new Set<string>();
      for (const cid of [
        ...registryRecord.terminologyCitationIds,
        ...registryRecord.clinicalCitationIds,
        registryRecord.licenceCitationId,
      ]) {
        if (cid && !seen.has(cid) && citations[cid]) {
          seen.add(cid);
          list.push(citations[cid]);
        }
      }
      return list;
    }, [registryRecord, citations]);

    if (!selectedId) return null;

    const sysKey =
      explanationRecord?.anatomicalSystem ??
      structure?.system ??
      selectedSystem ??
      registryRecord?.system ??
      'skeleton';
    const sysCfg = SYSTEM_MAP[sysKey] ?? SYSTEM_MAP.skeleton;

    const muscleSubcategoryLabel =
      gender === 'male' && sysKey === 'muscles'
        ? MUSCLE_SUBCATEGORY_MAP[classifyMuscularStructure(selectedId)].label
        : null;

    const localized = resolveLocalizedPresentation(
      structure,
      selectedId,
      registryRecord,
      somaliDb ?? null,
      citations,
      languageMode
    );

    const canonicalConceptId = registryRecord?.canonicalConceptId ?? null;
    const terminologyStatus: VerificationStatus =
      registryRecord?.terminologyStatus ?? 'unreviewed_auto';
    const clinicalStatus: VerificationStatus =
      registryRecord?.clinicalReviewStatus ?? 'unreviewed_auto';
    const termBadge = verificationToneAndLabel(terminologyStatus);
    const clinBadge = explanationRecord
      ? explanationToneAndLabel(explanationRecord.clinicalReviewStatus)
      : verificationToneAndLabel(clinicalStatus);

    const hasVerifiedLatin =
      registryRecord?.latinDisplayPolicy === 'show_verified' &&
      Boolean(registryRecord.verifiedLatinTerm) &&
      (terminologyStatus === 'source_verified' || terminologyStatus === 'clinically_reviewed') &&
      registryRecord.terminologyCitationIds.length > 0;

    const categoryLabel =
      explanationRecord?.anatomicalCategory ?? formatCategory(registryRecord?.structureCategory);
    const bodyRegionLabel =
      explanationRecord?.bodyRegion ?? formatBodyRegion(registryRecord?.bodyRegion);

    const completedSections = canonicalConceptId
      ? progress.completedSectionsByConcept[canonicalConceptId] ?? []
      : [];

    const learnSections: { key: string; title: string; content: string }[] = [];
    if (explanationRecord) {
      if (explanationRecord.anatomicalDescription) {
        learnSections.push({
          key: 'overview',
          title: 'Overview',
          content: explanationRecord.anatomicalDescription,
        });
      }
      if (explanationRecord.anatomicalLocation) {
        learnSections.push({
          key: 'location',
          title: 'Anatomical Location',
          content: explanationRecord.anatomicalLocation,
        });
      }
      if (explanationRecord.primaryFunction) {
        learnSections.push({
          key: 'function',
          title: 'Primary Function',
          content: explanationRecord.primaryFunction,
        });
      }
      if (explanationRecord.anatomicalRelationships) {
        learnSections.push({
          key: 'relationships',
          title: 'Anatomical Relationships',
          content: explanationRecord.anatomicalRelationships,
        });
      }
      if (explanationRecord.bloodSupply) {
        learnSections.push({
          key: 'bloodSupply',
          title: 'Blood Supply',
          content: explanationRecord.bloodSupply,
        });
      }
      if (explanationRecord.nerveSupply) {
        learnSections.push({
          key: 'nerveSupply',
          title: 'Nerve Supply',
          content: explanationRecord.nerveSupply,
        });
      }
    }

    const tabItems: TabItem<StructureInspectorTab>[] = [
      { id: 'overview', label: 'Overview', icon: <Info className="h-3.5 w-3.5" />, testId: 'inspector-tab-overview' },
      { id: 'learn', label: 'Learn', icon: <BookOpen className="h-3.5 w-3.5" />, testId: 'inspector-tab-learn' },
      { id: 'relationships', label: 'Relationships', icon: <GitFork className="h-3.5 w-3.5" />, testId: 'inspector-tab-relationships' },
      { id: 'clinical', label: 'Clinical', icon: <Stethoscope className="h-3.5 w-3.5" />, testId: 'inspector-tab-clinical' },
    ];

    // Minimized accessible chip (keeps structure selected while giving 100% 3D viewport unobstructed)
    if (sheetMode === 'minimized') {
      return (
        <div
          data-testid="inspector-minimized-chip"
          className="fixed bottom-16 right-3 z-30 flex items-center gap-2 rounded-full border border-[var(--accent-border)] bg-[var(--bg-surface)]/95 pl-3.5 pr-1.5 py-1.5 shadow-xl backdrop-blur-md lg:bottom-4 lg:right-4"
        >
          <span
            className="h-2.5 w-2.5 rounded-full shrink-0"
            style={{ backgroundColor: sysCfg.color }}
          />
          <button
            type="button"
            data-testid="inspector-restore-btn"
            onClick={() => setSheetMode('peek')}
            className="min-h-[36px] text-xs font-semibold text-[var(--text-primary)] hover:text-[var(--accent-primary)] truncate max-w-[180px]"
          >
            {localized.primaryTitle}
          </button>
          <button
            type="button"
            onClick={() => setSheetMode('peek')}
            aria-label="Restore structure inspector"
            className="inline-flex min-h-[36px] min-w-[36px] items-center justify-center rounded-full bg-[var(--bg-subtle)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
          >
            <Maximize2 className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            data-testid="inspector-close-btn"
            onClick={onClose}
            aria-label="Close structure inspector"
            className="inline-flex min-h-[36px] min-w-[36px] items-center justify-center rounded-full bg-[var(--bg-subtle)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      );
    }

    const mobileHeightClass = sheetMode === 'expanded' ? 'h-[85vh]' : 'h-[55vh]';

    return (
      <aside
        data-testid="structure-inspector"
        data-selected-id={selectedId}
        data-canonical-id={canonicalConceptId ?? selectedId}
        aria-label="Selected structure inspector"
        className={`fixed inset-x-0 bottom-14 z-30 flex flex-col border-t border-[var(--border-default)] bg-[var(--bg-surface)] text-[var(--text-primary)] shadow-2xl rounded-t-2xl transition-[height] duration-200 ${mobileHeightClass} lg:static lg:inset-auto lg:bottom-auto lg:h-full lg:w-[380px] lg:max-w-[40vw] lg:shrink-0 lg:rounded-none lg:border-t-0 lg:border-l lg:shadow-none`}
      >
        {/* Single Unified Header */}
        <div className="flex items-start justify-between gap-2 border-b border-[var(--border-default)] px-4 py-3">
          <div className="min-w-0 space-y-1">
            <div className="flex flex-wrap items-center gap-1.5">
              <Badge tone="info">
                <span
                  className="h-2 w-2 rounded-full"
                  style={{ backgroundColor: sysCfg.color }}
                />
                {sysCfg.shortLabel}
              </Badge>
              {muscleSubcategoryLabel && <Badge tone="neutral">{muscleSubcategoryLabel}</Badge>}
              {structure?.side && <Badge tone="neutral">{structure.side}</Badge>}
            </div>

            <h2
              data-testid="inspector-structure-title"
              className="text-base font-bold tracking-tight text-[var(--text-primary)] leading-snug break-words"
            >
              {localized.primaryTitle}
            </h2>

            <p className="text-xs italic text-[var(--text-muted)]">
              {hasVerifiedLatin
                ? registryRecord?.verifiedLatinTerm
                : 'Latin terminology under review'}
            </p>

            {localized.secondarySomaliTitle && (
              <div className="text-xs font-medium text-[var(--accent-text)]">
                {localized.secondarySomaliTitle}
              </div>
            )}
            {localized.somaliBadgeLabel && (
              <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
                <Badge tone={localized.isReviewedSomali ? 'success' : 'neutral'}>
                  {localized.somaliBadgeLabel}
                </Badge>
                {somaliLoadError && (
                  <span className="text-[11px] text-amber-600 dark:text-amber-300">
                    English fallback active
                  </span>
                )}
              </div>
            )}
          </div>

          {/* Accessible Expand / Minimize / Close Controls (>= 44x44 touch on mobile) */}
          <div className="flex items-center gap-1 shrink-0">
            <button
              type="button"
              data-testid="inspector-expand-btn"
              onClick={() => setSheetMode((m) => (m === 'expanded' ? 'peek' : 'expanded'))}
              aria-label={sheetMode === 'expanded' ? 'Collapse sheet' : 'Expand sheet'}
              className="inline-flex lg:hidden min-h-[44px] min-w-[44px] items-center justify-center rounded-lg border border-[var(--border-default)] bg-[var(--bg-subtle)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
            >
              {sheetMode === 'expanded' ? (
                <ChevronDown className="h-4 w-4" />
              ) : (
                <ChevronUp className="h-4 w-4" />
              )}
            </button>
            <button
              type="button"
              data-testid="inspector-minimize-btn"
              onClick={() => setSheetMode('minimized')}
              aria-label="Minimize inspector"
              title="Minimize inspector"
              className="inline-flex min-h-[44px] min-w-[44px] lg:min-h-[36px] lg:min-w-[36px] items-center justify-center rounded-lg border border-[var(--border-default)] bg-[var(--bg-subtle)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
            >
              <Minimize2 className="h-4 w-4" />
            </button>
            <button
              type="button"
              data-testid="inspector-close-btn"
              onClick={onClose}
              aria-label="Close inspector"
              title="Close inspector"
              className="inline-flex min-h-[44px] min-w-[44px] lg:min-h-[36px] lg:min-w-[36px] items-center justify-center rounded-lg border border-[var(--border-default)] bg-[var(--bg-subtle)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* 4 Primary Clinical Tabs */}
        <Tabs
          items={tabItems}
          activeId={activeTab}
          onChange={setActiveTab}
          ariaLabel="Structure inspector sections"
        />

        {/* Scrollable Tab Body */}
        <div
          role="tabpanel"
          aria-label={`${activeTab} section`}
          className="flex-1 overflow-y-auto px-4 py-4 space-y-4 text-xs"
        >
          {/* TAB 1: OVERVIEW */}
          {activeTab === 'overview' && (
            <div data-testid="inspector-panel-overview" className="space-y-4">
              {/* Structure 3D Actions */}
              <section aria-label="Structure 3D controls" className="space-y-2">
                <div className="text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                  3D Structure Actions
                </div>
                <div className="grid grid-cols-2 gap-2">
                  {structure && (
                    <button
                      type="button"
                      data-testid="inspector-action-focus"
                      onClick={() => onFocusStructure(structure)}
                      className="inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded-lg border border-[var(--border-default)] bg-[var(--bg-subtle)] px-3 py-2 text-xs font-medium text-[var(--text-primary)] transition hover:border-[var(--accent-border)]"
                    >
                      <Crosshair className="h-3.5 w-3.5 text-[var(--accent-primary)]" />
                      Focus
                    </button>
                  )}
                  <button
                    type="button"
                    data-testid="inspector-action-isolate"
                    onClick={() => onToggleIsolate(selectedId)}
                    className={`inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded-lg border px-3 py-2 text-xs font-medium transition ${
                      isIsolated
                        ? 'border-[var(--accent-border)] bg-[var(--accent-soft)] text-[var(--accent-text)]'
                        : 'border-[var(--border-default)] bg-[var(--bg-subtle)] text-[var(--text-primary)] hover:border-[var(--accent-border)]'
                    }`}
                  >
                    <Focus className="h-3.5 w-3.5" />
                    {isIsolated ? 'Exit Isolate' : 'Isolate'}
                  </button>
                  <button
                    type="button"
                    data-testid="inspector-action-hide"
                    onClick={() => onToggleHide(selectedId)}
                    className={`inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded-lg border px-3 py-2 text-xs font-medium transition ${
                      isHidden
                        ? 'border-amber-500/45 bg-amber-500/15 text-amber-700 dark:text-amber-200'
                        : 'border-[var(--border-default)] bg-[var(--bg-subtle)] text-[var(--text-primary)] hover:border-[var(--accent-border)]'
                    }`}
                  >
                    {isHidden ? <Eye className="h-3.5 w-3.5" /> : <EyeOff className="h-3.5 w-3.5" />}
                    {isHidden ? 'Unhide' : 'Hide'}
                  </button>
                  <button
                    type="button"
                    data-testid="inspector-action-label"
                    onClick={onToggleCallout}
                    className={`inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded-lg border px-3 py-2 text-xs font-medium transition ${
                      showCallout
                        ? 'border-[var(--accent-border)] bg-[var(--accent-soft)] text-[var(--accent-text)]'
                        : 'border-[var(--border-default)] bg-[var(--bg-subtle)] text-[var(--text-secondary)]'
                    }`}
                  >
                    <Tag className="h-3.5 w-3.5" />
                    {showCallout ? 'Hide Label' : 'Show Label'}
                  </button>
                </div>
              </section>

              {/* Anatomical Classification */}
              <section className="rounded-xl border border-[var(--border-default)] bg-[var(--bg-subtle)] p-3.5 space-y-2.5">
                <div className="text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                  Anatomical Classification
                </div>
                <dl className="grid grid-cols-2 gap-x-3 gap-y-2 text-xs">
                  <div>
                    <dt className="text-[11px] text-[var(--text-muted)]">System</dt>
                    <dd className="font-medium text-[var(--text-primary)]">
                      {structure?.systemLabel ?? sysCfg.label}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-[11px] text-[var(--text-muted)]">Category</dt>
                    <dd className="font-medium text-[var(--text-primary)]">{categoryLabel}</dd>
                  </div>
                  <div>
                    <dt className="text-[11px] text-[var(--text-muted)]">Body Region</dt>
                    <dd className="font-medium text-[var(--text-primary)]">{bodyRegionLabel}</dd>
                  </div>
                  <div>
                    <dt className="text-[11px] text-[var(--text-muted)]">Laterality</dt>
                    <dd className="font-medium text-[var(--text-primary)] capitalize">
                      {structure?.side ?? 'Midline / Unspecified'}
                    </dd>
                  </div>
                </dl>
              </section>

              {/* Summary Definition */}
              <section className="rounded-xl border border-[var(--border-default)] bg-[var(--bg-subtle)] p-3.5 space-y-1.5">
                <div className="text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                  Summary
                </div>
                <p className="whitespace-pre-line text-xs leading-relaxed text-[var(--text-secondary)]">
                  {(languageMode !== 'en' && localized.somaliExplanation) ||
                    explanationRecord?.anatomicalDescription ||
                    structure?.definition ||
                    'No detailed anatomical summary available for this structure yet.'}
                </p>
              </section>
            </div>
          )}

          {/* TAB 2: LEARN */}
          {activeTab === 'learn' && (
            <div data-testid="inspector-panel-learn" className="space-y-3.5">
              {learnSections.length === 0 ? (
                <div
                  data-testid="inspector-learn-empty"
                  className="rounded-xl border border-[var(--border-default)] bg-[var(--bg-subtle)] p-4 text-xs text-[var(--text-secondary)] space-y-1.5"
                >
                  <div className="font-semibold text-[var(--text-primary)]">
                    Anatomical explanation not yet available.
                  </div>
                  <p className="text-[var(--text-muted)]">
                    Structured learning sections for this concept are still being authored from
                    verified anatomical references.
                  </p>
                </div>
              ) : (
                learnSections.map((sec) => {
                  const checked = completedSections.includes(sec.key);
                  return (
                    <section
                      key={sec.key}
                      className="rounded-xl border border-[var(--border-default)] bg-[var(--bg-subtle)] p-3.5 space-y-1.5"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <h3 className="text-xs font-semibold text-[var(--text-primary)]">
                          {sec.title}
                        </h3>
                        {canonicalConceptId && (
                          <button
                            type="button"
                            onClick={() => onToggleSectionCompleted(canonicalConceptId, sec.key)}
                            aria-pressed={checked}
                            aria-label={`Mark ${sec.title} as studied`}
                            className="inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-[11px] font-medium text-[var(--text-muted)] hover:text-[var(--accent-primary)]"
                          >
                            {checked ? (
                              <CheckSquare className="h-3.5 w-3.5 text-emerald-500" />
                            ) : (
                              <Square className="h-3.5 w-3.5" />
                            )}
                            <span>{checked ? 'Studied' : 'Mark studied'}</span>
                          </button>
                        )}
                      </div>
                      <p className="text-xs leading-relaxed text-[var(--text-secondary)]">
                        {sec.content}
                      </p>
                    </section>
                  );
                })
              )}

              {questionForConcept && (
                <AnatomyKnowledgeCheck
                  question={questionForConcept}
                  attemptRecord={progress.attemptsByQuestionId[questionForConcept.questionId]}
                  onRecordAttempt={onRecordAttempt}
                />
              )}

              {availableNextConceptId && availableNextConceptName && (
                <button
                  type="button"
                  data-testid="inspector-next-concept-btn"
                  onClick={() => onNavigateToConcept(availableNextConceptId)}
                  className="flex w-full min-h-[40px] items-center justify-between rounded-xl border border-[var(--accent-border)] bg-[var(--accent-soft)] px-3.5 py-2 text-xs font-semibold text-[var(--accent-text)] transition hover:brightness-105"
                >
                  <span className="truncate">Next: {availableNextConceptName}</span>
                  <ArrowRight className="h-4 w-4 shrink-0" />
                </button>
              )}
            </div>
          )}

          {/* TAB 3: RELATIONSHIPS */}
          {activeTab === 'relationships' && (
            <div data-testid="inspector-panel-relationships">
              <AnatomyRelationshipsPanel
                canonicalConceptId={canonicalConceptId}
                selectedLabel={localized.primaryTitle}
                graph={relationshipGraph}
                gender={gender}
                availableCanonicalIdsForGender={availableCanonicalIdsForGender}
                highlightedRelatedConceptId={highlightedRelatedConceptId}
                originConceptId={originConceptId}
                resolveConceptLabel={resolveConceptLabel}
                onHighlightRelatedConcept={onHighlightRelatedConcept}
                onFocusAndInspectRelated={onFocusAndInspectRelated}
                onReturnToOriginal={onReturnToOriginal}
              />
            </div>
          )}

          {/* TAB 4: CLINICAL & PROVENANCE */}
          {activeTab === 'clinical' && (
            <div data-testid="inspector-panel-clinical" className="space-y-3.5">
              {/* Clinical Relevance */}
              <section className="rounded-xl border border-[var(--border-default)] bg-[var(--bg-subtle)] p-3.5 space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-xs font-semibold text-[var(--text-primary)]">
                    Clinical Relevance
                  </h3>
                  <Badge tone={clinBadge.tone}>{clinBadge.label}</Badge>
                </div>
                {explanationRecord?.clinicalRelevance ? (
                  <p className="text-xs leading-relaxed text-[var(--text-secondary)]">
                    {explanationRecord.clinicalRelevance}
                  </p>
                ) : (
                  <p className="text-xs italic text-[var(--text-muted)]">
                    Information under development.
                  </p>
                )}
                <p className="text-[11px] text-[var(--text-muted)]">
                  Educational anatomy reference only — not for patient diagnosis or clinical
                  decision-making.
                </p>
              </section>

              {/* Independent Verification Governance Status */}
              <section className="rounded-xl border border-[var(--border-default)] bg-[var(--bg-subtle)] p-3.5 space-y-2">
                <div className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                  <ShieldCheck className="h-3.5 w-3.5 text-[var(--accent-primary)]" />
                  Verification Status
                </div>
                <div className="flex flex-wrap gap-2">
                  <Badge tone={termBadge.tone}>Terminology: {termBadge.label}</Badge>
                  <Badge tone={clinBadge.tone}>Clinical: {clinBadge.label}</Badge>
                </div>
              </section>

              {/* Expandable Terminology & Provenance Details */}
              <details
                open={provenanceOpen}
                onToggle={(e) => setProvenanceOpen((e.target as HTMLDetailsElement).open)}
                data-testid="inspector-provenance-details"
                className="rounded-xl border border-[var(--border-default)] bg-[var(--bg-subtle)] p-3.5 text-xs"
              >
                <summary className="cursor-pointer font-semibold text-[var(--text-primary)]">
                  Terminology &amp; Provenance Details
                </summary>
                <div className="mt-3 space-y-2.5 border-t border-[var(--border-default)] pt-2.5">
                  <dl className="space-y-1.5 text-xs">
                    {registryRecord?.ta2Id && (
                      <div>
                        <dt className="text-[11px] text-[var(--text-muted)]">TA2 Identifier</dt>
                        <dd className="font-mono text-[var(--text-primary)]">{registryRecord.ta2Id}</dd>
                      </div>
                    )}
                    {registryRecord?.fmaId && (
                      <div>
                        <dt className="text-[11px] text-[var(--text-muted)]">FMA Identifier</dt>
                        <dd className="font-mono text-[var(--text-primary)]">{registryRecord.fmaId}</dd>
                      </div>
                    )}
                    {canonicalConceptId && (
                      <div>
                        <dt className="text-[11px] text-[var(--text-muted)]">Canonical Concept ID</dt>
                        <dd className="font-mono break-all text-[var(--text-secondary)]">
                          {canonicalConceptId}
                        </dd>
                      </div>
                    )}
                    <div>
                      <dt className="text-[11px] text-[var(--text-muted)]">3D Mesh Identifier</dt>
                      <dd className="font-mono break-all text-[var(--text-secondary)]">
                        {selectedId}
                      </dd>
                    </div>
                  </dl>

                  {/* Registry Citations */}
                  {resolvedCitations.length > 0 && (
                    <div className="space-y-1.5 pt-1">
                      <div className="text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                        Registry Citations ({resolvedCitations.length})
                      </div>
                      <ul className="space-y-1.5">
                        {resolvedCitations.map((cit) => (
                          <li
                            key={cit.citationId}
                            className="rounded-lg border border-[var(--border-default)] bg-[var(--bg-surface)] p-2 text-[11px]"
                          >
                            <div className="font-medium text-[var(--text-primary)]">{cit.title}</div>
                            <div className="text-[var(--text-muted)]">
                              {cit.publisher} · {cit.versionOrEdition} ({cit.licence})
                            </div>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}

                  {/* Explanation Source References */}
                  {explanationRecord && explanationRecord.sourceReferences.length > 0 && (
                    <div className="space-y-1.5 pt-1">
                      <div className="text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                        Educational Sources ({explanationRecord.sourceReferences.length})
                      </div>
                      <ul className="space-y-1.5">
                        {explanationRecord.sourceReferences.map((ref) => (
                          <li
                            key={ref.sourceId}
                            className="rounded-lg border border-[var(--border-default)] bg-[var(--bg-surface)] p-2 text-[11px] space-y-0.5"
                          >
                            <div className="font-medium text-[var(--text-primary)]">{ref.title}</div>
                            <div className="text-[var(--text-muted)]">
                              {ref.authorOrOrganization} — {ref.relevantSection}
                            </div>
                            {ref.directUrl && (
                              <a
                                href={ref.directUrl}
                                target="_blank"
                                rel="noreferrer"
                                className="inline-flex items-center gap-1 text-[var(--accent-primary)] hover:underline"
                              >
                                View source <ExternalLink className="h-3 w-3" />
                              </a>
                            )}
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>
              </details>
            </div>
          )}
        </div>
      </aside>
    );
  }
);

StructureInspector.displayName = 'StructureInspector';
