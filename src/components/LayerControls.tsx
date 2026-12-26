import React, { useMemo, useState } from 'react';
import {
  Info,
  Layers,
  RotateCcw,
  Search,
  X,
} from 'lucide-react';
import {
  AnatomyStructure,
  SYSTEM_CONFIGS,
  SYSTEM_MAP,
  SystemKey,
} from '../types/anatomy';

interface LayerControlsProps {
  layerVisibility: Record<SystemKey, boolean>;
  onToggleLayer: (system: SystemKey) => void;
  layerOpacity: Record<SystemKey, number>;
  onOpacityChange: (system: SystemKey, opacity: number) => void;
  structures: Record<string, AnatomyStructure>;
  selectedId: string | null;
  hiddenIds: Set<string>;
  isolatedId: string | null;
  onSelectFromSearch: (structure: AnatomyStructure) => void;
  onRestoreAllHidden: () => void;
  onExitIsolation: () => void;
  onResetCamera: () => void;
  onOpenAbout: () => void;
}

export const LayerControls: React.FC<LayerControlsProps> = ({
  layerVisibility,
  onToggleLayer,
  layerOpacity,
  onOpacityChange,
  structures,
  selectedId,
  hiddenIds,
  isolatedId,
  onSelectFromSearch,
  onRestoreAllHidden,
  onExitIsolation,
  onResetCamera,
  onOpenAbout,
}) => {
  const [query, setQuery] = useState('');

  // Exclude female-only tagged entries from search while Female model is "Coming soon"
  const searchableStructures = useMemo(
    () =>
      Object.values(structures).filter(
        (s) =>
          !s.name.includes('(Female)') &&
          !s.name.includes('Female body surface') &&
          !['Uterus', 'Ovary', 'Uterine tube.l', 'Uterine tube.r', 'Ligament of ovary'].includes(s.id)
      ),
    [structures]
  );

  const searchResults = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return [];
    const matches: AnatomyStructure[] = [];
    for (let i = 0; i < searchableStructures.length; i++) {
      const s = searchableStructures[i];
      if (
        s.name.toLowerCase().includes(q) ||
        s.englishName.toLowerCase().includes(q) ||
        s.latinTerm.toLowerCase().includes(q) ||
        s.systemLabel.toLowerCase().includes(q)
      ) {
        matches.push(s);
        if (matches.length >= 30) break;
      }
    }
    return matches;
  }, [query, searchableStructures]);

  return (
    <aside className="z-20 flex h-full w-64 shrink-0 flex-col border-r border-slate-800/80 bg-slate-950/92 backdrop-blur-xl">
      {/* Compact Header */}
      <div className="flex items-center justify-between border-b border-slate-800/80 px-3.5 py-3">
        <div className="flex items-center gap-2">
          <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-cyan-500/15 text-cyan-400 ring-1 ring-cyan-500/30">
            <Layers className="h-3.5 w-3.5" />
          </div>
          <div>
            <h1 className="text-sm font-semibold tracking-tight text-slate-100 leading-tight">
              Z-Anatomy 3D
            </h1>
            <p className="text-[10px] text-slate-400">Male Clinical Atlas</p>
          </div>
        </div>
        <button
          type="button"
          onClick={onResetCamera}
          title="Reset camera view"
          aria-label="Reset camera view"
          className="rounded-lg border border-slate-800 bg-slate-900 p-1.5 text-slate-400 transition hover:border-slate-700 hover:text-cyan-300"
        >
          <RotateCcw className="h-3.5 w-3.5" />
        </button>
      </div>

      {/* Main Controls */}
      <div className="flex-1 space-y-4 overflow-y-auto px-3.5 py-3.5">
        {/* Model Switcher — Male active, Female behind Coming soon */}
        <div className="grid grid-cols-2 gap-1 rounded-lg border border-slate-800 bg-slate-900/90 p-1">
          <div className="flex items-center justify-center rounded-md bg-cyan-500/20 py-1.5 text-xs font-medium text-cyan-200 ring-1 ring-cyan-500/40">
            Male
          </div>
          <button
            type="button"
            disabled
            aria-disabled="true"
            title="Female model coming soon"
            className="flex flex-col items-center justify-center rounded-md py-1 text-slate-500 cursor-not-allowed"
          >
            <span className="text-[11px] font-medium leading-none">Female</span>
            <span className="mt-0.5 text-[9px] font-semibold uppercase tracking-wide text-amber-400/90">
              Coming soon
            </span>
          </button>
        </div>

        {/* Simple Search */}
        <div className="relative">
          <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-500" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search part…"
            className="w-full rounded-lg border border-slate-800 bg-slate-900/90 py-1.5 pl-8 pr-7 text-xs text-slate-100 placeholder-slate-500 outline-none transition focus:border-cyan-500/60"
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery('')}
              aria-label="Clear search"
              className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-500 hover:text-slate-300"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}

          {query.trim() && (
            <div className="mt-1.5 max-h-52 overflow-y-auto rounded-lg border border-slate-800 bg-slate-900/98 divide-y divide-slate-800/70">
              {searchResults.length === 0 ? (
                <div className="px-3 py-2.5 text-center text-xs text-slate-500">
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
                      }}
                      className={`flex w-full items-center justify-between gap-2 px-2.5 py-2 text-left transition hover:bg-slate-800/80 ${
                        isSelected ? 'bg-cyan-500/15' : ''
                      }`}
                    >
                      <span className="truncate text-xs font-medium text-slate-100">
                        {item.name}
                      </span>
                      <span
                        className="shrink-0 rounded px-1.5 py-0.5 text-[10px] font-medium"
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

        {/* Simple System Buttons */}
        <section className="space-y-1.5">
          <div className="px-0.5 text-[10px] font-semibold uppercase tracking-wider text-slate-400">
            Systems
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
                    ? 'border-slate-800 bg-slate-900/80'
                    : 'border-transparent bg-slate-900/35 hover:bg-slate-900/60'
                }`}
              >
                <button
                  type="button"
                  onClick={() => onToggleLayer(cfg.key)}
                  aria-pressed={isVisible}
                  className="flex w-full items-center justify-between px-3 py-2 text-left"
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
                        isVisible ? 'text-slate-100' : 'text-slate-400'
                      }`}
                    >
                      {cfg.shortLabel}
                    </span>
                  </span>

                  <span
                    className={`h-2 w-2 rounded-full transition ${
                      isVisible ? 'bg-cyan-400 shadow-[0_0_6px_rgba(34,211,238,0.8)]' : 'bg-slate-700'
                    }`}
                  />
                </button>

                {isVisible && (
                  <div className="flex items-center gap-2 px-3 pb-2">
                    <input
                      type="range"
                      min={0.05}
                      max={1}
                      step={0.01}
                      value={opacity}
                      aria-label={`${cfg.shortLabel} opacity`}
                      onChange={(e) =>
                        onOpacityChange(cfg.key, parseFloat(e.target.value))
                      }
                      className="clinical-slider flex-1"
                    />
                    <span className="w-7 text-right font-mono text-[10px] text-slate-400">
                      {pct}%
                    </span>
                  </div>
                )}
              </div>
            );
          })}
        </section>

        {/* Active Dissection Reset */}
        {(hiddenIds.size > 0 || isolatedId !== null) && (
          <section className="rounded-lg border border-amber-500/30 bg-amber-500/10 p-2.5 space-y-1.5">
            <div className="text-[10px] font-semibold uppercase tracking-wider text-amber-300">
              Dissection Active
            </div>
            {isolatedId && (
              <div className="flex items-center justify-between gap-2 text-[11px] text-slate-200">
                <span className="truncate">
                  {structures[isolatedId]?.name ?? isolatedId}
                </span>
                <button
                  type="button"
                  onClick={onExitIsolation}
                  className="shrink-0 rounded bg-amber-500/20 px-1.5 py-0.5 text-[10px] font-medium text-amber-200 hover:bg-amber-500/30"
                >
                  Exit
                </button>
              </div>
            )}
            {hiddenIds.size > 0 && (
              <div className="flex items-center justify-between gap-2 text-[11px] text-slate-200">
                <span>{hiddenIds.size} hidden</span>
                <button
                  type="button"
                  onClick={onRestoreAllHidden}
                  className="shrink-0 rounded bg-slate-800 px-1.5 py-0.5 text-[10px] font-medium text-cyan-300 hover:bg-slate-700"
                >
                  Restore
                </button>
              </div>
            )}
          </section>
        )}
      </div>

      {/* Footer: About & Licences */}
      <div className="border-t border-slate-800/80 p-3">
        <button
          type="button"
          onClick={onOpenAbout}
          className="flex w-full items-center justify-center gap-1.5 rounded-lg border border-slate-800 bg-slate-900/80 px-3 py-2 text-xs font-medium text-slate-300 transition hover:border-cyan-500/40 hover:bg-slate-800 hover:text-cyan-200"
        >
          <Info className="h-3.5 w-3.5 text-cyan-400" />
          About &amp; Licences
        </button>
      </div>
    </aside>
  );
};
