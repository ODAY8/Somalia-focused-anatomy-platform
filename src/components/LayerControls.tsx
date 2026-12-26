import React, { useMemo, useState } from 'react';
import {
  Eye,
  EyeOff,
  Layers,
  RotateCcw,
  Search,
  Sparkles,
  User,
  X,
} from 'lucide-react';
import {
  AnatomyStructure,
  Gender,
  SYSTEM_CONFIGS,
  SYSTEM_MAP,
  SystemKey,
} from '../types/anatomy';

interface LayerControlsProps {
  gender: Gender;
  onGenderChange: (gender: Gender) => void;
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
}

export const LayerControls: React.FC<LayerControlsProps> = ({
  gender,
  onGenderChange,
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
}) => {
  const [query, setQuery] = useState('');

  const allStructures = useMemo(() => Object.values(structures), [structures]);

  const searchResults = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return [];
    const matches: AnatomyStructure[] = [];
    for (let i = 0; i < allStructures.length; i++) {
      const s = allStructures[i];
      if (
        s.name.toLowerCase().includes(q) ||
        s.englishName.toLowerCase().includes(q) ||
        s.latinTerm.toLowerCase().includes(q) ||
        s.systemLabel.toLowerCase().includes(q)
      ) {
        matches.push(s);
        if (matches.length >= 40) break;
      }
    }
    return matches;
  }, [query, allStructures]);

  return (
    <aside className="z-20 flex h-full w-80 shrink-0 flex-col border-r border-slate-800/90 bg-slate-950/92 backdrop-blur-xl">
      {/* Brand Header */}
      <div className="flex items-center justify-between border-b border-slate-800/80 px-4 py-3.5">
        <div className="flex items-center gap-2.5">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-cyan-500/15 text-cyan-400 ring-1 ring-cyan-500/30">
            <Layers className="h-4 w-4" />
          </div>
          <div>
            <h1 className="text-sm font-semibold tracking-tight text-slate-100">
              Z-Anatomy 3D
            </h1>
            <p className="text-[11px] text-slate-400">
              Clinical Atlas · {allStructures.length.toLocaleString()} structures
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={onResetCamera}
          title="Reset camera view"
          className="rounded-lg border border-slate-800 bg-slate-900 p-1.5 text-slate-400 transition hover:border-slate-700 hover:text-cyan-300"
        >
          <RotateCcw className="h-3.5 w-3.5" />
        </button>
      </div>

      {/* Scrollable Body */}
      <div className="flex-1 space-y-5 overflow-y-auto px-4 py-4">
        {/* Gender Switcher */}
        <section>
          <label className="mb-2 flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
            <User className="h-3.5 w-3.5" />
            Anatomical Model
          </label>
          <div className="grid grid-cols-2 gap-1 rounded-lg border border-slate-800 bg-slate-900/90 p-1">
            {(['male', 'female'] as Gender[]).map((g) => {
              const active = gender === g;
              return (
                <button
                  key={g}
                  type="button"
                  onClick={() => onGenderChange(g)}
                  className={`rounded-md py-1.5 text-xs font-medium capitalize transition ${
                    active
                      ? 'bg-cyan-500/20 text-cyan-200 ring-1 ring-cyan-500/40'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  {g}
                </button>
              );
            })}
          </div>
        </section>

        {/* Structure Search */}
        <section>
          <label className="mb-2 flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
            <Search className="h-3.5 w-3.5" />
            Search Structures (EN / TA2)
          </label>
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-500" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="e.g. Femur, Biceps, Aorta, Sciatic…"
              className="w-full rounded-lg border border-slate-800 bg-slate-900/90 py-2 pl-8 pr-8 text-xs text-slate-100 placeholder-slate-500 outline-none transition focus:border-cyan-500/60 focus:ring-1 focus:ring-cyan-500/30"
            />
            {query && (
              <button
                type="button"
                onClick={() => setQuery('')}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-500 hover:text-slate-300"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>

          {query.trim() && (
            <div className="mt-2 max-h-56 overflow-y-auto rounded-lg border border-slate-800 bg-slate-900/95 divide-y divide-slate-800/70">
              {searchResults.length === 0 ? (
                <div className="px-3 py-3 text-center text-xs text-slate-500">
                  No matching structures found.
                </div>
              ) : (
                searchResults.map((item) => {
                  const sys = SYSTEM_MAP[item.system];
                  const isSelected = selectedId === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => onSelectFromSearch(item)}
                      className={`flex w-full items-start justify-between gap-2 px-3 py-2 text-left transition hover:bg-slate-800/80 ${
                        isSelected ? 'bg-cyan-500/15' : ''
                      }`}
                    >
                      <div className="min-w-0">
                        <div className="truncate text-xs font-medium text-slate-100">
                          {item.name}
                        </div>
                        <div className="truncate text-[11px] italic text-slate-400">
                          {item.latinTerm}
                        </div>
                      </div>
                      <span
                        className="mt-0.5 shrink-0 rounded px-1.5 py-0.5 text-[10px] font-medium"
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
        </section>

        {/* System Visibility & X-Ray Opacity */}
        <section>
          <div className="mb-2 flex items-center justify-between">
            <span className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
              <Sparkles className="h-3.5 w-3.5" />
              Anatomical Layers & X-Ray
            </span>
          </div>

          <div className="space-y-2">
            {SYSTEM_CONFIGS.map((cfg) => {
              const isVisible = layerVisibility[cfg.key];
              const opacity = layerOpacity[cfg.key];
              const pct = Math.round(opacity * 100);

              return (
                <div
                  key={cfg.key}
                  className={`rounded-xl border p-3 transition ${
                    isVisible
                      ? 'border-slate-800 bg-slate-900/80'
                      : 'border-slate-800/50 bg-slate-900/30 opacity-70'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <button
                      type="button"
                      onClick={() => onToggleLayer(cfg.key)}
                      className="flex items-center gap-2.5 text-left"
                    >
                      <span
                        className="h-2.5 w-2.5 rounded-full shadow-sm"
                        style={{ backgroundColor: cfg.color }}
                      />
                      <span className="text-xs font-medium text-slate-100">
                        {cfg.shortLabel}
                      </span>
                    </button>

                    <button
                      type="button"
                      onClick={() => onToggleLayer(cfg.key)}
                      aria-label={`Toggle ${cfg.shortLabel}`}
                      className={`flex items-center gap-1 rounded-md px-2 py-1 text-[11px] font-medium transition ${
                        isVisible
                          ? 'bg-cyan-500/15 text-cyan-300 ring-1 ring-cyan-500/30'
                          : 'bg-slate-800 text-slate-400 hover:text-slate-200'
                      }`}
                    >
                      {isVisible ? (
                        <>
                          <Eye className="h-3 w-3" />
                          <span>On</span>
                        </>
                      ) : (
                        <>
                          <EyeOff className="h-3 w-3" />
                          <span>Off</span>
                        </>
                      )}
                    </button>
                  </div>

                  {/* X-Ray / Opacity Slider */}
                  {isVisible && (
                    <div className="mt-2.5 flex items-center gap-2.5">
                      <span className="w-10 text-[10px] font-medium text-slate-400">
                        X-Ray
                      </span>
                      <input
                        type="range"
                        min={0.05}
                        max={1}
                        step={0.01}
                        value={opacity}
                        onChange={(e) =>
                          onOpacityChange(cfg.key, parseFloat(e.target.value))
                        }
                        className="clinical-slider flex-1"
                      />
                      <span className="w-8 text-right font-mono text-[10px] text-slate-300">
                        {pct}%
                      </span>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </section>

        {/* Active Dissection State */}
        {(hiddenIds.size > 0 || isolatedId !== null) && (
          <section className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-3 space-y-2">
            <div className="text-[11px] font-semibold uppercase tracking-wider text-amber-300">
              Virtual Dissection Active
            </div>
            {isolatedId && (
              <div className="flex items-center justify-between gap-2 text-xs text-slate-200">
                <span className="truncate">
                  Isolated: <strong>{structures[isolatedId]?.name ?? isolatedId}</strong>
                </span>
                <button
                  type="button"
                  onClick={onExitIsolation}
                  className="shrink-0 rounded bg-amber-500/20 px-2 py-0.5 text-[11px] font-medium text-amber-200 hover:bg-amber-500/30"
                >
                  Exit
                </button>
              </div>
            )}
            {hiddenIds.size > 0 && (
              <div className="flex items-center justify-between gap-2 text-xs text-slate-200">
                <span>{hiddenIds.size} hidden structure{hiddenIds.size > 1 ? 's' : ''}</span>
                <button
                  type="button"
                  onClick={onRestoreAllHidden}
                  className="shrink-0 rounded bg-slate-800 px-2 py-0.5 text-[11px] font-medium text-cyan-300 hover:bg-slate-700"
                >
                  Restore All
                </button>
              </div>
            )}
          </section>
        )}
      </div>
    </aside>
  );
};
