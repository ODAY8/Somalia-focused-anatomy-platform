import type { PlatformModuleDescriptor } from '@/types';

/**
 * Architectural registry of the 10 planned application modules.
 * Defines clear module boundaries, routes, and feature directory ownership.
 */
export const PLATFORM_MODULES: readonly PlatformModuleDescriptor[] = [
  {
    id: 'dashboard',
    title: { en: 'Dashboard' },
    category: 'core',
    route: '/dashboard',
    featureDirectory: 'src/features/dashboard',
    description: {
      en: 'Central orientation workspace for medical students and lecturers, linking active modules and study pathways.',
    },
    status: 'foundation-ready',
    plannedCapabilities: [
      'Cohort and course navigation',
      'Recently inspected anatomical systems',
      'Curriculum roadmap integration',
    ],
  },
  {
    id: 'anatomy-explorer',
    title: { en: '3D Human Anatomy Explorer' },
    category: 'core',
    route: '/explorer',
    featureDirectory: 'src/features/anatomy/explorer',
    description: {
      en: 'Interactive 3D anatomical viewport with camera presets, layer visibility management, and mesh inspection hooks.',
    },
    status: 'foundation-ready',
    plannedCapabilities: [
      'Licensed GLB/glTF human anatomy rendering',
      'Interactive structure selection and isolation',
      'Anatomical plane slicing and opacity control',
    ],
  },
  {
    id: 'skeletal-system',
    title: { en: 'Skeletal System' },
    category: 'body-system',
    route: '/systems/skeletal',
    featureDirectory: 'src/features/anatomy/systems/skeletal',
    description: {
      en: 'Focused osteology module covering axial and appendicular bones, joints, and anatomical landmarks.',
    },
    status: 'foundation-ready',
    plannedCapabilities: [
      'Axial and appendicular layer presets',
      'Bony landmark indexing with TA2 codes',
      'Articulation relationship mapping',
    ],
  },
  {
    id: 'muscular-system',
    title: { en: 'Muscular System' },
    category: 'body-system',
    route: '/systems/muscular',
    featureDirectory: 'src/features/anatomy/systems/muscular',
    description: {
      en: 'Superficial and deep myology workspace structured for attachments, innervation, and functional movement.',
    },
    status: 'foundation-ready',
    plannedCapabilities: [
      'Layer-by-layer muscle dissection presets',
      'Origin, insertion, and innervation tables',
      'Agonist and antagonist grouping',
    ],
  },
  {
    id: 'cardiovascular-system',
    title: { en: 'Cardiovascular System' },
    category: 'body-system',
    route: '/systems/cardiovascular',
    featureDirectory: 'src/features/anatomy/systems/cardiovascular',
    description: {
      en: 'Cardiopulmonary and systemic vascular module structured for cardiac chambers, valves, and vessel pathways.',
    },
    status: 'foundation-ready',
    plannedCapabilities: [
      'Heart and vascular tree layer controls',
      'Arterial and venous supply cross-references',
      'Hemodynamic physiology links',
    ],
  },
  {
    id: 'respiratory-system',
    title: { en: 'Respiratory System' },
    category: 'body-system',
    route: '/systems/respiratory',
    featureDirectory: 'src/features/anatomy/systems/respiratory',
    description: {
      en: 'Airway and pulmonary anatomy workspace covering upper tract, tracheobronchial tree, and pleural relations.',
    },
    status: 'foundation-ready',
    plannedCapabilities: [
      'Conducting airway and lung lobe filtering',
      'Bronchopulmonary segment metadata',
      'Ventilation mechanics linkage',
    ],
  },
  {
    id: 'structure-details',
    title: { en: 'Anatomy Structure Details' },
    category: 'core',
    route: '/explorer/structures/:structureId',
    featureDirectory: 'src/features/anatomy/structure-details',
    description: {
      en: 'Structured clinical reference inspector for terminology, location, functions, relationships, and citations.',
    },
    status: 'foundation-ready',
    plannedCapabilities: [
      'Bilingual English and Somali explanations',
      'Terminologia Anatomica (TA2) indexing',
      'Academic textbook references and peer-review status',
    ],
  },
  {
    id: 'physiology-learning',
    title: { en: 'Physiology Learning' },
    category: 'learning',
    route: '/learning',
    featureDirectory: 'src/features/learning/physiology',
    description: {
      en: 'System-linked physiological mechanism guides pairing functional concepts with 3D anatomical structures.',
    },
    status: 'foundation-ready',
    plannedCapabilities: [
      'Bilingual structured topic outlines',
      'Direct deep links to 3D anatomical views',
      'Faculty-curated clinical correlation notes',
    ],
  },
  {
    id: 'student-assessments',
    title: { en: 'Student Assessments' },
    category: 'assessment',
    route: '/assessments',
    featureDirectory: 'src/features/assessments',
    description: {
      en: 'Formative and practical identification exam module prepared for pin-test and clinical question workflows.',
    },
    status: 'foundation-ready',
    plannedCapabilities: [
      '3D structure identification spotter exams',
      'System-specific question banks',
      'Faculty scoring rubrics via FastAPI',
    ],
  },
  {
    id: 'learning-progress',
    title: { en: 'Learning Progress' },
    category: 'learning',
    route: '/learning/progress',
    featureDirectory: 'src/features/progress',
    description: {
      en: 'Curriculum completion and competency tracking boundary prepared for backend student analytics.',
    },
    status: 'foundation-ready',
    plannedCapabilities: [
      'System mastery tracking per semester',
      'Assessment review history',
      'PostgreSQL-backed student profiles',
    ],
  },
] as const;
