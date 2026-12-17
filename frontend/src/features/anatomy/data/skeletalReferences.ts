import type {
  AnatomicalReferenceSource,
  BoneClassification,
  SkeletalLaterality,
  SkeletalRegion,
} from '../types';

/**
 * Authoritative anatomical references supporting verified skeletal metadata records.
 */
export const ANATOMICAL_REFERENCE_SOURCES: Readonly<
  Record<string, AnatomicalReferenceSource>
> = {
  'openstax-ap-2e': {
    id: 'openstax-ap-2e',
    title: 'Anatomy and Physiology 2e',
    authors: [
      'J. Gordon Betts',
      'Kelly A. Young',
      'James A. Wise',
      'Eddie Johnson',
      'Brandon Poe',
      'Dean H. Kruse',
      'Oksana Korol',
      'Jody E. Johnson',
      'Mark Womble',
      'Peter DeSaix',
    ],
    publisher: 'OpenStax, Rice University',
    edition: '2nd Edition',
    year: 2022,
    url: 'https://openstax.org/details/books/anatomy-and-physiology-2e',
    license: 'CC BY 4.0',
  },
  'ta2-fipat': {
    id: 'ta2-fipat',
    title: 'Terminologia Anatomica (TA2)',
    authors: [
      'Federative International Programme for Anatomical Terminology (FIPAT)',
    ],
    publisher: 'International Federation of Associations of Anatomists (IFAA)',
    edition: '2nd Edition',
    year: 2019,
    url: 'https://ta2viewer.openanatomy.org/',
  },
  'grays-students-5e': {
    id: 'grays-students-5e',
    title: "Gray's Anatomy for Students",
    authors: ['Richard L. Drake', 'A. Wayne Vogl', 'Adam W. M. Mitchell'],
    publisher: 'Elsevier',
    edition: '5th Edition',
    year: 2023,
  },
  'z-anatomy-bp3d': {
    id: 'z-anatomy-bp3d',
    title: 'Z-Anatomy & BodyParts3D 3D Anatomical Dataset',
    authors: [
      'Z-Anatomy Contributors',
      'The Database Center for Life Science (DBCLS)',
    ],
    publisher: 'Z-Anatomy / DBCLS',
    year: 2024,
    url: 'https://www.z-anatomy.com',
    license: 'CC BY-SA 4.0 / CC BY-SA 2.1 Japan',
  },
  'nih-hra-v15': {
    id: 'nih-hra-v15',
    title: 'Human Reference Atlas (HRA) 3D Reference Organ Library — Visible Human Female v1.5',
    authors: [
      'Katy Börner',
      'HuBMAP Consortium',
      'U.S. National Library of Medicine (Visible Human Project)',
    ],
    publisher: 'NIH / HuBMAP Consortium',
    edition: 'v1.5',
    year: 2024,
    url: 'https://cdn.humanatlas.io/digital-objects/ref-organ/united-female/v1.5/',
    license: 'CC BY 4.0',
  },
} as const;

export const SKELETAL_REGION_LABELS: Readonly<Record<SkeletalRegion, string>> =
  {
    cranium: 'Cranium (Neurocranium)',
    'facial-skeleton': 'Facial Skeleton (Viscerocranium)',
    'vertebral-column': 'Vertebral Column',
    'thoracic-cage': 'Thoracic Cage',
    'pectoral-girdle': 'Pectoral Girdle',
    'upper-limb': 'Upper Limb',
    'pelvic-girdle': 'Pelvic Girdle',
    'lower-limb': 'Lower Limb',
    'laryngeal-and-hyoid': 'Hyoid & Laryngeal Framework',
    'auditory-ossicles': 'Auditory Ossicles',
  };

export const BONE_CLASSIFICATION_LABELS: Readonly<
  Record<BoneClassification, string>
> = {
  'long-bone': 'Long Bone',
  'short-bone': 'Short Bone',
  'flat-bone': 'Flat Bone',
  'irregular-bone': 'Irregular Bone',
  'sesamoid-bone': 'Sesamoid Bone',
  'bone-group': 'Composite Bone Group (Grouped Mesh)',
  cartilage: 'Cartilage (Non-Osseous)',
  dentition: 'Dentition (Non-Osseous)',
  unclassified: 'Pending Classification',
};

export const LATERALITY_LABELS: Readonly<Record<SkeletalLaterality, string>> = {
  left: 'Left',
  right: 'Right',
  midline: 'Midline (Unpaired)',
};
