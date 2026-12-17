import type {
  AnatomicalSexScope,
  AnatomicalSystemId,
  ComparativeAnatomyNote,
} from '../types';

const COMPARATIVE_REFS = [
  'openstax-ap-2e',
  'grays-students-5e',
  'ta2-fipat',
] as const;

export const SEX_SCOPE_LABELS: Readonly<Record<AnatomicalSexScope, string>> = {
  shared: 'Shared Human Structure',
  'sex-variable': 'Shared Structure · Documented Average Variation',
  'male-specific': 'Male-Specific Structure',
  'female-specific': 'Female-Specific Structure',
};

/**
 * Verified comparative anatomical education notes supported by OpenStax Anatomy
 * and Physiology 2e and Gray's Anatomy for Students.
 *
 * Scientific principle: Most skeletal and muscular structures are shared across
 * human anatomy. Where population-level average differences are documented
 * (most notably in the bony pelvis), notes explicitly distinguish average patterns
 * from individual human variation.
 */
export const COMPARATIVE_ANATOMY_NOTES: readonly ComparativeAnatomyNote[] = [
  {
    id: 'pelvic-girdle-comparison',
    systemId: 'skeletal',
    structureIds: ['hip-bone', 'sacrum', 'coccyx'],
    title: { en: 'Pelvic Girdle Comparative Osteology' },
    sexScope: 'sex-variable',
    summary: {
      en: 'The bony pelvis exhibits the most consistent population-level skeletal adaptations in human anatomy, primarily associated with obstetric function in female anatomy.',
    },
    documentedDifferences: {
      en: [
        'Subpubic angle: typically wider (> 80°–90°) in average female pelves compared with narrower (< 70°) in average male pelves.',
        'Pelvic inlet (brim): generally broader and more oval/transverse in female pelves versus narrower and more heart-shaped in male pelves.',
        'Sacrum: typically shorter, wider, and less curved anteriorly in female pelves, enlarging the pelvic outlet.',
        'Pelvic cavity & ischial spines: generally shallower and wider with more everted ischial tuberosities in female pelves.',
      ],
    },
    individualVariationNote: {
      en: 'Population averages show substantial overlap. Clinical pelvimetry recognizes four classical pelvic shapes (gynecoid, android, anthropoid, platypelloid) occurring across individuals regardless of sex.',
    },
    referenceIds: COMPARATIVE_REFS,
    verificationStatus: 'verified-reference',
  },
  {
    id: 'femur-q-angle-comparison',
    systemId: 'skeletal',
    structureIds: ['femur', 'patella'],
    title: { en: 'Femoral Inclination & Bicondylar Angle' },
    sexScope: 'sex-variable',
    summary: {
      en: 'Both male and female femora share identical anatomical landmarks, articulations, and weight-bearing biomechanics, with modest average differences in femoral shaft obliquity.',
    },
    documentedDifferences: {
      en: [
        'Because average female pelvic breadth relative to stature is slightly greater, the femur often descends with a slightly greater medial obliquity (quadriceps / Q-angle) toward the knee.',
        'Average femoral head diameter and overall bone length tend to be larger in male cohorts, correlating closely with body stature and mass.',
      ],
    },
    individualVariationNote: {
      en: 'Femoral length, cortical thickness, and Q-angle vary widely by stature, physical loading, genetics, and individual pelvic geometry rather than sex alone.',
    },
    referenceIds: COMPARATIVE_REFS,
    verificationStatus: 'verified-reference',
  },
  {
    id: 'thoracic-and-shoulder-skeletal-comparison',
    systemId: 'skeletal',
    structureIds: ['clavicle', 'sternum', 'ribs'],
    title: { en: 'Thoracic Cage & Clavicular Proportions' },
    sexScope: 'sex-variable',
    summary: {
      en: 'The sternum, ribs, and clavicles have identical structure and functional mechanics across sexes, with average proportional differences tied to stature and thoracic volume.',
    },
    documentedDifferences: {
      en: [
        'On average, male clavicles tend to be longer and thicker with more pronounced muscular attachment markings.',
        'Average rib cage volume and sternal body length relative to manubrium length are often slightly greater in male cohorts.',
      ],
    },
    individualVariationNote: {
      en: 'Substantial overlap exists between individuals; body size, athletic conditioning, and age-related changes often exceed sex-associated averages.',
    },
    referenceIds: COMPARATIVE_REFS,
    verificationStatus: 'verified-reference',
  },
  {
    id: 'muscular-shared-architecture-comparison',
    systemId: 'muscular',
    structureIds: [
      'clavicular-head-of-pectoralis-major-muscle',
      'sternocostal-head-of-pectoralis-major-muscle',
      'lateral-deltoid',
      'long-head-of-biceps-brachii',
      'gluteus-maximus-muscle',
      'gluteus-medius-muscle',
      'rectus-femoris-muscle',
    ],
    title: { en: 'Skeletal Muscle Architecture Across Sexes' },
    sexScope: 'shared',
    summary: {
      en: 'Human skeletal muscles share the same anatomical origins, insertions, innervations, and joint actions in both male and female anatomy.',
    },
    documentedDifferences: {
      en: [
        'Cross-sectional muscle mass and upper-to-lower body muscle distribution show population-level average differences influenced by endocrine and stature factors, while muscle attachments and nerve supply remain identical.',
        'Surface contour over the anterior chest differs due to overlying mammary gland tissue (integumentary/glandular structure, not a difference in pectoralis major attachments).',
      ],
    },
    individualVariationNote: {
      en: 'Muscle hypertrophy, fiber-type recruitment, and strength vary far more across individual training status, nutrition, age, and genetics than by anatomical sex alone.',
    },
    referenceIds: COMPARATIVE_REFS,
    verificationStatus: 'verified-reference',
  },
] as const;

export function findComparativeNoteForStructure(
  systemId: AnatomicalSystemId,
  canonicalStructureId: string,
): ComparativeAnatomyNote | null {
  return (
    COMPARATIVE_ANATOMY_NOTES.find(
      (note) =>
        note.systemId === systemId &&
        note.structureIds.includes(canonicalStructureId),
    ) ?? null
  );
}

export function getComparativeNotesForSystem(
  systemId: AnatomicalSystemId,
): readonly ComparativeAnatomyNote[] {
  return COMPARATIVE_ANATOMY_NOTES.filter((note) => note.systemId === systemId);
}
