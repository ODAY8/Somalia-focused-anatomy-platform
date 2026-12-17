import { useMemo, useState } from 'react';
import { Activity, ArrowRight } from 'lucide-react';
import { MUSCLE_ACTION_LEARNING_MODULES } from '@/features/anatomy/data';
import { getVerifiedMusclesForAction } from '@/features/anatomy/services';
import type {
  MuscleActionCategory,
  MuscleLaterality,
  SupportedLocale,
} from '@/features/anatomy/types';
import { resolveLocalizedList, resolveLocalizedText } from '@/features/anatomy/types';

export interface MuscleActionsPanelProps {
  readonly selectedMeshName: string | null;
  readonly locale?: SupportedLocale;
  readonly onSelectMuscle: (glbMeshName: string) => void;
}

/**
 * Interactive Muscle Action Learning module styled in the Aetheris light-glass palette.
 */
export function MuscleActionsPanel({
  selectedMeshName,
  locale = 'en',
  onSelectMuscle,
}: MuscleActionsPanelProps) {
  const [selectedAction, setSelectedAction] =
    useState<MuscleActionCategory>('flexion');
  const [side, setSide] = useState<Exclude<MuscleLaterality, 'midline'>>(
    'left',
  );

  const activeModule = useMemo(
    () =>
      MUSCLE_ACTION_LEARNING_MODULES.find(
        (item) => item.action === selectedAction,
      ) ?? MUSCLE_ACTION_LEARNING_MODULES[0],
    [selectedAction],
  );

  const muscles = useMemo(
    () => getVerifiedMusclesForAction(selectedAction, side, locale),
    [selectedAction, side, locale],
  );

  return (
    <div className="rounded-2xl border border-[#D6E3FB] bg-white/95 p-3.5 text-[#172033] shadow-[0_8px_28px_rgba(16,28,44,0.16)] backdrop-blur-md">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-1.5">
          <Activity className="h-4 w-4 text-[#2563EB]" aria-hidden="true" />
          <h2 className="text-[13px] font-semibold text-[#172033]">
            Muscle Actions
          </h2>
        </div>

        <div className="flex rounded-lg border border-[#D6E3FB] bg-[#F7F9FC] p-0.5 text-[10.5px]">
          <button
            type="button"
            onClick={() => setSide('left')}
            className={`rounded-md px-2 py-0.5 font-semibold transition-colors ${
              side === 'left'
                ? 'bg-[#2563EB] text-white'
                : 'text-[#525F73] hover:text-[#172033]'
            }`}
          >
            Left
          </button>
          <button
            type="button"
            onClick={() => setSide('right')}
            className={`rounded-md px-2 py-0.5 font-semibold transition-colors ${
              side === 'right'
                ? 'bg-[#2563EB] text-white'
                : 'text-[#525F73] hover:text-[#172033]'
            }`}
          >
            Right
          </button>
        </div>
      </div>

      {/* 9 Action Selector Pills */}
      <div className="mt-2.5 flex flex-wrap gap-1">
        {MUSCLE_ACTION_LEARNING_MODULES.map((mod) => {
          const isActive = mod.action === selectedAction;
          return (
            <button
              key={mod.action}
              type="button"
              onClick={() => setSelectedAction(mod.action)}
              aria-pressed={isActive}
              className={`rounded-lg px-2 py-1 text-[11px] font-semibold capitalize transition-colors ${
                isActive
                  ? 'bg-[#2563EB] text-white shadow-[0_2px_6px_rgba(37,99,235,0.25)]'
                  : 'bg-[#F7F9FC] text-[#525F73] hover:bg-[#EAF2FF] hover:text-[#002A78]'
              }`}
            >
              {mod.action}
            </button>
          );
        })}
      </div>

      {activeModule ? (
        <div className="mt-3 space-y-2.5 border-t border-[#D6E3FB] pt-3">
          <div>
            <p className="text-[13px] font-semibold text-[#172033]">
              {resolveLocalizedText(activeModule.label, locale)}
            </p>
            <p className="mt-0.5 font-mono text-[10.5px] font-medium text-[#2563EB]">
              {resolveLocalizedText(activeModule.planeSummary, locale)}
            </p>
            <p className="mt-1 text-[11.5px] leading-relaxed text-[#525F73]">
              {resolveLocalizedText(activeModule.definition, locale)}
            </p>
          </div>

          <div className="rounded-xl border border-[#D6E3FB] bg-[#F7F9FC] px-2.5 py-2">
            <p className="font-mono text-[9.5px] font-medium uppercase tracking-wider text-[#525F73]">
              Key Joints
            </p>
            <p className="mt-0.5 text-[11.5px] font-medium text-[#172033]">
              {resolveLocalizedList(activeModule.primaryJoints, locale).join(
                ' · ',
              )}
            </p>
          </div>

          <div>
            <p className="mb-1.5 font-mono text-[10px] font-medium uppercase tracking-wider text-[#525F73]">
              Verified Muscles ({muscles.length})
            </p>
            <div className="aetheris-scroll max-h-48 space-y-1 overflow-y-auto pr-0.5">
              {muscles.map((muscle) => {
                const isSelected = selectedMeshName === muscle.glbMeshName;
                return (
                  <button
                    key={muscle.glbMeshName}
                    type="button"
                    onClick={() => onSelectMuscle(muscle.glbMeshName)}
                    className={`flex w-full items-center justify-between gap-2 rounded-lg px-2.5 py-1.5 text-left transition-colors ${
                      isSelected
                        ? 'bg-[#2563EB] text-white'
                        : 'bg-[#F7F9FC] text-[#172033] hover:bg-[#EAF2FF] hover:text-[#002A78]'
                    }`}
                  >
                    <div className="min-w-0">
                      <p className="truncate text-xs font-semibold">
                        {muscle.officialNameWithSide}
                      </p>
                      {muscle.commonName ? (
                        <p
                          className={`truncate text-[10.5px] ${
                            isSelected ? 'text-white/85' : 'text-[#525F73]'
                          }`}
                        >
                          {muscle.commonName}
                        </p>
                      ) : null}
                    </div>
                    <ArrowRight className="h-3 w-3 shrink-0 opacity-75" />
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
