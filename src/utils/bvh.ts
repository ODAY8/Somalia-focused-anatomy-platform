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
    g.computeBoundsTree({ maxLeafTris: 10 });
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
    }
  } else {
    bvhRefCounts.set(geometry, count - 1);
  }
}

export { acceleratedRaycast };
