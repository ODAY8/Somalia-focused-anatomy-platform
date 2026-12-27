type HoverListener = (hoveredId: string | null) => void;

/**
 * Lightweight external store for hover state so pointer-over transitions update
 * only the tiny HoverHud pill and the 1-2 affected meshes without re-rendering
 * App, LayerControls, ClinicalInspector, AnatomyCanvas, or LayerModel.
 */
export interface HoverStore {
  get: () => string | null;
  set: (id: string | null) => void;
  subscribe: (listener: HoverListener) => () => void;
}

export function createHoverStore(): HoverStore {
  let current: string | null = null;
  const listeners = new Set<HoverListener>();

  return {
    get: () => current,
    set: (next: string | null) => {
      if (current === next) return;
      current = next;
      listeners.forEach((fn) => fn(current));
    },
    subscribe: (listener: HoverListener) => {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
  };
}
