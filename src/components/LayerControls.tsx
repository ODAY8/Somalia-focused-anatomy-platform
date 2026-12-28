import React, { useMemo, useState } from 'react';
import {
  ClipboardCheck,
  Info,
  Layers,
  RotateCcw,
  Search,
  X,
} from 'lucide-react';
import {
  AnatomyStructure,
  Gender,
  SYSTEM_CONFIGS,
  SYSTEM_MAP,
  SystemKey,
} from '../types/anatomy';
import {
  MUSCLE_SUBCATEGORIES,
  MuscleSubcategory,
} from '../utils/muscleCategories';
import { filterDiscoverableStructures } from '../utils/structureDiscovery';
import { matchesLocalizedSearch } from '../utils/somaliLocalization';
import type {
  LanguageMode,
  SomaliLocalizationDatabase,
  SourceCitation,
  TerminologyRegistryRecord,
} from '../types/terminology';

const LANGUAGE_OPTIONS: { mode: LanguageMode; label: string; title: string }[] = [
  { mode: 'en', label: 'EN', title: 'English & verified Latin terminology' },
  { mode: 'en_so', label: 'EN + SO', title: 'English with reviewed Somali localization' },
  { mode: 'so', label: 'SO', title: 'Somali-primary with English & Latin fallback' },
];

interface LayerControlsProps {
  gender: Gender;
  onGenderChange: (gender: Gender) => void;
  languageMode: LanguageMode;
  onLanguageModeChange: (mode: LanguageMode) => void;
  layerVisibility: Record<SystemKey, boolean>;
  onToggleLayer: (system: SystemKey) => void;
  layerOpacity: Record<SystemKey, number>;
  onOpacityChange: (system: SystemKey, opacity: number) => void;
  muscleSubcategoryVisibility: Record<MuscleSubcategory, boolean>;
  onToggleMuscleSubcategory: (category: MuscleSubcategory) => void;
  structures: Record<string, AnatomyStructure>;
  archivedIds?: ReadonlySet<string>;
  registryRecords?: Record<string, TerminologyRegistryRecord>;
  somaliDb?: SomaliLocalizationDatabase | null;
  citations?: Record<string, SourceCitation>;
  selectedId: string | null;
  hiddenIds: Set<string>;
  isolatedId: string | null;
  onSelectFromSearch: (structure: AnatomyStructure) => void;
  onRestoreAllHidden: () => void;
  onExitIsolation: () => void;
  onResetCamera: () => void;
  onOpenAbout: () => void;
  onOpenReviewQueue: () => void;
  mobileOpen?: boolean;
  onCloseMobile?: () => void;
  desktopOpen?: boolean;
}

export const LayerControls: React.FC<LayerControlsProps> = React.memo(({
  gender,
  onGenderChange,
  languageMode,
  onLanguageModeChange,
  layerVisibility,
  onToggleLayer,
  layerOpacity,
  onOpacityChange,
  muscleSubcategoryVisibility,
  onToggleMuscleSubcategory,
  structures,
  archivedIds,
  registryRecords,
  somaliDb,
  citations,
  selectedId,
  hiddenIds,
  isolatedId,
  onSelectFromSearch,
  onRestoreAllHidden,
  onExitIsolation,
  onResetCamera,
  onOpenAbout,
  onOpenReviewQueue,
  mobileOpen = false,
  onCloseMobile,
  desktopOpen = true,
}) => {
  const [query, setQuery] = useState('');

  // Filter search results to match the active anatomical model (Male vs Female)
  // and exclude archived_rollback records from normal production discovery
  const searchableStructures = useMemo(
    () => filterDiscoverableStructures(structures, gender, archivedIds),
    [structures, gender, archivedIds]
  );

  const searchResults = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return [];
    const matches: AnatomyStructure[] = [];
    for (let i = 0; i < searchableStructures.length; i++) {
      const s = searchableStructures[i];
      if (
        matchesLocalizedSearch(
          s,
          q,
          registryRecords?.[s.id],
          languageMode === 'en' ? null : somaliDb ?? null,
          citations
        )
      ) {
        matches.push(s);
        if (matches.length >= 30) break;
      }
    }
    return matches;
  }, [query, searchableStructures, registryRecords, somaliDb, citations, languageMode]);

  return (
    <>
      {mobileOpen && (
        <div
          aria-hidden="true"
          onClick={onCloseMobile}
          className="fixed inset-0 z-30 bg-slate-950/60 backdrop-blur-xs lg:hidden"
        />
      )}
      <aside
        data-testid="layers-sidebar"
        aria-label="Anatomy layers and search"
        className={`fixed inset-y-0 left-0 z-40 flex h-full w-72 max-w-[85vw] shrink-0 flex-col border-r border-[var(--border-default)] bg-[var(--bg-surface)] text-[var(--text-primary)] shadow-2xl transition-transform duration-200 lg:static lg:z-20 lg:w-64 lg:shadow-none ${
          mobileOpen ? 'translate-x-0' : '-translate-x-full'
        } ${desktopOpen ? 'lg:translate-x-0' : 'lg:hidden'}`}
      >
        {/* Compact Clinical Header */}
        <div className="flex items-center justify-between border-b border-[var(--border-default)] px-3.5 py-3">
          <div className="flex items-center gap-2 min-w-0">
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-[var(--accent-border)] bg-[var(--accent-soft)] text-[var(--accent-primary)]">
              <Layers className="h-4 w-4" />
            </div>
            <div className="min-w-0">
              <h2 className="text-xs font-semibold tracking-tight text-[var(--text-primary)] leading-tight truncate">
                Anatomy Layers
              </h2>
              <p className="text-[11px] text-[var(--text-muted)] truncate">
                {gender === 'male' ? 'Male Clinical Atlas' : 'Female Clinical Atlas'}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={onResetCamera}
              title="Reset camera view"
              aria-label="Reset camera view"
              className="inline-flex min-h-[34px] min-w-[34px] items-center justify-center rounded-lg border border-[var(--border-default)] bg-[var(--bg-subtle)] text-[var(--text-secondary)] transition hover:text-[var(--accent-primary)]"
            >
              <RotateCcw className="h-3.5 w-3.5" />
            </button>
            {onCloseMobile && (
              <button
                type="button"
                onClick={onCloseMobile}
                aria-label="Close layers drawer"
                className="inline-flex lg:hidden min-h-[34px] min-w-[34px] items-center justify-center rounded-lg border border-[var(--border-default)] bg-[var(--bg-subtle)] text-[var(--text-secondary)]"
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </div>
        </div>

        {/* Main Controls */}
        <div className="flex-1 space-y-4 overflow-y-auto px-3.5 py-3.5 pb-16 lg:pb-4">
          {/* Model Switcher — Male / Female */}
          <div className="grid grid-cols-2 gap-1 rounded-lg border border-[var(--border-default)] bg-[var(--bg-subtle)] p-1">
            {(['male', 'female'] as Gender[]).map((g) => {
              const active = gender === g;
              return (
                <button
                  key={g}
                  type="button"
                  onClick={() => onGenderChange(g)}
                  aria-pressed={active}
                  className={`min-h-[34px] rounded-md py-1.5 text-xs font-semibold capitalize transition ${
                    active
                      ? 'border border-[var(--accent-border)] bg-[var(--accent-soft)] text-[var(--accent-text)]'
                      : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  {g}
                </button>
              );
            })}
          </div>

          {/* Language Mode Selector — EN / EN + SO / SO */}
          <div
            className="grid grid-cols-3 gap-1 rounded-lg border border-[var(--border-default)] bg-[var(--bg-subtle)] p-1"
            role="group"
            aria-label="Language mode"
          >
            {LANGUAGE_OPTIONS.map((opt) => {
              const active = languageMode === opt.mode;
              return (
                <button
                  key={opt.mode}
                  type="button"
                  onClick={() => onLanguageModeChange(opt.mode)}
                  aria-pressed={active}
                  title={opt.title}
                  className={`min-h-[32px] rounded-md py-1 text-xs font-medium transition ${
                    active
                      ? 'border border-[var(--accent-border)] bg-[var(--accent-soft)] text-[var(--accent-text)]'
                      : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>

          {/* Accessible Search */}
          <div className="relative">
            <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[var(--text-muted)]" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              aria-label="Search anatomical structures"
              placeholder="Search anatomical part…"
              className="w-full min-h-[38px] rounded-lg border border-[var(--border-default)] bg-[var(--bg-subtle)] py-1.5 pl-8 pr-8 text-xs text-[var(--text-primary)] placeholder:text-[var(--text-muted)] transition focus:border-[var(--accent-primary)]"
            />
            {query && (
              <button
                type="button"
                onClick={() => setQuery('')}
                aria-label="Clear search"
                className="absolute right-2 top-1/2 -translate-y-1/2 text-[var(--text-muted)] hover:text-[var(--text-primary)]"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}

            {query.trim() && (
              <div className="mt-1.5 max-h-52 overflow-y-auto rounded-lg border border-[var(--border-default)] bg-[var(--bg-surface)] divide-y divide-[var(--border-default)] shadow-lg">
                {searchResults.length === 0 ? (
                  <div className="px-3 py-2.5 text-center text-xs text-[var(--text-muted)]">
                    No matching parts.
                  </div>
                ) : (
                  searchResults.map((item) => {
                    const sys = SYSTEM_MAP[item.system];
                    const isSelected = selectedId === item.id;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => {
                          onSelectFromSearch(item);
                          setQuery('');
                          onCloseMobile?.();
                        }}
                        className={`flex w-full min-h-[36px] items-center justify-between gap-2 px-2.5 py-2 text-left transition hover:bg-[var(--bg-subtle)] ${
                          isSelected ? 'bg-[var(--accent-soft)]' : ''
                        }`}
                      >
                        <span className="truncate text-xs font-medium text-[var(--text-primary)]">
                          {item.name}
                        </span>
                        <span
                          className="shrink-0 rounded px-1.5 py-0.5 text-[11px] font-medium"
                          style={{
                            backgroundColor: `${sys.color}20`,
                            color: sys.color,
                          }}
                        >
                          {sys.shortLabel}
                        </span>
                      </button>
                    );
                  })
                )}
              </div>
            )}
          </div>

          {/* Body Systems */}
          <section className="space-y-1.5">
            <div className="px-0.5 text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
              Body Systems
            </div>

            {SYSTEM_CONFIGS.map((cfg) => {
              const isVisible = layerVisibility[cfg.key];
              const opacity = layerOpacity[cfg.key];
              const pct = Math.round(opacity * 100);

              return (
                <div
                  key={cfg.key}
                  className={`rounded-lg border transition ${
                    isVisible
                      ? 'border-[var(--border-default)] bg-[var(--bg-subtle)]'
                      : 'border-transparent bg-transparent hover:bg-[var(--bg-subtle)]/60'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => onToggleLayer(cfg.key)}
                    aria-pressed={isVisible}
                    className="flex w-full min-h-[38px] items-center justify-between px-3 py-2 text-left"
                  >
                    <span className="flex items-center gap-2.5">
                      <span
                        className="h-2.5 w-2.5 rounded-full"
                        style={{
                          backgroundColor: cfg.color,
                          opacity: isVisible ? 1 : 0.35,
                        }}
                      />
                      <span
                        className={`text-xs font-medium ${
                          isVisible ? 'text-[var(--text-primary)]' : 'text-[var(--text-muted)]'
                        }`}
                      >
                        {cfg.shortLabel}
                      </span>
                    </span>

                    <span
                      className={`h-2.5 w-2.5 rounded-full transition ${
                        isVisible ? 'bg-[var(--accent-primary)]' : 'bg-[var(--border-strong)]'
                      }`}
                    />
                  </button>

                  {isVisible && (
                    <div className="space-y-2 px-3 pb-2.5">
                      <div className="flex items-center gap-2">
                        <input
                          type="range"
                          min={0}
                          max={1}
                          step={0.01}
                          value={opacity}
                          aria-label={`${cfg.shortLabel} opacity`}
                          onChange={(e) =>
                            onOpacityChange(cfg.key, parseFloat(e.target.value))
                          }
                          className="clinical-slider flex-1"
                        />
                        <span className="w-8 text-right font-mono text-[11px] text-[var(--text-muted)]">
                          {pct}%
                        </span>
                      </div>

                      {gender === 'male' && cfg.key === 'muscles' && (
                        <details className="pt-0.5">
                          <summary className="cursor-pointer text-[11px] font-medium text-[var(--text-muted)] hover:text-[var(--text-primary)]">
                            Structure categories (5)
                          </summary>
                          <div
                            className="mt-1.5 flex flex-wrap gap-1"
                            aria-label="Male muscular structure categories"
                          >
                            {MUSCLE_SUBCATEGORIES.map((sub) => {
                              const subOn = muscleSubcategoryVisibility[sub.key];
                              return (
                                <button
                                  key={sub.key}
                                  type="button"
                                  onClick={() => onToggleMuscleSubcategory(sub.key)}
                                  aria-pressed={subOn}
                                  title={`${sub.label} (${sub.count})`}
                                  className={`rounded border px-2 py-0.5 text-[11px] font-medium transition ${
                                    subOn
                                      ? 'border-[var(--accent-border)] bg-[var(--accent-soft)] text-[var(--accent-text)]'
                                      : 'border-[var(--border-default)] bg-[var(--bg-surface)] text-[var(--text-muted)]'
                                  }`}
                                >
                                  {sub.shortLabel}{' '}
                                  <span className="font-mono text-[10px] opacity-75">
                                    {sub.count}
                                  </span>
                                </button>
                              );
                            })}
                          </div>
                        </details>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </section>

          {/* Active Dissection Reset */}
          {(hiddenIds.size > 0 || isolatedId !== null) && (
            <section className="rounded-lg border border-amber-500/35 bg-amber-500/10 p-2.5 space-y-1.5">
              <div className="text-[11px] font-semibold uppercase tracking-wider text-amber-600 dark:text-amber-300">
                Dissection Active
              </div>
              {isolatedId && (
                <div className="flex items-center justify-between gap-2 text-xs text-[var(--text-primary)]">
                  <span className="truncate">
                    {structures[isolatedId]?.name ?? isolatedId}
                  </span>
                  <button
                    type="button"
                    onClick={onExitIsolation}
                    className="shrink-0 rounded bg-amber-500/20 px-2 py-1 text-[11px] font-medium text-amber-700 dark:text-amber-200"
                  >
                    Exit
                  </button>
                </div>
              )}
              {hiddenIds.size > 0 && (
                <div className="flex items-center justify-between gap-2 text-xs text-[var(--text-primary)]">
                  <span>{hiddenIds.size} hidden</span>
                  <button
                    type="button"
                    onClick={onRestoreAllHidden}
                    className="shrink-0 rounded bg-[var(--bg-surface)] px-2 py-1 text-[11px] font-medium text-[var(--accent-text)]"
                  >
                    Restore
                  </button>
                </div>
              )}
            </section>
          )}
        </div>

        {/* Footer: About & Reviewer Tools */}
        <div className="space-y-1.5 border-t border-[var(--border-default)] p-3">
          <button
            type="button"
            onClick={onOpenAbout}
            className="flex w-full min-h-[36px] items-center justify-center gap-1.5 rounded-lg border border-[var(--border-default)] bg-[var(--bg-subtle)] px-3 py-1.5 text-xs font-medium text-[var(--text-secondary)] transition hover:text-[var(--text-primary)]"
          >
            <Info className="h-3.5 w-3.5 text-[var(--accent-primary)]" />
            About &amp; Licences
          </button>
          <button
            type="button"
            onClick={onOpenReviewQueue}
            className="flex w-full min-h-[34px] items-center justify-center gap-1.5 rounded-lg border border-transparent px-3 py-1 text-[11px] font-medium text-[var(--text-muted)] transition hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)]"
          >
            <ClipboardCheck className="h-3.5 w-3.5" />
            Terminology Review (Internal)
          </button>
        </div>
      </aside>
    </>
  );
});

LayerControls.displayName = 'LayerControls';
