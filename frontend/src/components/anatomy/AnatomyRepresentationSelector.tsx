import { Columns2, User } from 'lucide-react';
import type { AnatomyViewMode } from '@/features/anatomy/types';

export interface AnatomyRepresentationSelectorProps {
  readonly viewMode: AnatomyViewMode;
  readonly femaleAvailable: boolean;
  readonly onChangeViewMode: (mode: AnatomyViewMode) => void;
}

const MODE_OPTIONS: readonly {
  readonly id: AnatomyViewMode;
  readonly label: string;
}[] = [
  { id: 'male', label: 'Male' },
  { id: 'female', label: 'Female' },
  { id: 'compare', label: 'Compare' },
] as const;

/**
 * Aetheris light-glass Male / Female / Compare anatomical representation selector.
 */
export function AnatomyRepresentationSelector({
  viewMode,
  femaleAvailable,
  onChangeViewMode,
}: AnatomyRepresentationSelectorProps) {
  return (
    <div
      role="group"
      aria-label="Anatomical representation mode"
      className="rounded-2xl border border-[#D6E3FB] bg-white/95 p-2 text-[#172033] shadow-[0_6px_20px_rgba(16,28,44,0.14)] backdrop-blur-md"
    >
      <div className="mb-1.5 flex items-center justify-between px-1.5">
        <span className="font-mono text-[10px] font-medium uppercase tracking-[0.12em] text-[#525F73]">
          Representation
        </span>
        <span className="rounded-full bg-[#EAF2FF] px-2 py-0.5 font-mono text-[9.5px] font-medium text-[#002A78]">
          {femaleAvailable ? 'M & F Live' : 'Male Live'}
        </span>
      </div>
      <div className="grid grid-cols-3 gap-1 rounded-xl border border-[#D6E3FB] bg-[#F7F9FC] p-0.5">
        {MODE_OPTIONS.map((option) => {
          const isActive = viewMode === option.id;
          return (
            <button
              key={option.id}
              type="button"
              onClick={() => onChangeViewMode(option.id)}
              aria-pressed={isActive}
              className={`inline-flex items-center justify-center gap-1 rounded-lg py-1.5 text-[11.5px] font-semibold transition-all duration-150 ${
                isActive
                  ? 'bg-[#2563EB] text-white shadow-[0_2px_6px_rgba(37,99,235,0.28)]'
                  : 'text-[#525F73] hover:bg-white hover:text-[#172033]'
              }`}
            >
              {option.id === 'compare' ? (
                <Columns2 className="h-3 w-3" aria-hidden="true" />
              ) : (
                <User className="h-3 w-3" aria-hidden="true" />
              )}
              <span>{option.label}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
