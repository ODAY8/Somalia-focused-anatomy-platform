import { useState } from 'react';
import {
  Activity,
  ArrowUpRight,
  BookMarked,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Crosshair,
  Droplets,
  Eye,
  EyeOff,
  Focus,
  MapPin,
  Stethoscope,
  Zap,
} from 'lucide-react';
import {
  ANATOMICAL_ASPECT_LABELS,
  LATERALITY_LABELS,
  MUSCLE_ACTION_LABELS,
  MUSCLE_GROUP_LABELS,
  MUSCLE_LAYER_LABELS,
  MUSCULAR_REGION_LABELS,
  SEX_SCOPE_LABELS,
  findComparativeNoteForStructure,
} from '@/features/anatomy/data';
import type {
  ResolvedMuscularStructure,
  SelectedMeshTelemetry,
  SupportedLocale,
} from '@/features/anatomy/types';
import { resolveLocalizedList, resolveLocalizedText } from '@/features/anatomy/types';

export interface MuscularInfoSectionProps {
  readonly selectedMesh: SelectedMeshTelemetry;
  readonly resolved: ResolvedMuscularStructure;
  readonly isIsolated: boolean;
  readonly isHidden: boolean;
  readonly locale?: SupportedLocale;
  readonly onFocusSelected: () => void;
  readonly onToggleIsolateSelected: () => void;
  readonly onToggleHideSelected: () => void;
  readonly onNavigateToRelatedBone: (skeletalGlbNodeName: string) => void;
}

/**
 * Medical-student-focused muscular reference panel styled in the Aetheris light-glass palette.
 */
export function MuscularInfoSection({
  selectedMesh,
  resolved,
  isIsolated,
  isHidden,
  locale = 'en',
  onFocusSelected,
  onToggleIsolateSelected,
  onToggleHideSelected,
  onNavigateToRelatedBone,
}: MuscularInfoSectionProps) {
  const [showTechnicalDetails, setShowTechnicalDetails] = useState(false);
  const comparativeNote = findComparativeNoteForStructure(
    'muscular',
    resolved.regionKey,
  );

  return (
    <div className="mt-3.5 space-y-3.5">
      {/* Status, Laterality & Layer Badges */}
      <div className="flex flex-wrap items-center gap-1.5">
        {resolved.verificationStatus === 'verified-reference' ? (
          <span className="inline-flex items-center gap-1 rounded-full bg-[#DCFCE7] px-2.5 py-0.5 text-[10.5px] font-semibold text-[#14532D]">
            <CheckCircle2 className="h-3 w-3 text-[#15803D]" aria-hidden="true" />
            <span>Verified Reference</span>
          </span>
        ) : (
          <span className="inline-flex items-center rounded-full bg-[#FEF3C7] px-2.5 py-0.5 text-[10.5px] font-semibold text-[#78350F]">
            Indexed · Pending Review
          </span>
        )}

        <span className="rounded-full bg-[#EAF2FF] px-2.5 py-0.5 text-[10.5px] font-semibold text-[#002A78]">
          {LATERALITY_LABELS[resolved.laterality]}
        </span>

        <span className="rounded-full bg-[#F7F9FC] px-2.5 py-0.5 text-[10.5px] font-medium text-[#525F73]">
          {MUSCLE_LAYER_LABELS[resolved.layerDepth]}
        </span>
      </div>

      {/* 1–3. Official Name, Latin Name, Common Name */}
      <div>
        <h3 className="font-display text-[20px] leading-snug text-[#172033]">
          {resolved.officialNameWithSide}
        </h3>
        <div className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs">
          {resolved.latinName ? (
            <span className="font-mono italic text-[#2563EB]">
              {resolved.latinName}
            </span>
          ) : null}
          {resolved.commonName ? (
            <span className="text-[#525F73]">&middot; {resolved.commonName}</span>
          ) : null}
        </div>
      </div>

      {/* 3D Interaction Actions */}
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
          aria-pressed={isIsolated}
          className={`inline-flex items-center justify-center gap-1.5 rounded-xl border px-2 py-1.5 text-[11.5px] font-semibold transition-colors ${
            isIsolated
              ? 'border-[#2563EB] bg-[#2563EB] text-white shadow-[0_2px_8px_rgba(37,99,235,0.3)]'
              : 'border-[#D6E3FB] bg-[#EAF2FF] text-[#002A78] hover:bg-[#2563EB] hover:text-white'
          }`}
        >
          <Focus className="h-3.5 w-3.5" />
          <span>{isIsolated ? 'Isolated' : 'Isolate'}</span>
        </button>
        <button
          type="button"
          onClick={onToggleHideSelected}
          aria-pressed={isHidden}
          className={`inline-flex items-center justify-center gap-1.5 rounded-xl border px-2 py-1.5 text-[11.5px] font-semibold transition-colors ${
            isHidden
              ? 'border-[#B45309]/30 bg-[#FEF3C7] text-[#78350F]'
              : 'border-[#D6E3FB] bg-[#F7F9FC] text-[#172033] hover:bg-[#EAF2FF] hover:text-[#002A78]'
          }`}
        >
          {isHidden ? (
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

      {/* 4–7. Region, Muscle Group, Aspect, Depth */}
      <div className="grid grid-cols-2 gap-2 rounded-xl border border-[#D6E3FB] bg-[#F7F9FC] p-3 text-xs">
        <div className="col-span-2 flex items-start gap-2">
          <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#2563EB]" />
          <div>
            <p className="font-mono text-[10px] font-medium uppercase tracking-wider text-[#525F73]">
              Region &amp; Aspect
            </p>
            <p className="mt-0.5 font-semibold text-[#172033]">
              {MUSCULAR_REGION_LABELS[resolved.region]} &middot;{' '}
              {ANATOMICAL_ASPECT_LABELS[resolved.aspect]}
            </p>
          </div>
        </div>
        <div className="border-t border-[#D6E3FB] pt-2">
          <p className="font-mono text-[10px] font-medium uppercase tracking-wider text-[#525F73]">
            Muscle Group
          </p>
          <p className="mt-0.5 text-[11.5px] font-semibold text-[#172033]">
            {MUSCLE_GROUP_LABELS[resolved.muscleGroup]}
          </p>
        </div>
        <div className="border-t border-[#D6E3FB] pt-2">
          <p className="font-mono text-[10px] font-medium uppercase tracking-wider text-[#525F73]">
            Layer
          </p>
          <p className="mt-0.5 text-[11.5px] font-semibold text-[#172033]">
            {MUSCLE_LAYER_LABELS[resolved.layerDepth]}
          </p>
        </div>
      </div>

      {/* Verified Educational Content (Fields 8–13) */}
      {resolved.record ? (
        <div className="space-y-3.5">
          <div>
            <p className="font-mono text-[10px] font-semibold uppercase tracking-wider text-[#525F73]">
              Overview
            </p>
            <p className="mt-1 text-[13px] leading-relaxed text-[#172033]">
              {resolveLocalizedText(resolved.record.description, locale)}
            </p>
          </div>

          {/* 8–9. Origin & Insertion */}
          <div className="space-y-2.5 rounded-xl border border-[#D6E3FB] bg-[#F7F9FC] p-3">
            <div>
              <p className="font-mono text-[10px] font-semibold uppercase tracking-wider text-[#2563EB]">
                Origin
              </p>
              <ul className="mt-1 space-y-1 text-xs text-[#172033]">
                {resolveLocalizedList(resolved.record.origin, locale).map(
                  (item) => (
                    <li key={item} className="flex items-start gap-2">
                      <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[#2563EB]" />
                      <span className="leading-relaxed">{item}</span>
                    </li>
                  ),
                )}
              </ul>
            </div>

            <div className="border-t border-[#D6E3FB] pt-2.5">
              <p className="font-mono text-[10px] font-semibold uppercase tracking-wider text-[#2563EB]">
                Insertion
              </p>
              <ul className="mt-1 space-y-1 text-xs text-[#172033]">
                {resolveLocalizedList(resolved.record.insertion, locale).map(
                  (item) => (
                    <li key={item} className="flex items-start gap-2">
                      <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[#2563EB]" />
                      <span className="leading-relaxed">{item}</span>
                    </li>
                  ),
                )}
              </ul>
            </div>
          </div>

          {/* 10. Main Actions */}
          <div>
            <div className="flex items-center gap-1.5 font-mono text-[10px] font-semibold uppercase tracking-wider text-[#525F73]">
              <Activity className="h-3.5 w-3.5 text-[#2563EB]" />
              <span>Main Actions</span>
            </div>
            <div className="mt-1.5 flex flex-wrap gap-1">
              {resolved.record.actionCategories.map((cat) => (
                <span
                  key={cat}
                  className="rounded-full bg-[#EAF2FF] px-2.5 py-0.5 text-[10.5px] font-semibold text-[#002A78]"
                >
                  {MUSCLE_ACTION_LABELS[cat]}
                </span>
              ))}
            </div>
            <ul className="mt-2 space-y-1.5 text-xs text-[#172033]">
              {resolveLocalizedList(resolved.record.mainActions, locale).map(
                (act) => (
                  <li key={act} className="flex items-start gap-2">
                    <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[#2563EB]" />
                    <span className="leading-relaxed">{act}</span>
                  </li>
                ),
              )}
            </ul>
          </div>

          {/* 11. Innervation & Blood Supply */}
          <div className="space-y-2 rounded-xl border border-[#D6E3FB] bg-[#F7F9FC] p-3 text-xs">
            <div className="flex items-start gap-2">
              <Zap className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#B45309]" />
              <div>
                <p className="font-mono text-[10px] font-medium uppercase tracking-wider text-[#525F73]">
                  Innervation
                </p>
                <p className="mt-0.5 leading-relaxed font-medium text-[#172033]">
                  {resolveLocalizedText(resolved.record.innervation, locale)}
                </p>
              </div>
            </div>

            {resolved.record.bloodSupply ? (
              <div className="flex items-start gap-2 border-t border-[#D6E3FB] pt-2">
                <Droplets className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#BA1A1A]" />
                <div>
                  <p className="font-mono text-[10px] font-medium uppercase tracking-wider text-[#525F73]">
                    Blood Supply
                  </p>
                  <p className="mt-0.5 leading-relaxed font-medium text-[#172033]">
                    {resolveLocalizedText(resolved.record.bloodSupply, locale)}
                  </p>
                </div>
              </div>
            ) : null}
          </div>

          {/* 12. Related Bones & Joints */}
          <div className="space-y-2">
            {resolved.relatedBoneLinks.length > 0 ? (
              <div>
                <p className="font-mono text-[10px] font-semibold uppercase tracking-wider text-[#525F73]">
                  Related Bones (Click to Inspect in 3D)
                </p>
                <div className="mt-1.5 flex flex-wrap gap-1.5">
                  {resolved.relatedBoneLinks.map((bone) => (
                    <button
                      key={bone.skeletalGlbNodeName}
                      type="button"
                      onClick={() =>
                        onNavigateToRelatedBone(bone.skeletalGlbNodeName)
                      }
                      className="inline-flex items-center gap-1 rounded-lg border border-[#D6E3FB] bg-[#F7F9FC] px-2.5 py-1 text-[11px] font-semibold text-[#172033] transition-colors hover:border-[#2563EB] hover:bg-[#EAF2FF] hover:text-[#002A78]"
                    >
                      <span>{bone.label}</span>
                      <ArrowUpRight className="h-3 w-3 text-[#2563EB]" />
                    </button>
                  ))}
                </div>
              </div>
            ) : null}

            <div>
              <p className="font-mono text-[10px] font-semibold uppercase tracking-wider text-[#525F73]">
                Related Joints
              </p>
              <p className="mt-1 text-xs text-[#172033]">
                {resolveLocalizedList(
                  resolved.record.relatedJoints,
                  locale,
                ).join(' · ')}
              </p>
            </div>
          </div>

          {/* 13. Clinical Relevance */}
          <div className="rounded-xl border border-[#D6E3FB] bg-[#EAF2FF]/65 p-3">
            <div className="flex items-center gap-1.5 text-[10.5px] font-semibold uppercase tracking-wider text-[#002A78]">
              <Stethoscope className="h-3.5 w-3.5 text-[#2563EB]" aria-hidden="true" />
              <span>Clinical Relevance</span>
            </div>
            <p className="mt-1.5 text-xs leading-relaxed text-[#172033]">
              {resolveLocalizedText(resolved.record.clinicalRelevance, locale)}
            </p>
          </div>

          {comparativeNote ? (
            <div className="rounded-xl border border-[#D6E3FB] bg-[#F7F9FC] p-3">
              <div className="flex flex-wrap items-center justify-between gap-1.5">
                <span className="font-mono text-[10px] font-semibold uppercase tracking-wider text-[#2563EB]">
                  Comparative Note
                </span>
                <span className="rounded-full bg-[#EAF2FF] px-2 py-0.5 text-[9.5px] font-semibold text-[#002A78]">
                  {SEX_SCOPE_LABELS[comparativeNote.sexScope]}
                </span>
              </div>
              <p className="mt-1.5 text-[11.5px] leading-relaxed text-[#172033]">
                {resolveLocalizedText(comparativeNote.summary, locale)}
              </p>
              <p className="mt-1.5 text-[10.5px] leading-relaxed text-[#525F73]">
                {resolveLocalizedText(
                  comparativeNote.individualVariationNote,
                  locale,
                )}
              </p>
            </div>
          ) : null}
        </div>
      ) : (
        <div className="rounded-xl border border-dashed border-[#BAC7DF] bg-[#F7F9FC] p-3">
          <p className="text-xs font-semibold text-[#172033]">
            Full Muscular Profile Pending Review
          </p>
          <p className="mt-1 text-[11px] leading-relaxed text-[#525F73]">
            This muscle mesh is verified from Z-Anatomy ({resolved.sourceName})
            and indexed by region, group, and layer. Detailed origins,
            insertions, innervation, clinical notes, and Somali translation will
            be added after academic review.
          </p>
        </div>
      )}

      {/* 14. Supporting References */}
      {resolved.references.length > 0 ? (
        <div className="border-t border-[#D6E3FB] pt-3">
          <div className="flex items-center gap-1.5 font-mono text-[10px] font-semibold uppercase tracking-wider text-[#525F73]">
            <BookMarked className="h-3.5 w-3.5 text-[#2563EB]" />
            <span>References</span>
          </div>
          <ul className="mt-1.5 space-y-1 text-[10.5px] leading-snug text-[#525F73]">
            {resolved.references.map((ref) => (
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

      {/* Secondary Collapsible Technical Mesh Telemetry */}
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
                GLB Mesh Node
              </dt>
              <dd className="mt-0.5 break-all font-mono text-[#172033]">
                {selectedMesh.meshNodeName}
              </dd>
            </div>
            <div className="col-span-2">
              <dt className="font-mono text-[9.5px] text-[#68758A]">
                Z-Anatomy Source Name
              </dt>
              <dd className="mt-0.5 font-mono text-[#172033]">
                {resolved.sourceName}
              </dd>
            </div>
            <div>
              <dt className="font-mono text-[9.5px] text-[#68758A]">Material</dt>
              <dd className="mt-0.5 truncate font-mono text-[#172033]">
                {selectedMesh.materialName ?? 'Atlas muscle'}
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
  );
}
