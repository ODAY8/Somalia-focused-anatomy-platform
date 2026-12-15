import { useEffect, useMemo } from 'react';
import { useGLTF } from '@react-three/drei';
import type { ThreeEvent } from '@react-three/fiber';
import * as THREE from 'three';
import type { AnatomicalLayer } from '@/types';

export interface AnatomyModelLoaderProps {
  readonly sourceUrl: string;
  readonly layers: readonly AnatomicalLayer[];
  readonly wireframeMode: boolean;
  readonly onSelectMesh?: (meshNodeName: string) => void;
  readonly onHoverMesh?: (meshNodeName: string | null) => void;
}

/**
 * Production GLB/glTF loader prepared for future licensed, scientifically verified
 * human anatomy assets. Mounted strictly when `AnatomyModel.sourceUrl` is non-null.
 *
 * Maps `AnatomicalLayer.meshGroupKey` to scene graph node names for visibility,
 * opacity, and inspection interactions.
 */
export function AnatomyModelLoader({
  sourceUrl,
  layers,
  wireframeMode,
  onSelectMesh,
  onHoverMesh,
}: AnatomyModelLoaderProps) {
  const gltf = useGLTF(sourceUrl);

  const clonedScene = useMemo(() => gltf.scene.clone(true), [gltf.scene]);

  useEffect(() => {
    clonedScene.traverse((object) => {
      if (!(object instanceof THREE.Mesh)) {
        return;
      }

      const matchedLayer = layers.find(
        (layer) =>
          object.name.startsWith(layer.meshGroupKey) ||
          object.parent?.name.startsWith(layer.meshGroupKey),
      );

      if (matchedLayer) {
        object.visible = matchedLayer.visible;
      }

      const materials = Array.isArray(object.material)
        ? object.material
        : [object.material];

      materials.forEach((material) => {
        if ('wireframe' in material) {
          (material as THREE.MeshStandardMaterial).wireframe = wireframeMode;
        }
        if (matchedLayer && 'opacity' in material) {
          const mat = material as THREE.MeshStandardMaterial;
          mat.transparent = matchedLayer.opacity < 1;
          mat.opacity = matchedLayer.opacity;
          mat.needsUpdate = true;
        }
      });
    });
  }, [clonedScene, layers, wireframeMode]);

  const handleClick = (event: ThreeEvent<MouseEvent>) => {
    event.stopPropagation();
    if (event.object.name && onSelectMesh) {
      onSelectMesh(event.object.name);
    }
  };

  const handlePointerOver = (event: ThreeEvent<PointerEvent>) => {
    event.stopPropagation();
    if (event.object.name && onHoverMesh) {
      onHoverMesh(event.object.name);
    }
  };

  const handlePointerOut = (event: ThreeEvent<PointerEvent>) => {
    event.stopPropagation();
    onHoverMesh?.(null);
  };

  return (
    <primitive
      object={clonedScene}
      onClick={handleClick}
      onPointerOver={handlePointerOver}
      onPointerOut={handlePointerOut}
    />
  );
}
