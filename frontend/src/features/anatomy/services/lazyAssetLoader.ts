import { useGLTF } from '@react-three/drei';
import { DEFAULT_SKELETAL_MODEL_URL } from '@/assets/anatomy';
import type { AnatomicalAssetConfig, AnatomicalBodyRegion } from '../types';

/** Local offline Draco decoders (zero external CDN dependency). */
export const DRACO_DECODER_PATH = '/draco/';

/** Meshopt decoder flag required for all Marrow .lo / .hi GLBs and skeletal.glb. */
export const USE_MESHOPT_DECODER = true;

const prefetchedUrls = new Set<string>();
let initialAssetPreloaded = false;

/**
 * Preloads ONLY the lightweight default male skeletal.glb (1.57 MB).
 * All other systems (female skeletal, muscular, future Marrow layers & .hi tiles)
 * load lazily on demand when activated by the user.
 */
export function preloadInitialAnatomyAsset(): void {
  if (initialAssetPreloaded) {
    return;
  }
  initialAssetPreloaded = true;
  prefetchedUrls.add(DEFAULT_SKELETAL_MODEL_URL);
  useGLTF.preload(
    DEFAULT_SKELETAL_MODEL_URL,
    DRACO_DECODER_PATH,
    USE_MESHOPT_DECODER,
  );
}

/**
 * Lazily prefetches a single anatomical GLB URL on demand (idempotent).
 */
export function prefetchAnatomyAsset(url: string | null | undefined): boolean {
  if (!url || prefetchedUrls.has(url)) {
    return false;
  }
  prefetchedUrls.add(url);
  useGLTF.preload(url, DRACO_DECODER_PATH, USE_MESHOPT_DECODER);
  return true;
}

/**
 * Evicts a non-default cached GLB from drei's loader cache to reclaim memory.
 * Never evicts the default male skeletal asset.
 */
export function releaseAnatomyAsset(url: string | null | undefined): boolean {
  if (!url || url === DEFAULT_SKELETAL_MODEL_URL) {
    return false;
  }
  prefetchedUrls.delete(url);
  useGLTF.clear(url);
  return true;
}

export function isAssetPrefetched(url: string): boolean {
  return prefetchedUrls.has(url);
}

export function getPrefetchedAssetUrls(): readonly string[] {
  return Array.from(prefetchedUrls);
}

export interface ResolvedConfigAssetUrls {
  readonly baseUrl: string | null;
  readonly subLayerUrls: readonly string[];
  readonly regionalTileUrls: readonly string[];
}

/**
 * Resolves the concrete GLB URLs to lazily mount for an `AnatomicalAssetConfig`,
 * supporting whole-body .lo bases, companion sub-layers, and optional .hi regional tiles.
 */
export function resolveAssetUrlsForConfig(
  config: AnatomicalAssetConfig | null | undefined,
  activeHiRegions?: ReadonlySet<Exclude<AnatomicalBodyRegion, 'whole-body'>>,
): ResolvedConfigAssetUrls {
  if (!config || !config.assetPath) {
    return {
      baseUrl: null,
      subLayerUrls: [],
      regionalTileUrls: [],
    };
  }

  const subLayerUrls = (config.subLayerAssetPaths ?? []).map(
    (sub) => sub.assetPath,
  );

  const regionalTileUrls =
    activeHiRegions && activeHiRegions.size > 0
      ? (config.regionalTiles ?? [])
          .filter((tile) => activeHiRegions.has(tile.region))
          .map((tile) => tile.assetPath)
      : [];

  return {
    baseUrl: config.assetPath,
    subLayerUrls,
    regionalTileUrls,
  };
}
