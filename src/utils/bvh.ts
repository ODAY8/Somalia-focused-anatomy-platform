import * as THREE from 'three';
import {
  acceleratedRaycast,
  computeBoundsTree,
  disposeBoundsTree,
} from 'three-mesh-bvh';

// Patch BufferGeometry prototype once for BVH build/disposal support
const proto = THREE.BufferGeometry.prototype as unknown as Record<string, unknown>;
if (!proto.computeBoundsTree) {
  proto.computeBoundsTree = computeBoundsTree;
}
if (!proto.disposeBoundsTree) {
  proto.disposeBoundsTree = disposeBoundsTree;
}

export interface BvhMetrics {
  builtCount: number;
  disposedCount: number;
  activeCount: number;
  totalBuildMs: number;
  maxBuildMs: number;
}

const metrics: BvhMetrics = {
  builtCount: 0,
  disposedCount: 0,
  activeCount: 0,
  totalBuildMs: 0,
  maxBuildMs: 0,
};

if (typeof window !== 'undefined') {
  (window as unknown as { __BVH_METRICS__?: BvhMetrics }).__BVH_METRICS__ = metrics;
}

// Track active consumers per shared BufferGeometry so BVHs are built once
// and disposed cleanly when all consumers unmount.
const bvhRefCounts = new WeakMap<THREE.BufferGeometry, number>();

export function acquireGeometryBVH(geometry: THREE.BufferGeometry): void {
  const count = bvhRefCounts.get(geometry) ?? 0;
  bvhRefCounts.set(geometry, count + 1);

  const g = geometry as unknown as {
    boundsTree?: unknown;
    computeBoundsTree?: (options?: { maxLeafTris?: number }) => unknown;
  };
  if (!g.boundsTree && g.computeBoundsTree && geometry.attributes.position) {
    const t0 = typeof performance !== 'undefined' ? performance.now() : 0;
    g.computeBoundsTree({ maxLeafTris: 10 });
    const dt = typeof performance !== 'undefined' ? performance.now() - t0 : 0;
    metrics.builtCount++;
    metrics.activeCount++;
    metrics.totalBuildMs = +(metrics.totalBuildMs + dt).toFixed(2);
    if (dt > metrics.maxBuildMs) metrics.maxBuildMs = +dt.toFixed(2);
  }
}

export function releaseGeometryBVH(geometry: THREE.BufferGeometry): void {
  const count = bvhRefCounts.get(geometry) ?? 0;
  if (count <= 1) {
    bvhRefCounts.delete(geometry);
    const g = geometry as unknown as {
      boundsTree?: unknown;
      disposeBoundsTree?: () => void;
    };
    if (g.boundsTree && g.disposeBoundsTree) {
      g.disposeBoundsTree();
      metrics.disposedCount++;
      metrics.activeCount = Math.max(0, metrics.activeCount - 1);
    }
  } else {
    bvhRefCounts.set(geometry, count - 1);
  }
}

export { acceleratedRaycast };
