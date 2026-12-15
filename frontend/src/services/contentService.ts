import { PLATFORM_MODULES } from '@/data';
import type {
  AssessmentBlueprint,
  LearningProgressRecord,
  PhysiologyTopic,
  PlatformModuleDescriptor,
} from '@/types';

/**
 * Educational content service contract prepared for future FastAPI + PostgreSQL integration.
 * Returns empty collections for curriculum records rather than inventing mock medical content.
 */
export interface EducationalContentService {
  getPlatformModules(): readonly PlatformModuleDescriptor[];
  getPhysiologyTopics(): readonly PhysiologyTopic[];
  getAssessmentBlueprints(): readonly AssessmentBlueprint[];
  getStudentProgress(): readonly LearningProgressRecord[];
}

export const contentService: EducationalContentService = {
  getPlatformModules(): readonly PlatformModuleDescriptor[] {
    return PLATFORM_MODULES;
  },

  getPhysiologyTopics(): readonly PhysiologyTopic[] {
    return [];
  },

  getAssessmentBlueprints(): readonly AssessmentBlueprint[] {
    return [];
  },

  getStudentProgress(): readonly LearningProgressRecord[] {
    return [];
  },
};
