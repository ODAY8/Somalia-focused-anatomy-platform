import { Link, useLocation } from 'react-router-dom';
import {
  BookOpen,
  Columns2,
  FileUp,
  Layers,
  LayoutDashboard,
} from 'lucide-react';
import type {
  AnatomyLearningMode,
  AnatomyViewMode,
} from '@/features/anatomy/types';

export interface AnatomyNavigationProps {
  readonly viewMode?: AnatomyViewMode;
  readonly learningMode?: AnatomyLearningMode;
  readonly activeScopeLabel?: string;
  readonly loadedMeshCount?: number;
  readonly onChangeViewMode?: (mode: AnatomyViewMode) => void;
  readonly onToggleLearnMode?: () => void;
  readonly onRequestLocalUpload?: () => void;
}

function AetherisBrandMark() {
  return (
    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#2563EB] text-white shadow-[0_2px_8px_rgba(37,99,235,0.32)]">
      <svg
        viewBox="0 0 24 24"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="h-[18px] w-[18px]"
        aria-hidden="true"
      >
        <path
          d="M12 3.5V20.5"
          stroke="currentColor"
          strokeWidth="1.9"
          strokeLinecap="round"
        />
        <path
          d="M6.5 7.5C8.2 6.6 10 6.2 12 6.2C14 6.2 15.8 6.6 17.5 7.5"
          stroke="currentColor"
          strokeWidth="1.75"
          strokeLinecap="round"
        />
        <path
          d="M5.75 11.25C7.6 10.35 9.7 9.95 12 9.95C14.3 9.95 16.4 10.35 18.25 11.25"
          stroke="currentColor"
          strokeWidth="1.75"
          strokeLinecap="round"
        />
        <path
          d="M7.25 15C8.7 14.3 10.3 13.95 12 13.95C13.7 13.95 15.3 14.3 16.75 15"
          stroke="currentColor"
          strokeWidth="1.75"
          strokeLinecap="round"
        />
        <circle cx="12" cy="18.2" r="1.4" fill="currentColor" />
      </svg>
    </span>
  );
}

/**
 * Slim 56px Aetheris Anatomy clinical top shell.
 * Pairs crisp white chrome and #D6E3FB hairlines with the Deep Navy 3D viewport.
 */
export function AnatomyNavigation({
  viewMode = 'male',
  learningMode = 'explore',
  activeScopeLabel = 'Full Body · Skeletal',
  loadedMeshCount,
  onChangeViewMode,
  onToggleLearnMode,
  onRequestLocalUpload,
}: AnatomyNavigationProps) {
  const location = useLocation();
  const isCompare = viewMode === 'compare';
  const isLearningActive =
    !isCompare &&
    (learningMode === 'guided' ||
      learningMode === 'quiz' ||
      learningMode === 'actions');

  return (
    <header className="sticky top-0 z-30 flex h-14 w-full shrink-0 items-center justify-between gap-2 border-b border-[#D6E3FB] bg-white/95 px-3 text-[#172033] backdrop-blur-md sm:px-5">
      {/* Left: Brand Identity + Active Anatomical Scope */}
      <div className="flex min-w-0 items-center gap-2.5 sm:gap-4">
        <Link
          to="/"
          aria-label="Aetheris Anatomy — Return to Landing Page"
          title="Back to Virtual Anatomy Lab Home"
          className="flex shrink-0 items-center gap-2 text-[#172033] transition-opacity duration-150 hover:opacity-85"
        >
          <AetherisBrandMark />
          <span className="font-display text-[17px] tracking-[-0.015em] text-[#172033] sm:text-[19px]">
            <span className="sm:hidden">Aetheris</span>
            <span className="hidden sm:inline">Aetheris Anatomy</span>
          </span>
        </Link>

        <div
          className="hidden h-5 w-px bg-[#D6E3FB] md:block"
          aria-hidden="true"
        />

        <div className="hidden min-w-0 items-center gap-2 md:flex">
          <span className="inline-flex max-w-[260px] items-center gap-1.5 truncate rounded-lg border border-[#D6E3FB] bg-[#F7F9FC] px-2.5 py-1 text-[12px] font-semibold text-[#172033]">
            <Layers
              className="h-3.5 w-3.5 shrink-0 text-[#2563EB]"
              aria-hidden="true"
            />
            <span className="truncate">{activeScopeLabel}</span>
          </span>
          {typeof loadedMeshCount === 'number' && loadedMeshCount > 0 && !isCompare ? (
            <span className="hidden rounded-full bg-[#EAF2FF] px-2.5 py-0.5 font-mono text-[11px] font-medium text-[#002A78] lg:inline-flex">
              {loadedMeshCount} Meshes
            </span>
          ) : null}
        </div>
      </div>

      {/* Right: Male/Female Segmented Tabs, Compare, Learn & Quick Utilities */}
      <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
        {onChangeViewMode ? (
          <div
            role="tablist"
            aria-label="Anatomy model sex"
            className="inline-flex items-center gap-0.5 rounded-lg border border-[#D6E3FB] bg-[#F7F9FC] p-0.5"
          >
            <button
              type="button"
              role="tab"
              aria-selected={viewMode === 'male'}
              onClick={() => onChangeViewMode('male')}
              className={`rounded-md px-2.5 py-1 text-[12px] font-semibold transition-all duration-150 sm:px-3 ${
                viewMode === 'male'
                  ? 'bg-white text-[#2563EB] shadow-[0_1px_3px_rgba(16,28,44,0.08)]'
                  : 'text-[#525F73] hover:text-[#172033]'
              }`}
            >
              <span className="sm:hidden">M</span>
              <span className="hidden sm:inline">Male</span>
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={viewMode === 'female'}
              onClick={() => onChangeViewMode('female')}
              className={`rounded-md px-2.5 py-1 text-[12px] font-semibold transition-all duration-150 sm:px-3 ${
                viewMode === 'female'
                  ? 'bg-white text-[#2563EB] shadow-[0_1px_3px_rgba(16,28,44,0.08)]'
                  : 'text-[#525F73] hover:text-[#172033]'
              }`}
            >
              <span className="sm:hidden">F</span>
              <span className="hidden sm:inline">Female</span>
            </button>
          </div>
        ) : null}

        {onChangeViewMode ? (
          <button
            type="button"
            onClick={() => onChangeViewMode(isCompare ? 'male' : 'compare')}
            aria-pressed={isCompare}
            className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-[12px] font-semibold transition-colors duration-150 sm:px-3 ${
              isCompare
                ? 'border-[#2563EB] bg-[#2563EB] text-white shadow-[0_2px_8px_rgba(37,99,235,0.28)]'
                : 'border-[#D6E3FB] bg-white text-[#172033] hover:bg-[#EAF2FF] hover:text-[#002A78]'
            }`}
          >
            <Columns2 className="h-3.5 w-3.5" aria-hidden="true" />
            <span className="hidden sm:inline">Compare</span>
          </button>
        ) : null}

        {onToggleLearnMode ? (
          <button
            type="button"
            onClick={onToggleLearnMode}
            aria-pressed={isLearningActive}
            className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-[12px] font-semibold transition-colors duration-150 sm:px-3 ${
              isLearningActive
                ? 'border-[#2563EB] bg-[#2563EB] text-white shadow-[0_2px_8px_rgba(37,99,235,0.28)]'
                : 'border-[#D6E3FB] bg-white text-[#172033] hover:bg-[#EAF2FF] hover:text-[#002A78]'
            }`}
          >
            <BookOpen className="h-3.5 w-3.5" aria-hidden="true" />
            <span className="hidden sm:inline">Learn</span>
          </button>
        ) : null}

        {onRequestLocalUpload && !isCompare ? (
          <button
            type="button"
            onClick={onRequestLocalUpload}
            title="Load a local .glb or .gltf model"
            aria-label="Load local GLB model"
            className="hidden items-center gap-1.5 rounded-lg border border-[#D6E3FB] bg-[#F7F9FC] px-2.5 py-1.5 text-[12px] font-semibold text-[#525F73] transition-colors duration-150 hover:bg-[#EAF2FF] hover:text-[#002A78] xl:inline-flex"
          >
            <FileUp className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Load GLB</span>
          </button>
        ) : null}

        <div
          className="hidden h-5 w-px bg-[#D6E3FB] lg:block"
          aria-hidden="true"
        />

        <Link
          to="/dashboard"
          aria-current={location.pathname === '/dashboard' ? 'page' : undefined}
          title="Lab Overview & Systems Directory"
          className="hidden h-8 items-center gap-1.5 rounded-full border border-[#D6E3FB] bg-[#F7F9FC] px-2.5 text-[12px] font-semibold text-[#525F73] transition-colors duration-150 hover:bg-[#EAF2FF] hover:text-[#002A78] lg:inline-flex"
        >
          <LayoutDashboard className="h-3.5 w-3.5" aria-hidden="true" />
          <span className="hidden xl:inline">Overview</span>
        </Link>
      </div>
    </header>
  );
}
