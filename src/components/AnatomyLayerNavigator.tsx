import React from 'react';
import { Eye, EyeOff, Focus, Layers, RotateCcw, Sparkles } from 'lucide-react';
import type { SystemKey } from '../types/anatomy';
import type { AnatomicalRegionDefinition, RegionLayerDefinition } from '../types/anatomyDissection';
import { computeIsolatedLayerVisibility, computeNextLayerToReveal } from '../utils/anatomyDissectionEngine';

interface AnatomyLayerNavigatorProps {
  region: AnatomicalRegionDefinition;
  layerVisibility: Record<SystemKey, boolean>;
  layerOpacity: Record<SystemKey, number>;
  onToggleSystemVisibility: (sys: SystemKey) => void;
  onSetLayerVisibility: (next: Record<SystemKey, boolean>) => void;
  onSetSystemOpacity: (sys: SystemKey, opacity: number) => void;
  onRestoreAllLayers: () => void;
  onResetRegion: () => void;
}

export const AnatomyLayerNavigator: React.FC<AnatomyLayerNavigatorProps> = React.memo(
  ({
    region,
    layerVisibility,
    layerOpacity,
    onToggleSystemVisibility,
    onSetLayerVisibility,
    onSetSystemOpacity,
    onRestoreAllLayers,
    onResetRegion,
  }) => {
    const nextRevealLayer = computeNextLayerToReveal(region, layerVisibility);

    const handleIsolateLayer = (layer: RegionLayerDefinition) => {
      const isolated = computeIsolatedLayerVisibility(layer);
      if (isolated) {
        onSetLayerVisibility(isolated);
        if (layer.mappedSystemKey) {
          onSetSystemOpacity(
            layer.mappedSystemKey,
            layer.representationMode === 'transparency_only' ? 0.35 : 1.0
          );
        }
      }
    };

    const handleRevealNextLayer = () => {
      if (!nextRevealLayer || !nextRevealLayer.mappedSystemKey) return;
      onSetLayerVisibility({
        ...layerVisibility,
        [nextRevealLayer.mappedSystemKey]: true,
      });
    };

    return (
      <div
        data-testid="anatomy-layer-navigator"
        className="rounded-lg border border-slate-800 bg-slate-900/70 p-2.5 space-y-2.5 text-xs"
      >
        <div className="flex flex-wrap items-center justify-between gap-1.5">
          <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-slate-300">
            <Layers className="h-3.5 w-3.5 text-cyan-400" />
            Layer Navigator
          </span>
          <div className="flex flex-wrap items-center gap-1">
            {nextRevealLayer && (
              <button
                type="button"
                data-testid="layer-reveal-next-btn"
                onClick={handleRevealNextLayer}
                className="inline-flex items-center gap-1 rounded border border-cyan-500/40 bg-cyan-500/15 px-2 py-0.5 text-[10px] font-medium text-cyan-200 hover:bg-cyan-500/25"
              >
                <Sparkles className="h-2.5 w-2.5" />
                Reveal Next
              </button>
            )}
            <button
              type="button"
              data-testid="layer-restore-all-btn"
              onClick={onRestoreAllLayers}
              className="rounded border border-slate-700 bg-slate-950 px-2 py-0.5 text-[10px] text-slate-300 hover:border-slate-600 hover:text-white"
            >
              Restore All
            </button>
            <button
              type="button"
              data-testid="layer-reset-region-btn"
              onClick={onResetRegion}
              className="inline-flex items-center gap-1 rounded border border-slate-700 bg-slate-950 px-2 py-0.5 text-[10px] text-slate-300 hover:border-slate-600 hover:text-white"
            >
              <RotateCcw className="h-2.5 w-2.5" />
              Reset Region
            </button>
          </div>
        </div>

        <div className="space-y-1.5">
          {region.layers.map((layer) => {
            const isMissing = layer.representationMode === 'not_available' || !layer.mappedSystemKey;
            const isTransparency = layer.representationMode === 'transparency_only';
            const sysKey = layer.mappedSystemKey;
            const isVisible = sysKey ? layerVisibility[sysKey] : false;
            const currentOpacity = sysKey ? Math.round((layerOpacity[sysKey] ?? 1) * 100) : 0;

            return (
              <div
                key={layer.layerId}
                data-testid={`dissection-layer-${layer.layerId}`}
                data-representation-mode={layer.representationMode}
                className={`rounded-md border px-2 py-1.5 ${
                  isMissing
                    ? 'border-slate-800/70 bg-slate-950/40 opacity-70'
                    : 'border-slate-800 bg-slate-950/80'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5">
                      <span className="font-medium text-slate-100 truncate">{layer.label}</span>
                      {isTransparency && (
                        <span className="rounded bg-amber-500/15 border border-amber-500/30 px-1 py-0.5 text-[9px] text-amber-200">
                          Transparency
                        </span>
                      )}
                    </div>
                    <p className="text-[10px] text-slate-400 leading-snug mt-0.5">
                      {isMissing
                        ? '3D asset not available for this layer.'
                        : isTransparency
                          ? 'Transparency view — geometry remains unchanged.'
                          : layer.availabilityNote}
                    </p>
                  </div>

                  {!isMissing && sysKey && (
                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        data-testid={`layer-toggle-${layer.layerId}`}
                        onClick={() => onToggleSystemVisibility(sysKey)}
                        className={`inline-flex items-center gap-1 rounded border px-1.5 py-0.5 text-[10px] font-medium ${
                          isVisible
                            ? 'border-cyan-500/40 bg-cyan-500/15 text-cyan-200'
                            : 'border-slate-700 bg-slate-900 text-slate-400 hover:text-slate-200'
                        }`}
                        title={isVisible ? 'Hide layer' : 'Show layer'}
                      >
                        {isVisible ? <Eye className="h-3 w-3" /> : <EyeOff className="h-3 w-3" />}
                        {isVisible ? 'Hide' : 'Show'}
                      </button>
                      <button
                        type="button"
                        data-testid={`layer-isolate-${layer.layerId}`}
                        onClick={() => handleIsolateLayer(layer)}
                        className="inline-flex items-center gap-1 rounded border border-slate-700 bg-slate-900 px-1.5 py-0.5 text-[10px] text-slate-300 hover:border-cyan-500/40 hover:text-cyan-200"
                        title="Isolate this layer"
                      >
                        <Focus className="h-3 w-3" />
                        Isolate
                      </button>
                    </div>
                  )}
                </div>

                {!isMissing && isTransparency && sysKey && isVisible && (
                  <div className="mt-1.5 flex items-center gap-2">
                    <span className="text-[10px] text-slate-400">Opacity {currentOpacity}%</span>
                    <input
                      type="range"
                      min={5}
                      max={100}
                      step={5}
                      value={currentOpacity}
                      onChange={(e) => onSetSystemOpacity(sysKey, Number(e.target.value) / 100)}
                      className="h-1 flex-1 accent-amber-400"
                    />
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    );
  }
);

AnatomyLayerNavigator.displayName = 'AnatomyLayerNavigator';
