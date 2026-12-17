import type { GuidedLearningTrack } from '../types';

/**
 * Guided skeletal learning pathways built strictly from verified metadata
 * entries and exact GLB node names inside `skeletal.glb`.
 */
export const GUIDED_SKELETAL_TRACKS: readonly GuidedLearningTrack[] = [
  {
    id: 'axial-skeleton-foundations',
    title: { en: 'Axial Skeleton Foundations' },
    description: {
      en: 'Follow the central axis from the cranium through the vertebral column and thoracic cage.',
    },
    region: 'axial',
    steps: [
      {
        glbNodeName: 'frontal-bone',
        focusPrompt: {
          en: 'Inspect the anterior neurocranium and superior orbital margins.',
        },
      },
      {
        glbNodeName: 'occipital-bone',
        focusPrompt: {
          en: 'Orbit posteriorly to locate the occipital bone and base of the skull.',
        },
      },
      {
        glbNodeName: 'mandible',
        focusPrompt: {
          en: 'Examine the only movable bone of the skull and its rami.',
        },
      },
      {
        glbNodeName: 'atlas',
        focusPrompt: {
          en: 'Observe C1 supporting the cranium without a vertebral body.',
        },
      },
      {
        glbNodeName: 'axis',
        focusPrompt: {
          en: 'Inspect C2 directly inferior to the atlas, providing the pivot for rotation.',
        },
      },
      {
        glbNodeName: 'sternum',
        focusPrompt: {
          en: 'Review the manubrium, sternal body, and anterior thoracic midline.',
        },
      },
      {
        glbNodeName: 'thoracic-vertebrae',
        focusPrompt: {
          en: 'Inspect the 12 thoracic vertebrae forming the posterior thoracic wall.',
        },
      },
      {
        glbNodeName: 'sacrum',
        focusPrompt: {
          en: 'Examine how the sacrum transfers axial load into the pelvic girdle.',
        },
      },
    ],
  },
  {
    id: 'upper-limb-osteology',
    title: { en: 'Upper Limb Osteology (Left)' },
    description: {
      en: 'Trace the pectoral girdle and long bones of the left upper extremity.',
    },
    region: 'upper-limb',
    steps: [
      {
        glbNodeName: 'clavicle.l',
        focusPrompt: {
          en: 'Inspect the left clavicle bridging the sternum and acromion.',
        },
      },
      {
        glbNodeName: 'scapula.l',
        focusPrompt: {
          en: 'Orbit posteriorly to view the left scapular spine and glenoid cavity.',
        },
      },
      {
        glbNodeName: 'humerus.l',
        focusPrompt: {
          en: 'Examine the left humerus from shoulder head to elbow epicondyles.',
        },
      },
      {
        glbNodeName: 'radius.l',
        focusPrompt: {
          en: 'Identify the lateral (thumb-side) forearm bone articulating at the wrist.',
        },
      },
      {
        glbNodeName: 'ulna.l',
        focusPrompt: {
          en: 'Identify the medial forearm bone forming the olecranon hinge of the elbow.',
        },
      },
    ],
  },
  {
    id: 'lower-limb-osteology',
    title: { en: 'Lower Limb Osteology (Right)' },
    description: {
      en: 'Follow the weight-bearing chain from the right hip bone down to the heel.',
    },
    region: 'lower-limb',
    steps: [
      {
        glbNodeName: 'hip-bone.r',
        focusPrompt: {
          en: 'Inspect the right os coxae and the acetabular socket.',
        },
      },
      {
        glbNodeName: 'femur.r',
        focusPrompt: {
          en: 'Examine the right femur—the longest weight-bearing bone in the body.',
        },
      },
      {
        glbNodeName: 'patella.r',
        focusPrompt: {
          en: 'Inspect the right patella embedded anteriorly in the extensor mechanism.',
        },
      },
      {
        glbNodeName: 'tibia.r',
        focusPrompt: {
          en: 'Identify the anteromedial weight-bearing shinbone of the right leg.',
        },
      },
      {
        glbNodeName: 'fibula.r',
        focusPrompt: {
          en: 'Inspect the slender lateral fibula stabilizing the ankle mortise.',
        },
      },
      {
        glbNodeName: 'talus.r',
        focusPrompt: {
          en: 'Locate the right talus transmitting load from tibia to hindfoot.',
        },
      },
      {
        glbNodeName: 'calcaneus.r',
        focusPrompt: {
          en: 'Examine the right calcaneus forming the prominence of the heel.',
        },
      },
    ],
  },
] as const;

/**
 * Verified guided skeletal tracks built strictly from exact `VH_F_*` node names
 * in `frontend/public/models/skeletal-female.glb` (NIH HRA v1.5, CC BY 4.0).
 */
export const FEMALE_GUIDED_SKELETAL_TRACKS: readonly GuidedLearningTrack[] = [
  {
    id: 'female-pelvic-girdle-landmarks',
    title: { en: 'Female Pelvic Girdle & Landmarks' },
    description: {
      en: 'Inspect the female sacrum and bilateral iliac, pubic, and ischial components of the bony pelvis (NIH HRA v1.5).',
    },
    region: 'lower-limb',
    steps: [
      {
        glbNodeName: 'VH_F_sacrum',
        focusPrompt: {
          en: 'Examine the relatively wider, shorter female sacrum forming the posterior pelvic wall.',
        },
      },
      {
        glbNodeName: 'VH_F_ilium_compact_bone_L',
        focusPrompt: {
          en: 'Inspect the flared left iliac wing contributing to pelvic breadth.',
        },
      },
      {
        glbNodeName: 'VH_F_ilium_compact_bone_R',
        focusPrompt: {
          en: 'Compare the contralateral right iliac wing and greater sciatic notch.',
        },
      },
      {
        glbNodeName: 'VH_F_pubis_compact_bone_L',
        focusPrompt: {
          en: 'Observe the left pubis and subpubic arch contour anteriorly.',
        },
      },
      {
        glbNodeName: 'VH_F_ischium_compact_bone_L',
        focusPrompt: {
          en: 'Orbit inferiorly to inspect the left ischium and ischial tuberosity.',
        },
      },
    ],
  },
  {
    id: 'female-vertebral-column-c1-l6',
    title: { en: 'Female Vertebral Column (C1–L6)' },
    description: {
      en: 'Trace individual cervical, thoracic, and lumbar vertebrae in the Visible Human Female, including the documented L6 variant.',
    },
    region: 'axial',
    steps: [
      {
        glbNodeName: 'VH_F_cervical_vertebra_1',
        focusPrompt: {
          en: 'Inspect the atlas (C1), supporting the occipital condyles without a vertebral body.',
        },
      },
      {
        glbNodeName: 'VH_F_cervical_vertebra_2',
        focusPrompt: {
          en: 'Inspect the axis (C2) and its odontoid process (dens) for atlantoaxial rotation.',
        },
      },
      {
        glbNodeName: 'VH_F_thoracic_vertebra_6',
        focusPrompt: {
          en: 'Examine a mid-thoracic vertebra (T6) with its downward-sloping spinous process.',
        },
      },
      {
        glbNodeName: 'VH_F_lumbar_vertebra_5',
        focusPrompt: {
          en: 'Inspect the robust load-bearing lumbar vertebra L5.',
        },
      },
      {
        glbNodeName: 'VH_F_lumbar_vertebra_6',
        focusPrompt: {
          en: 'Examine L6—a documented normal individual lumbosacral transitional variant in the Visible Human Female donor.',
        },
      },
    ],
  },
] as const;
