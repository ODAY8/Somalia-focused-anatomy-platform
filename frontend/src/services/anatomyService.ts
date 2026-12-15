import {
  ANATOMICAL_SYSTEMS,
  ANATOMICAL_SYSTEM_MAP,
  DEFAULT_ANATOMICAL_LAYERS,
  PRIMARY_ANATOMY_MODEL_MANIFEST,
} from '@/data';
import type {
  AnatomicalLayer,
  AnatomicalStructure,
  AnatomicalSystem,
  AnatomicalSystemId,
  AnatomyModel,
} from '@/types';

/**
 * Frontend boundary for anatomy metadata and 3D model manifest retrieval.
 *
 * In the foundation milestone, this service reads only verified architectural
 * descriptors and returns empty/null placeholders where licensed 3D assets or
 * faculty-reviewed anatomical records will be supplied by the FastAPI backend.
 */
export interface AnatomyDataService {
  getPrimaryModelManifest(): AnatomyModel;
  getBodySystems(): readonly AnatomicalSystem[];
  getBodySystemById(systemId: AnatomicalSystemId): AnatomicalSystem | null;
  getDefaultLayers(systemId?: AnatomicalSystemId | 'all'): readonly AnatomicalLayer[];
  getStructureById(structureId: string): AnatomicalStructure | null;
  getStructuresBySystem(systemId: AnatomicalSystemId): readonly AnatomicalStructure[];
}

export const anatomyService: AnatomyDataService = {
  getPrimaryModelManifest(): AnatomyModel {
    return PRIMARY_ANATOMY_MODEL_MANIFEST;
  },

  getBodySystems(): readonly AnatomicalSystem[] {
    return ANATOMICAL_SYSTEMS;
  },

  getBodySystemById(systemId: AnatomicalSystemId): AnatomicalSystem | null {
    return ANATOMICAL_SYSTEM_MAP[systemId] ?? null;
  },

  getDefaultLayers(
    systemId: AnatomicalSystemId | 'all' = 'all',
  ): readonly AnatomicalLayer[] {
    if (systemId === 'all') {
      return DEFAULT_ANATOMICAL_LAYERS;
    }
    return DEFAULT_ANATOMICAL_LAYERS.filter(
      (layer) => layer.systemId === systemId,
    );
  },

  getStructureById(_structureId: string): AnatomicalStructure | null {
    // Intentionally empty until scientifically reviewed anatomical datasets are integrated.
    return null;
  },

  getStructuresBySystem(
    _systemId: AnatomicalSystemId,
  ): readonly AnatomicalStructure[] {
    // Intentionally empty until scientifically reviewed anatomical datasets are integrated.
    return [];
  },
};
