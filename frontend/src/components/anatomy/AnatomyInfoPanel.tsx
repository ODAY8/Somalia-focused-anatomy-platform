import { memo, useState } from 'react';
import {
  BookMarked,
  Box,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Crosshair,
  Eye,
  EyeOff,
  Focus,
  Info,
  MapPin,
  Scale,
  Stethoscope,
  Trash2,
  X,
} from 'lucide-react';
import {
  FEMALE_MUSCULAR_ASSET_ATTRIBUTION,
  FEMALE_SKELETAL_ASSET_ATTRIBUTION,
  MARROW_FEMALE_ASSET_ATTRIBUTION,
  MARROW_MALE_ASSET_ATTRIBUTION,
  MUSCULAR_ASSET_ATTRIBUTION,
  SKELETAL_ASSET_ATTRIBUTION,
} from '@/assets/anatomy';
import {
  BONE_CLASSIFICATION_LABELS,
  DU_FEMALE_CATEGORY_LABELS,
  DU_FEMALE_DATASET_PROVENANCE,
  DU_FEMALE_REGION_LABELS,
  LATERALITY_LABELS,
  MARROW_SUBCATEGORY_LABELS,
  SEX_SCOPE_LABELS,
  SKELETAL_REGION_LABELS,
  findComparativeNoteForStructure,
} from '@/features/anatomy/data';
import type {
  FemaleMarrowOverlayKey,
  MaleMarrowOverlayKey,
} from '@/features/anatomy/hooks';
import {
  formatGlbSideLabel,
  getDuFemaleAuditSummary,
  getFemaleSkeletalMappingAuditSummary,
  getMuscularMappingAuditSummary,
  getSkeletalMappingAuditSummary,
  resolveDuFemaleStructure,
  resolveMarrowStructure,
  resolveMuscularStructure,
  resolveSkeletalStructure,
} from '@/features/anatomy/services';
import type {
  ActiveAnatomyModelSource,
  AnatomicalAssetConfig,
  AnatomicalSystem,
  AnatomyViewMode,
  MuscularSessionProgress,
  SelectedMeshTelemetry,
  SkeletalSessionProgress,
  SupportedLocale,
} from '@/features/anatomy/types';
import { resolveLocalizedList, resolveLocalizedText } from '@/features/anatomy/types';
import { MuscularInfoSection } from './MuscularInfoSection';

export interface AnatomyInfoPanelProps {
  readonly selectedMesh: SelectedMeshTelemetry | null;
  readonly activeSystem: AnatomicalSystem | null;
  readonly activeAssetConfig?: AnatomicalAssetConfig | null;
  readonly viewMode?: AnatomyViewMode;
  readonly isMuscularActive: boolean;
  readonly isFemaleMuscularPending?: boolean;
  readonly activeMaleMarrowOverlayKeys?: readonly MaleMarrowOverlayKey[];
  readonly activeFemaleMarrowOverlayKeys?: readonly FemaleMarrowOverlayKey[];
  readonly modelSource: ActiveAnatomyModelSource;
  readonly loadedMeshCount: number;
  readonly isSelectedMeshIsolated: boolean;
  readonly isSelectedMeshHidden: boolean;
  readonly progress: SkeletalSessionProgress;
  readonly muscularProgress: MuscularSessionProgress;
  readonly uploadError: string | null;
  readonly locale?: SupportedLocale;
  readonly onFocusSelected: () => void;
  readonly onToggleIsolateSelected: () => void;
  readonly onToggleHideSelected: () => void;
  readonly onNavigateToRelatedBone: (skeletalGlbNodeName: string) => void;
  readonly onClearSelection: () => void;
  readonly onClearLocalModel: () => void;
}

const SKELETAL_AUDIT = getSkeletalMappingAuditSummary();
const FEMALE_SKELETAL_AUDIT = getFemaleSkeletalMappingAuditSummary();
const MUSCULAR_AUDIT = getMuscularMappingAuditSummary();
const DU_FEMALE_AUDIT = getDuFemaleAuditSummary();

/**
 * Unified Medical Anatomy Reference Panel supporting Skeletal (Male & Female)
 * and Muscular structures with full clinical metadata, cross-system bone links,
 * collapsible technical telemetry, and license-accurate asset attribution.
 */
export const AnatomyInfoPanel = memo(function AnatomyInfoPanel({
  selectedMesh,
  activeSystem,
  activeAssetConfig = null,
  viewMode = 'male',
  isMuscularActive,
  isFemaleMuscularPending = false,
  activeMaleMarrowOverlayKeys = [],
  activeFemaleMarrowOverlayKeys = [],
  modelSource,
  loadedMeshCount,
  isSelectedMeshIsolated,
  isSelectedMeshHidden,
  progress,
  muscularProgress,
  uploadError,
  locale = 'en',
  onFocusSelected,
  onToggleIsolateSelected,
  onToggleHideSelected,
  onNavigateToRelatedBone,
  onClearSelection,
  onClearLocalModel,
}: AnatomyInfoPanelProps) {
  const [showTechnicalDetails, setShowTechnicalDetails] = useState(false);

  const resolvedDuStructure = selectedMesh
    ? resolveDuFemaleStructure(selectedMesh.meshNodeName)
    : null;

  const resolvedMarrowStructure =
    selectedMesh && !resolvedDuStructure
      ? resolveMarrowStructure(selectedMesh.meshNodeName)
      : null;

  const resolvedMuscle =
    selectedMesh && !resolvedDuStructure && !resolvedMarrowStructure
      ? resolveMuscularStructure(selectedMesh.meshNodeName, locale)
      : null;

  const resolvedBone =
    selectedMesh &&
    !resolvedDuStructure &&
    !resolvedMarrowStructure &&
    !resolvedMuscle
      ? resolveSkeletalStructure(selectedMesh.meshNodeName, locale)
      : null;

  const skeletalComparativeNote = resolvedBone
    ? findComparativeNoteForStructure('skeletal', resolvedBone.glbId)
    : null;

  const sideLabel = selectedMesh
    ? formatGlbSideLabel(selectedMesh.glbSide)
    : null;

  const isFemaleMarrowActive =
    viewMode === 'female' && activeFemaleMarrowOverlayKeys.length > 0;

  const isFemaleSkeletalActive =
    !isMuscularActive &&
    !isFemaleMarrowActive &&
    (viewMode === 'female' || activeAssetConfig?.id === 'skeletal-female');

  const isFemaleDuMuscularActive =
    isMuscularActive &&
    !isFemaleMarrowActive &&
    !isFemaleMuscularPending &&
    (viewMode === 'female' || activeAssetConfig?.id === 'muscular-female');

  const exploredCount = isFemaleDuMuscularActive
    ? muscularProgress.inspectedMeshNames.filter((n) =>
        n.startsWith('VHF_F_Muscle_'),
      ).length
    : isMuscularActive
      ? muscularProgress.inspectedMeshNames.filter(
          (n) => !n.startsWith('VHF_F_'),
        ).length
      : isFemaleSkeletalActive
        ? progress.inspectedNodeNames.filter((n) => n.startsWith('VH_F_'))
            .length
        : progress.inspectedNodeNames.filter((n) => !n.startsWith('VH_F_'))
            .length;
  const exploredTotal = isFemaleDuMuscularActive
    ? DU_FEMALE_AUDIT.muscleCount
    : isMuscularActive
      ? MUSCULAR_AUDIT.totalRegisteredMeshes
      : isFemaleSkeletalActive
        ? FEMALE_SKELETAL_AUDIT.totalRegisteredNodes
        : SKELETAL_AUDIT.totalRegisteredNodes;
  const exploredPercent = Math.round(
    (exploredCount / Math.max(1, exploredTotal)) * 100,
  );
  const verifiedTotal = isFemaleDuMuscularActive
    ? DU_FEMALE_AUDIT.totalNodes
    : isMuscularActive
      ? MUSCULAR_AUDIT.verifiedMeshCount
      : isFemaleSkeletalActive
        ? FEMALE_SKELETAL_AUDIT.verifiedReferenceNodes
        : SKELETAL_AUDIT.verifiedReferenceNodes;
  const quizAttempts = isMuscularActive
    ? muscularProgress.quizAttempts
    : progress.quizAttempts;
  const quizCorrect = isMuscularActive
    ? muscularProgress.quizCorrect
    : progress.quizCorrect;

  return (
    <aside
      aria-label="Anatomical structure information panel"
      className="flex w-full flex-col gap-3 lg:w-[20.5rem]"
    >
      <div className="rounded-2xl border border-[#D6E3FB] bg-white/95 p-4 text-[#172033] shadow-[0_12px_36px_rgba(16,28,44,0.2)] backdrop-blur-md">
        {/* Panel Header */}
        <div className="flex items-center justify-between gap-2 border-b border-[#D6E3FB] pb-3">
          <div className="flex items-center gap-2">
            <Info className="h-4 w-4 text-[#2563EB]" aria-hidden="true" />
            <h2 className="text-[13px] font-semibold text-[#172033]">
              Anatomy Reference
            </h2>
          </div>

          {selectedMesh ? (
            <button
              type="button"
              onClick={onClearSelection}
              aria-label="Clear selected structure"
              className="inline-flex items-center gap-1 rounded-full bg-[#F7F9FC] px-2.5 py-1 text-[11px] font-semibold text-[#525F73] transition-colors hover:bg-[#EAF2FF] hover:text-[#002A78]"
            >
              <span>Clear</span>
              <X className="h-3 w-3" aria-hidden="true" />
            </button>
          ) : (
            <button
              type="button"
              onClick={onClearSelection}
              aria-label="Close reference panel"
              className="inline-flex items-center gap-1 rounded-full border border-[#D6E3FB] bg-[#F7F9FC] px-2.5 py-0.5 font-mono text-[10px] font-medium text-[#525F73] transition-colors hover:bg-[#EAF2FF] hover:text-[#002A78]"
            >
              <span>
                {loadedMeshCount > 0 ? `${loadedMeshCount} Meshes` : 'Standby'}
              </span>
              <X className="h-3 w-3" aria-hidden="true" />
            </button>
          )}
        </div>

        {uploadError ? (
          <div
            role="alert"
            className="mt-3 rounded-xl border border-[#BA1A1A]/25 bg-[#FFDAD6] px-3 py-2 text-xs font-medium text-[#410002]"
          >
            {uploadError}
          </div>
        ) : null}

        {/* Regional DU Female Lower-Extremity Structure Selected (Verified Metadata Only) */}
        {selectedMesh && resolvedDuStructure ? (
          <div className="mt-3.5 space-y-3.5">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="inline-flex items-center gap-1 rounded-full bg-[#DCFCE7] px-2.5 py-0.5 text-[10.5px] font-semibold text-[#14532D]">
                <CheckCircle2 className="h-3 w-3 text-[#15803D]" aria-hidden="true" />
                <span>DU VHF Verified (CC BY 4.0)</span>
              </span>
              <span className="rounded-full bg-[#EAF2FF] px-2.5 py-0.5 text-[10.5px] font-semibold text-[#002A78]">
                {LATERALITY_LABELS[resolvedDuStructure.laterality]}
              </span>
              <span className="rounded-full bg-[#F7F9FC] px-2.5 py-0.5 text-[10.5px] font-medium text-[#525F73]">
                {DU_FEMALE_CATEGORY_LABELS[resolvedDuStructure.tissueCategory]}
              </span>
              {resolvedDuStructure.tissueCategory === 'muscle' ? (
                <span className="rounded-full bg-[#F7F9FC] px-2.5 py-0.5 text-[10.5px] font-medium capitalize text-[#525F73]">
                  {resolvedDuStructure.layerDepth} Layer
                </span>
              ) : null}
            </div>

            <div>
              <h3 className="font-display text-[20px] leading-snug text-[#172033]">
                {resolvedDuStructure.displayNameWithSide}
              </h3>
              <p className="mt-0.5 font-mono text-[11px] font-medium text-[#2563EB]">
                Regional Female Lower Extremity ·{' '}
                {DU_FEMALE_REGION_LABELS[resolvedDuStructure.region]}
              </p>
            </div>

            <div className="grid grid-cols-3 gap-1.5">
              <button
                type="button"
                onClick={onFocusSelected}
                className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-[#D6E3FB] bg-[#F7F9FC] px-2 py-1.5 text-[11.5px] font-semibold text-[#172033] transition-colors hover:bg-[#EAF2FF] hover:text-[#002A78]"
              >
                <Crosshair className="h-3.5 w-3.5 text-[#2563EB]" />
                <span>Focus</span>
              </button>
              <button
                type="button"
                onClick={onToggleIsolateSelected}
                aria-pressed={isSelectedMeshIsolated}
                className={`inline-flex items-center justify-center gap-1.5 rounded-xl border px-2 py-1.5 text-[11.5px] font-semibold transition-colors ${
                  isSelectedMeshIsolated
                    ? 'border-[#2563EB] bg-[#2563EB] text-white shadow-[0_2px_8px_rgba(37,99,235,0.3)]'
                    : 'border-[#D6E3FB] bg-[#EAF2FF] text-[#002A78] hover:bg-[#2563EB] hover:text-white'
                }`}
              >
                <Focus className="h-3.5 w-3.5" />
                <span>{isSelectedMeshIsolated ? 'Isolated' : 'Isolate'}</span>
              </button>
              <button
                type="button"
                onClick={onToggleHideSelected}
                aria-pressed={isSelectedMeshHidden}
                className={`inline-flex items-center justify-center gap-1.5 rounded-xl border px-2 py-1.5 text-[11.5px] font-semibold transition-colors ${
                  isSelectedMeshHidden
                    ? 'border-[#B45309]/30 bg-[#FEF3C7] text-[#78350F]'
                    : 'border-[#D6E3FB] bg-[#F7F9FC] text-[#172033] hover:bg-[#EAF2FF] hover:text-[#002A78]'
                }`}
              >
                {isSelectedMeshHidden ? (
                  <>
                    <Eye className="h-3.5 w-3.5" />
                    <span>Show</span>
                  </>
                ) : (
                  <>
                    <EyeOff className="h-3.5 w-3.5" />
                    <span>Hide</span>
                  </>
                )}
              </button>
            </div>

            <dl className="grid grid-cols-2 gap-2 rounded-xl border border-[#D6E3FB] bg-[#F7F9FC] p-3 text-xs">
              <div>
                <dt className="font-mono text-[9.5px] font-medium uppercase tracking-wider text-[#525F73]">
                  Compartment
                </dt>
                <dd className="mt-0.5 text-[11.5px] font-semibold text-[#172033]">
                  {DU_FEMALE_REGION_LABELS[resolvedDuStructure.region]}
                </dd>
              </div>
              <div>
                <dt className="font-mono text-[9.5px] font-medium uppercase tracking-wider text-[#525F73]">
                  DU Segmented Volume
                </dt>
                <dd className="mt-0.5 font-mono text-[11.5px] font-semibold text-[#172033]">
                  {resolvedDuStructure.volumeCm3.toFixed(2)} cm&sup3;
                </dd>
              </div>
              <div className="col-span-2 border-t border-[#D6E3FB] pt-2">
                <dt className="font-mono text-[9.5px] font-medium uppercase tracking-wider text-[#525F73]">
                  Preserved Source STL
                </dt>
                <dd
                  className="mt-0.5 truncate font-mono text-[10.5px] text-[#172033]"
                  title={resolvedDuStructure.sourceFile}
                >
                  {resolvedDuStructure.sourceFile}
                </dd>
              </div>
            </dl>

            <div className="rounded-xl border border-dashed border-[#BAC7DF] bg-[#F7F9FC] p-3 text-[11px] leading-relaxed text-[#525F73]">
              Only verified University of Denver Visible Human Female dataset
              metadata (anatomical name, category, compartment, layer, and
              segmented volume) is displayed. Unverified origins, insertions,
              innervation, or clinical notes are intentionally omitted.
            </div>

            <div className="border-t border-[#D6E3FB] pt-2.5">
              <button
                type="button"
                onClick={() => setShowTechnicalDetails((value) => !value)}
                aria-expanded={showTechnicalDetails}
                className="flex w-full items-center justify-between text-left font-mono text-[10px] font-semibold uppercase tracking-wider text-[#525F73] transition-colors hover:text-[#172033]"
              >
                <span>Technical Mesh Details</span>
                {showTechnicalDetails ? (
                  <ChevronUp className="h-3.5 w-3.5" aria-hidden="true" />
                ) : (
                  <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" />
                )}
              </button>
              {showTechnicalDetails ? (
                <dl className="mt-2 grid grid-cols-2 gap-2 rounded-xl border border-[#D6E3FB] bg-[#F7F9FC] p-2.5 text-[10.5px]">
                  <div className="col-span-2">
                    <dt className="font-mono text-[9.5px] text-[#68758A]">
                      GLB Node Name
                    </dt>
                    <dd className="mt-0.5 font-mono text-[#172033]">
                      {selectedMesh.meshNodeName}
                    </dd>
                  </div>
                  <div>
                    <dt className="font-mono text-[9.5px] text-[#68758A]">
                      Coordinate Frame
                    </dt>
                    <dd className="mt-0.5 font-mono text-[#172033]">
                      du-vhf-lower-extremity-v1
                    </dd>
                  </div>
                  <div>
                    <dt className="font-mono text-[9.5px] text-[#68758A]">
                      Dataset DOI
                    </dt>
                    <dd className="mt-0.5 truncate font-mono text-[#172033]">
                      {DU_FEMALE_DATASET_PROVENANCE.datasetDoi}
                    </dd>
                  </div>
                </dl>
              ) : null}
            </div>
          </div>
        ) : selectedMesh && resolvedMarrowStructure ? (
          /* Verified Marrow .lo Multi-System Structure Selected */
          <div className="mt-3.5 space-y-3.5">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="inline-flex items-center gap-1 rounded-full bg-[#DCFCE7] px-2.5 py-0.5 text-[10.5px] font-semibold text-[#14532D]">
                <CheckCircle2 className="h-3 w-3 text-[#15803D]" aria-hidden="true" />
                <span>Marrow .lo Verified (CC BY-SA 4.0)</span>
              </span>
              <span className="rounded-full bg-[#EAF2FF] px-2.5 py-0.5 text-[10.5px] font-semibold text-[#002A78]">
                {LATERALITY_LABELS[resolvedMarrowStructure.laterality]}
              </span>
              <span className="rounded-full bg-[#F7F9FC] px-2.5 py-0.5 text-[10.5px] font-medium text-[#525F73]">
                {MARROW_SUBCATEGORY_LABELS[resolvedMarrowStructure.subcategory]}
              </span>
            </div>

            <div>
              <h3 className="font-display text-[20px] leading-snug text-[#172033]">
                {resolvedMarrowStructure.displayNameWithSide}
              </h3>
              <p className="mt-0.5 font-mono text-[11px] font-medium text-[#2563EB]">
                Canonical ID: {resolvedMarrowStructure.canonicalId}
              </p>
            </div>

            <div className="grid grid-cols-3 gap-1.5">
              <button
                type="button"
                onClick={onFocusSelected}
                className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-[#D6E3FB] bg-[#F7F9FC] px-2 py-1.5 text-[11.5px] font-semibold text-[#172033] transition-colors hover:bg-[#EAF2FF] hover:text-[#002A78]"
              >
                <Crosshair className="h-3.5 w-3.5 text-[#2563EB]" />
                <span>Focus</span>
              </button>
              <button
                type="button"
                onClick={onToggleIsolateSelected}
                aria-pressed={isSelectedMeshIsolated}
                className={`inline-flex items-center justify-center gap-1.5 rounded-xl border px-2 py-1.5 text-[11.5px] font-semibold transition-colors ${
                  isSelectedMeshIsolated
                    ? 'border-[#2563EB] bg-[#2563EB] text-white shadow-[0_2px_8px_rgba(37,99,235,0.3)]'
                    : 'border-[#D6E3FB] bg-[#EAF2FF] text-[#002A78] hover:bg-[#2563EB] hover:text-white'
                }`}
              >
                <Focus className="h-3.5 w-3.5" />
                <span>{isSelectedMeshIsolated ? 'Isolated' : 'Isolate'}</span>
              </button>
              <button
                type="button"
                onClick={onToggleHideSelected}
                aria-pressed={isSelectedMeshHidden}
                className={`inline-flex items-center justify-center gap-1.5 rounded-xl border px-2 py-1.5 text-[11.5px] font-semibold transition-colors ${
                  isSelectedMeshHidden
                    ? 'border-[#B45309]/30 bg-[#FEF3C7] text-[#78350F]'
                    : 'border-[#D6E3FB] bg-[#F7F9FC] text-[#172033] hover:bg-[#EAF2FF] hover:text-[#002A78]'
                }`}
              >
                {isSelectedMeshHidden ? (
                  <>
                    <Eye className="h-3.5 w-3.5" />
                    <span>Show</span>
                  </>
                ) : (
                  <>
                    <EyeOff className="h-3.5 w-3.5" />
                    <span>Hide</span>
                  </>
                )}
              </button>
            </div>

            <dl className="grid grid-cols-2 gap-2 rounded-xl border border-[#D6E3FB] bg-[#F7F9FC] p-3 text-xs">
              <div>
                <dt className="font-mono text-[9.5px] font-medium uppercase tracking-wider text-[#525F73]">
                  Classification
                </dt>
                <dd className="mt-0.5 text-[11.5px] font-semibold text-[#172033]">
                  {MARROW_SUBCATEGORY_LABELS[resolvedMarrowStructure.subcategory]}
                </dd>
              </div>
              <div>
                <dt className="font-mono text-[9.5px] font-medium uppercase tracking-wider text-[#525F73]">
                  Coordinate Frame
                </dt>
                <dd className="mt-0.5 font-mono text-[10.5px] font-medium text-[#172033]">
                  {resolvedMarrowStructure.representation === 'female'
                    ? 'marrow-female-standing-v1'
                    : 'marrow-male-standing-v1'}
                </dd>
              </div>
              <div className="col-span-2 border-t border-[#D6E3FB] pt-2">
                <dt className="font-mono text-[9.5px] font-medium uppercase tracking-wider text-[#525F73]">
                  Source Marrow GLB
                </dt>
                <dd
                  className="mt-0.5 truncate font-mono text-[10.5px] text-[#172033]"
                  title={resolvedMarrowStructure.sourceGlb}
                >
                  {resolvedMarrowStructure.sourceGlb}
                </dd>
              </div>
            </dl>

            <div className="rounded-xl border border-[#D6E3FB] bg-[#EAF2FF]/55 p-3 text-[11px] leading-relaxed text-[#172033]">
              Verified Marrow canonical structure identifier and system
              classification (
              {resolvedMarrowStructure.representation === 'female'
                ? 'HuBMAP HRA v1.5 via Marrow, CC BY-SA 4.0'
                : 'Z-Anatomy / BodyParts3D, CC BY-SA 4.0'}
              ). Detailed medically reviewed clinical profiles are scheduled for
              Phase 5.
            </div>

            <div className="border-t border-[#D6E3FB] pt-2.5">
              <button
                type="button"
                onClick={() => setShowTechnicalDetails((value) => !value)}
                aria-expanded={showTechnicalDetails}
                className="flex w-full items-center justify-between text-left font-mono text-[10px] font-semibold uppercase tracking-wider text-[#525F73] transition-colors hover:text-[#172033]"
              >
                <span>Technical Mesh Details</span>
                {showTechnicalDetails ? (
                  <ChevronUp className="h-3.5 w-3.5" aria-hidden="true" />
                ) : (
                  <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" />
                )}
              </button>
              {showTechnicalDetails ? (
                <dl className="mt-2 grid grid-cols-2 gap-2 rounded-xl border border-[#D6E3FB] bg-[#F7F9FC] p-2.5 text-[10.5px]">
                  <div className="col-span-2">
                    <dt className="font-mono text-[9.5px] text-[#68758A]">
                      Original GLB Node
                    </dt>
                    <dd className="mt-0.5 font-mono text-[#172033]">
                      {selectedMesh.meshNodeName}
                    </dd>
                  </div>
                  <div>
                    <dt className="font-mono text-[9.5px] text-[#68758A]">
                      Material
                    </dt>
                    <dd className="mt-0.5 truncate font-mono text-[#172033]">
                      {selectedMesh.materialName ?? 'Clinical Tissue'}
                    </dd>
                  </div>
                  {selectedMesh.vertexCount > 0 ? (
                    <div>
                      <dt className="font-mono text-[9.5px] text-[#68758A]">
                        Vertices
                      </dt>
                      <dd className="mt-0.5 font-mono text-[#172033]">
                        {selectedMesh.vertexCount.toLocaleString()}
                      </dd>
                    </div>
                  ) : null}
                </dl>
              ) : null}
            </div>
          </div>
        ) : selectedMesh && resolvedMuscle ? (
          <MuscularInfoSection
            selectedMesh={selectedMesh}
            resolved={resolvedMuscle}
            isIsolated={isSelectedMeshIsolated}
            isHidden={isSelectedMeshHidden}
            locale={locale}
            onFocusSelected={onFocusSelected}
            onToggleIsolateSelected={onToggleIsolateSelected}
            onToggleHideSelected={onToggleHideSelected}
            onNavigateToRelatedBone={onNavigateToRelatedBone}
          />
        ) : selectedMesh && resolvedBone ? (
          /* Skeletal Structure Selected */
          <div className="mt-3.5 space-y-3.5">
            <div className="flex flex-wrap items-center gap-1.5">
              {resolvedBone.verificationStatus === 'verified-reference' ? (
                <span className="inline-flex items-center gap-1 rounded-full bg-[#DCFCE7] px-2.5 py-0.5 text-[10.5px] font-semibold text-[#14532D]">
                  <CheckCircle2 className="h-3 w-3 text-[#15803D]" aria-hidden="true" />
                  <span>Verified Reference</span>
                </span>
              ) : resolvedBone.verificationStatus ===
                'indexed-pending-review' ? (
                <span className="inline-flex items-center rounded-full bg-[#FEF3C7] px-2.5 py-0.5 text-[10.5px] font-semibold text-[#78350F]">
                  Indexed · Pending Review
                </span>
              ) : (
                <span className="inline-flex items-center rounded-full bg-[#F7F9FC] px-2.5 py-0.5 text-[10.5px] font-medium text-[#525F73]">
                  Unmapped Mesh
                </span>
              )}

              <span className="rounded-full bg-[#EAF2FF] px-2.5 py-0.5 text-[10.5px] font-semibold text-[#002A78]">
                {LATERALITY_LABELS[resolvedBone.laterality]}
              </span>

              {resolvedBone.isCompositeGroup ? (
                <span className="rounded-full bg-[#F7F9FC] px-2.5 py-0.5 text-[10.5px] font-medium text-[#525F73]">
                  Grouped Mesh
                </span>
              ) : null}
            </div>

            <div>
              <h3 className="font-display text-[20px] leading-snug text-[#172033]">
                {resolvedBone.officialNameWithSide}
              </h3>
              <div className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs">
                {resolvedBone.latinName ? (
                  <span className="font-mono italic text-[#2563EB]">
                    {resolvedBone.latinName}
                  </span>
                ) : null}
                {resolvedBone.commonName ? (
                  <span className="text-[#525F73]">
                    &middot; {resolvedBone.commonName}
                  </span>
                ) : null}
              </div>
            </div>

            <div className="grid grid-cols-3 gap-1.5">
              <button
                type="button"
                onClick={onFocusSelected}
                className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-[#D6E3FB] bg-[#F7F9FC] px-2 py-1.5 text-[11.5px] font-semibold text-[#172033] transition-colors hover:bg-[#EAF2FF] hover:text-[#002A78]"
              >
                <Crosshair className="h-3.5 w-3.5 text-[#2563EB]" />
                <span>Focus</span>
              </button>
              <button
                type="button"
                onClick={onToggleIsolateSelected}
                aria-pressed={isSelectedMeshIsolated}
                className={`inline-flex items-center justify-center gap-1.5 rounded-xl border px-2 py-1.5 text-[11.5px] font-semibold transition-colors ${
                  isSelectedMeshIsolated
                    ? 'border-[#2563EB] bg-[#2563EB] text-white shadow-[0_2px_8px_rgba(37,99,235,0.3)]'
                    : 'border-[#D6E3FB] bg-[#EAF2FF] text-[#002A78] hover:bg-[#2563EB] hover:text-white'
                }`}
              >
                <Focus className="h-3.5 w-3.5" />
                <span>{isSelectedMeshIsolated ? 'Isolated' : 'Isolate'}</span>
              </button>
              <button
                type="button"
                onClick={onToggleHideSelected}
                aria-pressed={isSelectedMeshHidden}
                className={`inline-flex items-center justify-center gap-1.5 rounded-xl border px-2 py-1.5 text-[11.5px] font-semibold transition-colors ${
                  isSelectedMeshHidden
                    ? 'border-[#B45309]/30 bg-[#FEF3C7] text-[#78350F]'
                    : 'border-[#D6E3FB] bg-[#F7F9FC] text-[#172033] hover:bg-[#EAF2FF] hover:text-[#002A78]'
                }`}
              >
                {isSelectedMeshHidden ? (
                  <>
                    <Eye className="h-3.5 w-3.5" />
                    <span>Show</span>
                  </>
                ) : (
                  <>
                    <EyeOff className="h-3.5 w-3.5" />
                    <span>Hide</span>
                  </>
                )}
              </button>
            </div>

            <div className="grid grid-cols-1 gap-2 rounded-xl border border-[#D6E3FB] bg-[#F7F9FC] p-3 text-xs">
              <div className="flex items-start gap-2">
                <MapPin
                  className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#2563EB]"
                  aria-hidden="true"
                />
                <div>
                  <p className="font-mono text-[10px] font-medium uppercase tracking-wider text-[#525F73]">
                    Location
                  </p>
                  <p className="mt-0.5 font-semibold text-[#172033]">
                    {SKELETAL_REGION_LABELS[resolvedBone.region]}
                  </p>
                  {resolvedBone.record ? (
                    <p className="mt-0.5 text-[11.5px] leading-relaxed text-[#525F73]">
                      {resolveLocalizedText(
                        resolvedBone.record.locationSummary,
                        locale,
                      )}
                    </p>
                  ) : null}
                </div>
              </div>

              <div className="border-t border-[#D6E3FB] pt-2">
                <p className="font-mono text-[10px] font-medium uppercase tracking-wider text-[#525F73]">
                  Classification
                </p>
                <p className="mt-0.5 text-xs font-semibold text-[#172033]">
                  {BONE_CLASSIFICATION_LABELS[resolvedBone.classification]}
                </p>
              </div>
            </div>

            {resolvedBone.mappingNote ? (
              <p className="rounded-xl border border-[#D6E3FB] bg-[#F7F9FC] px-3 py-2 text-[11px] leading-relaxed text-[#525F73]">
                {resolvedBone.mappingNote}
              </p>
            ) : null}

            {resolvedBone.record ? (
              <div className="space-y-3.5">
                <div>
                  <p className="font-mono text-[10px] font-semibold uppercase tracking-wider text-[#525F73]">
                    Overview
                  </p>
                  <p className="mt-1 text-[13px] leading-relaxed text-[#172033]">
                    {resolveLocalizedText(
                      resolvedBone.record.description,
                      locale,
                    )}
                  </p>
                </div>

                <div>
                  <p className="font-mono text-[10px] font-semibold uppercase tracking-wider text-[#525F73]">
                    Main Functions
                  </p>
                  <ul className="mt-1.5 space-y-1.5 text-xs text-[#172033]">
                    {resolveLocalizedList(
                      resolvedBone.record.mainFunctions,
                      locale,
                    ).map((fn) => (
                      <li key={fn} className="flex items-start gap-2">
                        <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[#2563EB]" />
                        <span className="leading-relaxed">{fn}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div>
                  <p className="font-mono text-[10px] font-semibold uppercase tracking-wider text-[#525F73]">
                    Articulations
                  </p>
                  <ul className="mt-1.5 space-y-1 text-xs text-[#172033]">
                    {resolveLocalizedList(
                      resolvedBone.record.articulations,
                      locale,
                    ).map((joint) => (
                      <li key={joint} className="flex items-start gap-2">
                        <span className="mt-1.5 h-1 w-1 shrink-0 rounded-full bg-[#68758A]" />
                        <span className="leading-relaxed">{joint}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="rounded-xl border border-[#D6E3FB] bg-[#EAF2FF]/65 p-3">
                  <div className="flex items-center gap-1.5 text-[10.5px] font-semibold uppercase tracking-wider text-[#002A78]">
                    <Stethoscope className="h-3.5 w-3.5 text-[#2563EB]" aria-hidden="true" />
                    <span>Clinical Relevance</span>
                  </div>
                  <p className="mt-1.5 text-xs leading-relaxed text-[#172033]">
                    {resolveLocalizedText(
                      resolvedBone.record.clinicalRelevance,
                      locale,
                    )}
                  </p>
                </div>

                {skeletalComparativeNote ? (
                  <div className="rounded-xl border border-[#D6E3FB] bg-[#F7F9FC] p-3">
                    <div className="flex flex-wrap items-center justify-between gap-1.5">
                      <span className="font-mono text-[10px] font-semibold uppercase tracking-wider text-[#2563EB]">
                        Comparative Note
                      </span>
                      <span className="rounded-full bg-[#EAF2FF] px-2 py-0.5 text-[9.5px] font-semibold text-[#002A78]">
                        {SEX_SCOPE_LABELS[skeletalComparativeNote.sexScope]}
                      </span>
                    </div>
                    <p className="mt-1.5 text-[11.5px] leading-relaxed text-[#172033]">
                      {resolveLocalizedText(
                        skeletalComparativeNote.summary,
                        locale,
                      )}
                    </p>
                    <p className="mt-1.5 text-[10.5px] leading-relaxed text-[#525F73]">
                      {resolveLocalizedText(
                        skeletalComparativeNote.individualVariationNote,
                        locale,
                      )}
                    </p>
                  </div>
                ) : null}
              </div>
            ) : (
              <div className="rounded-xl border border-dashed border-[#BAC7DF] bg-[#F7F9FC] p-3">
                <p className="text-xs font-semibold text-[#172033]">
                  Full Educational Profile Pending Review
                </p>
                <p className="mt-1 text-[11px] leading-relaxed text-[#525F73]">
                  This structure is accurately indexed from{' '}
                  <code className="font-mono font-medium text-[#172033]">
                    {modelSource.fileName ?? 'skeletal.glb'}
                  </code>
                  ; full functions, articulations, clinical notes, and Somali
                  translation will be populated after academic review.
                </p>
              </div>
            )}

            {resolvedBone.references.length > 0 ? (
              <div className="border-t border-[#D6E3FB] pt-3">
                <div className="flex items-center gap-1.5 font-mono text-[10px] font-semibold uppercase tracking-wider text-[#525F73]">
                  <BookMarked className="h-3.5 w-3.5 text-[#2563EB]" />
                  <span>References</span>
                </div>
                <ul className="mt-1.5 space-y-1 text-[10.5px] leading-snug text-[#525F73]">
                  {resolvedBone.references.map((ref) => (
                    <li key={ref.id}>
                      {ref.url ? (
                        <a
                          href={ref.url}
                          target="_blank"
                          rel="noreferrer"
                          className="font-medium text-[#2563EB] underline decoration-[#2563EB]/30 underline-offset-2 hover:text-[#1D4ED8]"
                        >
                          {ref.title}
                        </a>
                      ) : (
                        <span className="font-medium text-[#172033]">{ref.title}</span>
                      )}
                      {ref.edition ? ` (${ref.edition})` : ''}, {ref.publisher},{' '}
                      {ref.year}.
                    </li>
                  ))}
                </ul>
              </div>
            ) : null}

            <div className="border-t border-[#D6E3FB] pt-2.5">
              <button
                type="button"
                onClick={() => setShowTechnicalDetails((value) => !value)}
                aria-expanded={showTechnicalDetails}
                className="flex w-full items-center justify-between text-left font-mono text-[10px] font-semibold uppercase tracking-wider text-[#525F73] transition-colors hover:text-[#172033]"
              >
                <span>Technical Mesh Details</span>
                {showTechnicalDetails ? (
                  <ChevronUp className="h-3.5 w-3.5" aria-hidden="true" />
                ) : (
                  <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" />
                )}
              </button>

              {showTechnicalDetails ? (
                <dl className="mt-2 grid grid-cols-2 gap-2 rounded-xl border border-[#D6E3FB] bg-[#F7F9FC] p-2.5 text-[10.5px]">
                  <div className="col-span-2">
                    <dt className="font-mono text-[9.5px] text-[#68758A]">
                      Original GLB Node
                    </dt>
                    <dd className="mt-0.5 font-mono text-[#172033]">
                      {selectedMesh.meshNodeName}
                    </dd>
                  </div>
                  <div>
                    <dt className="font-mono text-[9.5px] text-[#68758A]">
                      GLB Laterality
                    </dt>
                    <dd className="mt-0.5 font-mono text-[#172033]">
                      {sideLabel ?? resolvedBone.laterality}
                    </dd>
                  </div>
                  <div>
                    <dt className="font-mono text-[9.5px] text-[#68758A]">
                      Material
                    </dt>
                    <dd className="mt-0.5 truncate font-mono text-[#172033]">
                      {selectedMesh.materialName ?? 'default'}
                    </dd>
                  </div>
                  {selectedMesh.vertexCount > 0 ? (
                    <>
                      <div>
                        <dt className="font-mono text-[9.5px] text-[#68758A]">
                          Vertices
                        </dt>
                        <dd className="mt-0.5 font-mono text-[#172033]">
                          {selectedMesh.vertexCount.toLocaleString()}
                        </dd>
                      </div>
                      <div>
                        <dt className="font-mono text-[9.5px] text-[#68758A]">
                          Bounds (m)
                        </dt>
                        <dd className="mt-0.5 font-mono text-[#172033]">
                          {selectedMesh.dimensionsMeters[0]}×
                          {selectedMesh.dimensionsMeters[1]}×
                          {selectedMesh.dimensionsMeters[2]}
                        </dd>
                      </div>
                    </>
                  ) : null}
                </dl>
              ) : null}
            </div>
          </div>
        ) : (
          /* Standby State (No Structure Selected) */
          <div className="mt-3.5 space-y-3.5">
            {activeSystem ? (
              <div className="rounded-xl border border-[#D6E3FB] bg-[#EAF2FF]/60 p-3">
                <p className="font-mono text-[10px] italic text-[#2563EB]">
                  {activeSystem.latinName}
                </p>
                <p className="mt-0.5 text-[13px] font-semibold text-[#172033]">
                  {isFemaleMarrowActive
                    ? 'Female Multi-System Overlays (Marrow .lo)'
                    : isFemaleSkeletalActive
                      ? 'Female Skeletal System (Pelvis & Spine)'
                      : isFemaleDuMuscularActive
                        ? 'Regional Female Lower-Extremity Muscular'
                        : isFemaleMuscularPending
                          ? 'Female Muscular System (Model Pending)'
                          : resolveLocalizedText(activeSystem.name, locale)}
                </p>
                <p className="mt-1 text-[11.5px] leading-relaxed text-[#525F73]">
                  {isFemaleMarrowActive
                    ? 'Co-registered HuBMAP HRA v1.5 female multi-system layers in marrow-female-standing-v1 (context skeleton: pelvis/spine/legs only; organs: viscera + reproductive; nervous: CNS only; ligaments: knee only; translucent skin). Separate from CC BY 4.0 HRA specialist & DU lower-limb assets.'
                    : isFemaleSkeletalActive
                      ? 'Visible Human Female axial & pelvic skeletal detail model with 39 individually selectable meshes (pelvic girdle and C1–L6 vertebral column) from NIH Human Reference Atlas v1.5 (CC BY 4.0).'
                      : isFemaleDuMuscularActive
                        ? 'University of Denver Visible Human Female regional lower-extremity model with 76 individually selectable muscles and 52 co-registered DU contextual structures (28 bones, 16 cartilages, 8 knee ligaments). Upper-body, pelvic floor, and intrinsic foot muscles are not included.'
                        : isFemaleMuscularPending
                          ? 'No anatomically accurate female muscular GLB with individually separated muscles is currently integrated. Load a local verified female GLB/glTF file or switch to Male Muscular (126 muscles).'
                          : resolveLocalizedText(activeSystem.summary, locale)}
                </p>
              </div>
            ) : (
              <p className="text-xs leading-relaxed text-[#525F73]">
                Click any bone or muscle on the 3D model—or search on the
                left—to inspect verified origins, insertions, actions,
                innervation, articulations, and clinical relevance.
              </p>
            )}

            {/* Session Progress */}
            {!isFemaleMuscularPending ? (
            <div className="rounded-xl border border-[#D6E3FB] bg-[#F7F9FC] p-3">
              <div className="flex items-center justify-between text-[11.5px]">
                <span className="font-semibold text-[#172033]">
                  {isFemaleDuMuscularActive
                    ? 'Female Lower-Limb Muscles'
                    : isMuscularActive
                      ? 'Muscular Exploration'
                      : isFemaleSkeletalActive
                        ? 'Female Skeletal Exploration'
                        : 'Skeletal Exploration'}
                </span>
                <span className="font-mono text-[11px] font-medium text-[#2563EB] tabular-nums">
                  {exploredCount}/{exploredTotal} ({exploredPercent}%)
                </span>
              </div>
              <div className="mt-2 h-2 overflow-hidden rounded-full border border-[#D6E3FB] bg-white">
                <div
                  className="h-full rounded-full bg-[#2563EB] transition-[width] duration-300"
                  style={{ width: `${exploredPercent}%` }}
                />
              </div>
              <div className="mt-2 flex items-center justify-between text-[10.5px] text-[#525F73]">
                <span>
                  {isFemaleDuMuscularActive
                    ? `${DU_FEMALE_AUDIT.muscleCount} muscles + ${DU_FEMALE_AUDIT.contextualCount} DU contextual`
                    : `${verifiedTotal} verified profiles live`}
                </span>
                {quizAttempts > 0 ? (
                  <span className="font-mono font-medium text-[#172033]">
                    Quiz: {quizCorrect}/{quizAttempts}
                  </span>
                ) : null}
              </div>
            </div>
            ) : null}

            {/* Active 3D Asset */}
            <div className="space-y-1.5 border-t border-[#D6E3FB] pt-3">
              <p className="font-mono text-[10px] font-semibold uppercase tracking-wider text-[#525F73]">
                Active 3D Asset
              </p>
              <div className="flex items-center justify-between gap-2 rounded-xl border border-[#D6E3FB] bg-[#F7F9FC] px-2.5 py-2">
                <div className="flex min-w-0 items-center gap-2">
                  <Box className="h-3.5 w-3.5 shrink-0 text-[#2563EB]" />
                  <span className="truncate font-mono text-[11px] font-medium text-[#172033]">
                    {modelSource.fileName ?? 'No GLB/glTF attached'}
                  </span>
                </div>
                {modelSource.mode === 'local-upload' ? (
                  <button
                    type="button"
                    onClick={onClearLocalModel}
                    aria-label="Restore default anatomy models"
                    title="Restore default anatomy models"
                    className="rounded p-1 text-[#525F73] transition-colors hover:bg-[#EAF2FF] hover:text-[#002A78]"
                  >
                    <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                ) : null}
              </div>
            </div>
          </div>
        )}

        {/* License-Accurate Asset Attribution */}
        {modelSource.mode === 'configured-url' ? (
          <div className="mt-4 rounded-xl border border-[#D6E3FB] bg-[#F7F9FC] p-3">
            {isFemaleMarrowActive ? (
              <>
                <div className="flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-wider text-[#525F73]">
                  <Scale className="h-3.5 w-3.5 text-[#2563EB]" aria-hidden="true" />
                  <span>
                    Asset Attribution (
                    {MARROW_FEMALE_ASSET_ATTRIBUTION.licenseName})
                  </span>
                </div>
                <p className="mt-1 text-[10.5px] leading-relaxed text-[#525F73]">
                  Derived from{' '}
                  <a
                    href="https://doi.org/10.48539/HBM352.BTSQ.586"
                    target="_blank"
                    rel="noreferrer"
                    className="font-medium text-[#2563EB] underline decoration-[#2563EB]/30 underline-offset-2 hover:text-[#1D4ED8]"
                  >
                    HuBMAP HRA United, Female v1.5
                  </a>{' '}
                  (Kristen Browne &amp; Heidi Schlehlein, 2023, CC BY 4.0;
                  Visible Human Project, NLM/NIH). Converted &amp; simplified by{' '}
                  <a
                    href="https://marrow.akhan.me/credits/"
                    target="_blank"
                    rel="noreferrer"
                    className="font-medium text-[#2563EB] underline decoration-[#2563EB]/30 underline-offset-2 hover:text-[#1D4ED8]"
                  >
                    Marrow
                  </a>{' '}
                  ({activeFemaleMarrowOverlayKeys.join(', ')}); derived GLBs
                  licensed{' '}
                  <a
                    href={MARROW_FEMALE_ASSET_ATTRIBUTION.licenseUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="font-medium text-[#2563EB] underline decoration-[#2563EB]/30 underline-offset-2 hover:text-[#1D4ED8]"
                  >
                    CC BY-SA 4.0
                  </a>
                  .
                </p>
              </>
            ) : isFemaleDuMuscularActive ? (
              <>
                <div className="flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-wider text-[#525F73]">
                  <Scale className="h-3.5 w-3.5 text-[#2563EB]" aria-hidden="true" />
                  <span>
                    Asset Attribution (
                    {FEMALE_MUSCULAR_ASSET_ATTRIBUTION.licenseName})
                  </span>
                </div>
                <p className="mt-1 text-[10.5px] leading-relaxed text-[#525F73]">
                  <a
                    href={DU_FEMALE_DATASET_PROVENANCE.datasetUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="font-medium text-[#2563EB] underline decoration-[#2563EB]/30 underline-offset-2 hover:text-[#1D4ED8]"
                  >
                    University of Denver Visible Human Female
                  </a>{' '}
                  (
                  <a
                    href={DU_FEMALE_DATASET_PROVENANCE.publicationUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="font-medium text-[#2563EB] underline decoration-[#2563EB]/30 underline-offset-2 hover:text-[#1D4ED8]"
                  >
                    Andreassen et al., Scientific Data 2022
                  </a>
                  ; DOI {DU_FEMALE_DATASET_PROVENANCE.datasetDoi}; NIH U01
                  AR072989). Licensed{' '}
                  <a
                    href={FEMALE_MUSCULAR_ASSET_ATTRIBUTION.licenseUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="font-medium text-[#2563EB] underline decoration-[#2563EB]/30 underline-offset-2 hover:text-[#1D4ED8]"
                  >
                    CC BY 4.0
                  </a>
                  .
                </p>
              </>
            ) : isFemaleSkeletalActive ? (
              <>
                <div className="flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-wider text-[#525F73]">
                  <Scale className="h-3.5 w-3.5 text-[#2563EB]" aria-hidden="true" />
                  <span>
                    Asset Attribution (
                    {FEMALE_SKELETAL_ASSET_ATTRIBUTION.licenseName})
                  </span>
                </div>
                <p className="mt-1 text-[10.5px] leading-relaxed text-[#525F73]">
                  Derived from the Visible Human Female (NLM/NIH) via{' '}
                  <a
                    href="https://cdn.humanatlas.io/digital-objects/ref-organ/united-female/v1.5/"
                    target="_blank"
                    rel="noreferrer"
                    className="font-medium text-[#2563EB] underline decoration-[#2563EB]/30 underline-offset-2 hover:text-[#1D4ED8]"
                  >
                    NIH Human Reference Atlas v1.5
                  </a>{' '}
                  (HuBMAP Consortium), Draco-compressed via Anatria3D. Licensed{' '}
                  <a
                    href={FEMALE_SKELETAL_ASSET_ATTRIBUTION.licenseUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="font-medium text-[#2563EB] underline decoration-[#2563EB]/30 underline-offset-2 hover:text-[#1D4ED8]"
                  >
                    CC BY 4.0
                  </a>
                  .
                </p>
              </>
            ) : (
              <>
                <div className="flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-wider text-[#525F73]">
                  <Scale className="h-3.5 w-3.5 text-[#2563EB]" aria-hidden="true" />
                  <span>Asset Attribution (CC BY-SA 4.0)</span>
                </div>
                <p className="mt-1 text-[10.5px] leading-relaxed text-[#525F73]">
                  Derived from{' '}
                  <a
                    href="https://www.z-anatomy.com"
                    target="_blank"
                    rel="noreferrer"
                    className="font-medium text-[#2563EB] underline decoration-[#2563EB]/30 underline-offset-2 hover:text-[#1D4ED8]"
                  >
                    Z-Anatomy
                  </a>{' '}
                  (CC BY-SA 4.0) &amp;{' '}
                  <a
                    href="https://dbarchive.biosciencedbc.jp/en/bodyparts3d/"
                    target="_blank"
                    rel="noreferrer"
                    className="font-medium text-[#2563EB] underline decoration-[#2563EB]/30 underline-offset-2 hover:text-[#1D4ED8]"
                  >
                    BodyParts3D
                  </a>{' '}
                  (DBCLS, CC BY-SA 2.1 JP).{' '}
                  {activeMaleMarrowOverlayKeys.length > 0
                    ? `Multi-system Male .lo overlays (${activeMaleMarrowOverlayKeys.join(', ')}) via Marrow (incl. UW Brainder/White Matter & Dundee CAHID CC BY 4.0 credits).`
                    : isMuscularActive
                      ? 'Muscular adaptation via Anatomy Atlas.'
                      : 'Skeletal conversion via Marrow.'}{' '}
                  Licensed{' '}
                  <a
                    href={
                      activeMaleMarrowOverlayKeys.length > 0
                        ? MARROW_MALE_ASSET_ATTRIBUTION.licenseUrl
                        : isMuscularActive
                          ? MUSCULAR_ASSET_ATTRIBUTION.licenseUrl
                          : SKELETAL_ASSET_ATTRIBUTION.licenseUrl
                    }
                    target="_blank"
                    rel="noreferrer"
                    className="font-medium text-[#2563EB] underline decoration-[#2563EB]/30 underline-offset-2 hover:text-[#1D4ED8]"
                  >
                    CC BY-SA 4.0
                  </a>
                  .
                </p>
              </>
            )}
          </div>
        ) : null}
      </div>
    </aside>
  );
});
