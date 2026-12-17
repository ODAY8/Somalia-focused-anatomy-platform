import type { MuscleLaterality, MuscularGuidedTrack } from '../types';
import { MUSCULAR_MESH_REGISTRY } from './muscularMeshMap';

function meshFor(regionKey: string, laterality: MuscleLaterality): string {
  const entry = MUSCULAR_MESH_REGISTRY.find(
    (item) => item.regionKey === regionKey && item.laterality === laterality,
  );
  if (!entry) {
    throw new Error(
      `[VirtualAnatomyLab] Missing muscular mesh for ${regionKey} (${laterality})`,
    );
  }
  return entry.glbMeshName;
}

/**
 * Eight verified guided muscular learning pathways built strictly from
 * `verified-reference` structures in `MUSCULAR_METADATA_RECORDS`.
 *
 * Note: Head & neck facial expression muscles are intentionally omitted until
 * separated head/neck muscle meshes are integrated (currently fused into context surface).
 */
export const MUSCULAR_GUIDED_TRACKS: readonly MuscularGuidedTrack[] = [
  {
    id: 'intro-human-muscles',
    title: { en: 'Introduction to Human Muscles' },
    description: {
      en: 'Survey the major superficial muscle groups across the anterior and posterior human body.',
    },
    category: 'Foundation',
    learningObjectives: {
      en: [
        'Identify landmark superficial muscles of the trunk, upper limb, and lower limb.',
        'Distinguish anterior flexors/adductors from posterior extensors.',
        'Recognize how muscle fibers converge toward bony attachments.',
      ],
    },
    steps: [
      {
        glbMeshName: meshFor('sternocostal-head-of-pectoralis-major-muscle', 'left'),
        focusPrompt: { en: 'Locate the left sternocostal head of pectoralis major across the anterior chest.' },
        explanation: { en: 'Pectoralis major forms the anterior axillary fold and powerfully adducts and medially rotates the humerus.' },
      },
      {
        glbMeshName: meshFor('lateral-deltoid', 'left'),
        focusPrompt: { en: 'Examine the left lateral deltoid capping the shoulder joint.' },
        explanation: { en: 'The multipennate acromial deltoid is the prime abductor of the arm beyond 15°.' },
      },
      {
        glbMeshName: meshFor('long-head-of-biceps-brachii', 'left'),
        focusPrompt: { en: 'Inspect the left long head of biceps brachii on the anterior upper arm.' },
        explanation: { en: 'Biceps brachii crosses both shoulder and elbow joints to supinate and flex the forearm.' },
      },
      {
        glbMeshName: meshFor('rectus-abdominis-muscle', 'left'),
        focusPrompt: { en: 'Observe the vertical left rectus abdominis along the anterior abdominal wall.' },
        explanation: { en: 'Rectus abdominis flexes the lumbar spine and compresses abdominal viscera.' },
      },
      {
        glbMeshName: meshFor('latissimus-dorsi-muscle', 'right'),
        focusPrompt: { en: 'Orbit posteriorly to inspect the broad right latissimus dorsi.' },
        explanation: { en: 'Latissimus dorsi spans the lower back to the humerus to extend, adduct, and medially rotate the arm.' },
      },
      {
        glbMeshName: meshFor('gluteus-maximus-muscle', 'right'),
        focusPrompt: { en: 'Examine the right gluteus maximus forming the posterior gluteal contour.' },
        explanation: { en: 'Gluteus maximus is the chief extensor of the flexed thigh during stair climbing and rising.' },
      },
      {
        glbMeshName: meshFor('rectus-femoris-muscle', 'right'),
        focusPrompt: { en: 'Return anteriorly to locate the right rectus femoris in the central thigh.' },
        explanation: { en: 'Rectus femoris is the biarticular quadriceps head extending the knee and flexing the hip.' },
      },
      {
        glbMeshName: meshFor('medial-head-of-gastrocnemius', 'right'),
        focusPrompt: { en: 'Inspect the posterior right medial head of gastrocnemius in the calf.' },
        explanation: { en: 'Gastrocnemius plantarflexes the ankle through the calcaneal (Achilles) tendon.' },
      },
    ],
  },
  {
    id: 'muscles-of-the-thorax',
    title: { en: 'Muscles of the Thorax' },
    description: {
      en: 'Study the three functional subdivisions of pectoralis major on the anterior thoracic wall.',
    },
    category: 'Regional',
    learningObjectives: {
      en: [
        'Differentiate the clavicular, sternocostal, and abdominal parts of pectoralis major.',
        'Correlate fiber direction with shoulder flexion, adduction, and depression.',
      ],
    },
    steps: [
      {
        glbMeshName: meshFor('clavicular-head-of-pectoralis-major-muscle', 'left'),
        focusPrompt: { en: 'Inspect the superior clavicular fibers arising from the medial clavicle.' },
        explanation: { en: 'Innervated by the lateral pectoral nerve (C5–C7), these fibers flex and adduct the shoulder.' },
      },
      {
        glbMeshName: meshFor('sternocostal-head-of-pectoralis-major-muscle', 'left'),
        focusPrompt: { en: 'Examine the broad sternocostal head spanning the sternum and costal cartilages.' },
        explanation: { en: 'The largest pectoral subdivision, adducting and medially rotating the humerus.' },
      },
      {
        glbMeshName: meshFor('abdominal-part-of-pectoralis-major-muscle', 'left'),
        focusPrompt: { en: 'Locate the inferior abdominal slip arising from the anterior rectus sheath.' },
        explanation: { en: 'Its fibers twist behind the sternocostal tendon to assist shoulder adduction and depression.' },
      },
    ],
  },
  {
    id: 'muscles-of-the-back',
    title: { en: 'Muscles of the Back' },
    description: {
      en: 'Explore extrinsic superficial back muscles and deep intrinsic erector spinae columns.',
    },
    category: 'Regional',
    learningObjectives: {
      en: [
        'Distinguish upper, middle, and lower trapezius fiber actions on the scapula.',
        'Trace latissimus dorsi from thoracolumbar fascia to the humerus.',
        'Locate the deep intrinsic longissimus thoracis alongside the vertebral column.',
      ],
    },
    steps: [
      {
        glbMeshName: meshFor('upper-trapezius-descending-fibres', 'left'),
        focusPrompt: { en: 'Inspect the descending upper trapezius fibers from occiput to clavicle.' },
        explanation: { en: 'Innervated by CN XI, upper trapezius elevates the scapula during shrugging.' },
      },
      {
        glbMeshName: meshFor('middle-trapezius-transverse-fibres', 'left'),
        focusPrompt: { en: 'Locate the horizontal middle trapezius fibers bridging C7–T3 to the scapular spine.' },
        explanation: { en: 'Middle trapezius retracts (adducts) the scapula medially.' },
      },
      {
        glbMeshName: meshFor('lower-trapezius-ascending-fibres', 'left'),
        focusPrompt: { en: 'Follow the ascending lower trapezius fibers from T4–T12 to the scapular spine.' },
        explanation: { en: 'Lower trapezius depresses the scapula and assists upward rotation.' },
      },
      {
        glbMeshName: meshFor('latissimus-dorsi-muscle', 'left'),
        focusPrompt: { en: 'Inspect the wide left latissimus dorsi covering the lower back.' },
        explanation: { en: 'Supplied by the thoracodorsal nerve (C6–C8), it extends and adducts the shoulder.' },
      },
      {
        glbMeshName: meshFor('longissimus-thoracis-muscle', 'left'),
        focusPrompt: { en: 'Observe the deep paraspinal longissimus thoracis column.' },
        explanation: { en: 'Part of the intrinsic erector spinae, extending and stabilizing the vertebral column.' },
      },
    ],
  },
  {
    id: 'muscles-of-the-abdomen',
    title: { en: 'Muscles of the Abdomen' },
    description: {
      en: 'Examine the anterior and anterolateral abdominal wall musculature.',
    },
    category: 'Regional',
    learningObjectives: {
      en: [
        'Trace the vertical path of rectus abdominis from pubis to sternum and costal cartilages.',
        'Contrast vertical trunk flexion with oblique trunk rotation.',
      ],
    },
    steps: [
      {
        glbMeshName: meshFor('rectus-abdominis-muscle', 'left'),
        focusPrompt: { en: 'Inspect the left rectus abdominis medial to the linea semilunaris.' },
        explanation: { en: 'Flexes the lumbar spine and compresses abdominal contents via T7–T12 innervation.' },
      },
      {
        glbMeshName: meshFor('rectus-abdominis-muscle', 'right'),
        focusPrompt: { en: 'Compare the contralateral right rectus abdominis across the linea alba.' },
        explanation: { en: 'Paired bellies stabilize the pelvis symmetrically during upright posture.' },
      },
      {
        glbMeshName: meshFor('external-abdominal-oblique-muscle', 'left'),
        focusPrompt: { en: 'Examine the inferomedial fibers of the left external abdominal oblique.' },
        explanation: { en: 'Unilateral contraction rotates the trunk to the opposite (right) side.' },
      },
      {
        glbMeshName: meshFor('external-abdominal-oblique-muscle', 'right'),
        focusPrompt: { en: 'Inspect the right external abdominal oblique descending toward the iliac crest.' },
        explanation: { en: 'Its inferior aponeurotic border folds to form the inguinal ligament.' },
      },
    ],
  },
  {
    id: 'muscles-of-the-upper-limb',
    title: { en: 'Muscles of the Upper Limb' },
    description: {
      en: 'Follow the deltoid, rotator cuff, arm flexors/extensors, and key forearm movers on the left limb.',
    },
    category: 'Regional',
    learningObjectives: {
      en: [
        'Locate the rotator cuff muscles (supraspinatus, infraspinatus, teres minor) on the scapula.',
        'Compare anterior arm flexors (biceps brachii, brachialis) with posterior triceps extensors.',
        'Identify key forearm pronator, flexor, and finger extensor landmarks.',
      ],
    },
    steps: [
      {
        glbMeshName: meshFor('anterior-deltoid', 'left'),
        focusPrompt: { en: 'Start at the left anterior deltoid over the anterior shoulder.' },
        explanation: { en: 'Flexes and medially rotates the humerus via the axillary nerve.' },
      },
      {
        glbMeshName: meshFor('supraspinatus-muscle', 'left'),
        focusPrompt: { en: 'Inspect the deep supraspinatus nestled above the scapular spine.' },
        explanation: { en: 'Initiates the first 15° of arm abduction and stabilizes the humeral head.' },
      },
      {
        glbMeshName: meshFor('infraspinatus-muscle', 'left'),
        focusPrompt: { en: 'Locate the infraspinatus filling the posterior infraspinous fossa.' },
        explanation: { en: 'Primary external (lateral) rotator of the shoulder joint.' },
      },
      {
        glbMeshName: meshFor('long-head-of-biceps-brachii', 'left'),
        focusPrompt: { en: 'Examine the superficial left biceps brachii long head.' },
        explanation: { en: 'Supinates the flexed forearm and assists elbow and shoulder flexion.' },
      },
      {
        glbMeshName: meshFor('brachialis-muscle', 'left'),
        focusPrompt: { en: 'Inspect the deep brachialis lying beneath biceps brachii.' },
        explanation: { en: 'Pure elbow flexor inserting onto the ulna.' },
      },
      {
        glbMeshName: meshFor('long-head-of-triceps-brachii', 'left'),
        focusPrompt: { en: 'Orbit posteriorly to view the long head of triceps brachii.' },
        explanation: { en: 'Extends the elbow and assists shoulder extension via the radial nerve.' },
      },
      {
        glbMeshName: meshFor('brachioradialis-muscle', 'left'),
        focusPrompt: { en: 'Inspect brachioradialis along the lateral proximal forearm.' },
        explanation: { en: 'Flexes the forearm in the neutral mid-pronated position.' },
      },
      {
        glbMeshName: meshFor('extensor-digitorum', 'left'),
        focusPrompt: { en: 'Examine extensor digitorum on the posterior forearm.' },
        explanation: { en: 'Extends digits 2–5 and assists wrist extension via the posterior interosseous nerve.' },
      },
    ],
  },
  {
    id: 'muscles-of-the-lower-limb',
    title: { en: 'Muscles of the Lower Limb' },
    description: {
      en: 'Trace the gluteal, quadriceps, medial adductor, hamstring, and leg compartments on the right limb.',
    },
    category: 'Regional',
    learningObjectives: {
      en: [
        'Differentiate gluteus maximus (hip extension) from gluteus medius (hip abduction).',
        'Identify the four quadriceps heads, medial adductors, and posterior hamstrings.',
        'Contrast anterior dorsiflexion (tibialis anterior) with posterior plantarflexion (triceps surae).',
      ],
    },
    steps: [
      {
        glbMeshName: meshFor('gluteus-maximus-muscle', 'right'),
        focusPrompt: { en: 'Inspect the right gluteus maximus posteriorly.' },
        explanation: { en: 'Extends the flexed thigh and laterally rotates the hip.' },
      },
      {
        glbMeshName: meshFor('gluteus-medius-muscle', 'right'),
        focusPrompt: { en: 'Locate the right gluteus medius laterally above the greater trochanter.' },
        explanation: { en: 'Abducts the thigh and keeps the pelvis level during single-leg stance.' },
      },
      {
        glbMeshName: meshFor('rectus-femoris-muscle', 'right'),
        focusPrompt: { en: 'Move anteriorly to examine the right rectus femoris.' },
        explanation: { en: 'Biarticular quadriceps muscle flexing the hip and extending the knee.' },
      },
      {
        glbMeshName: meshFor('vastus-lateralis-muscle', 'right'),
        focusPrompt: { en: 'Inspect the large lateral vastus lateralis.' },
        explanation: { en: 'Primary knee extensor and standard pediatric IM injection site.' },
      },
      {
        glbMeshName: meshFor('adductor-longus', 'right'),
        focusPrompt: { en: 'Examine the medial thigh adductor longus.' },
        explanation: { en: 'Adducts the thigh via the obturator nerve and borders the femoral triangle.' },
      },
      {
        glbMeshName: meshFor('long-head-of-biceps-femoris', 'right'),
        focusPrompt: { en: 'Orbit posteriorly to locate the lateral hamstring (biceps femoris long head).' },
        explanation: { en: 'Extends the hip and flexes/laterally rotates the knee.' },
      },
      {
        glbMeshName: meshFor('tibialis-anterior-muscle', 'right'),
        focusPrompt: { en: 'Inspect tibialis anterior along the anterior lateral tibia.' },
        explanation: { en: 'Dorsiflexes and inverts the foot via the deep fibular nerve.' },
      },
      {
        glbMeshName: meshFor('soleus-muscle', 'right'),
        focusPrompt: { en: 'Locate the deep right soleus beneath gastrocnemius.' },
        explanation: { en: 'Plantarflexes the ankle independent of knee angle and aids venous return.' },
      },
      {
        glbMeshName: meshFor('achilles-tendon', 'right'),
        focusPrompt: { en: 'Examine the right calcaneal (Achilles) tendon inserting onto the heel.' },
        explanation: { en: 'Strongest tendon in the body, transmitting triceps surae plantarflexion force.' },
      },
    ],
  },
  {
    id: 'superficial-and-deep-muscles',
    title: { en: 'Superficial and Deep Muscles' },
    description: {
      en: 'Compare superficial prime movers with the deeper stabilizers and synergists lying directly beneath them.',
    },
    category: 'Layering',
    learningObjectives: {
      en: [
        'Use layer visibility and isolation to uncover deep muscles beneath superficial bellies.',
        'Understand functional pairs: biceps/brachialis, rectus femoris/vastus intermedius, gastrocnemius/soleus.',
      ],
    },
    steps: [
      {
        glbMeshName: meshFor('brachialis-muscle', 'left'),
        focusPrompt: { en: 'Inspect the deep brachialis beneath biceps brachii.' },
        explanation: { en: 'Hiding superficial muscles reveals brachialis hugging the distal anterior humerus.' },
      },
      {
        glbMeshName: meshFor('medial-head-of-triceps-brachii', 'left'),
        focusPrompt: { en: 'Locate the deep medial head of triceps brachii posteriorly.' },
        explanation: { en: 'Lies deep to the long and lateral heads on the posterior humerus.' },
      },
      {
        glbMeshName: meshFor('vastus-intermedius-muscle', 'left'),
        focusPrompt: { en: 'Inspect the deep vastus intermedius directly over the anterior femur.' },
        explanation: { en: 'Covered superficially by rectus femoris in the anterior thigh.' },
      },
      {
        glbMeshName: meshFor('adductor-magnus', 'left'),
        focusPrompt: { en: 'Locate the broad deep adductor magnus in the medial thigh.' },
        explanation: { en: 'Deepest and largest adductor, forming the adductor hiatus.' },
      },
      {
        glbMeshName: meshFor('semimembranosus-muscle', 'left'),
        focusPrompt: { en: 'Inspect semimembranosus deep to semitendinosus posteriorly.' },
        explanation: { en: 'Broad medial hamstring inserting onto the posterior medial tibial condyle.' },
      },
      {
        glbMeshName: meshFor('soleus-muscle', 'left'),
        focusPrompt: { en: 'Examine the deep soleus beneath the two heads of gastrocnemius.' },
        explanation: { en: 'Provides sustained postural plantarflexion during standing and walking.' },
      },
    ],
  },
  {
    id: 'major-muscle-actions',
    title: { en: 'Major Muscle Actions' },
    description: {
      en: 'Connect key joint movements—abduction, pronation, supination, elevation, and depression—to their prime movers.',
    },
    category: 'Biomechanics',
    learningObjectives: {
      en: [
        'Link scapular elevation and depression to upper vs. lower trapezius.',
        'Contrast forearm pronation (pronator teres) with supination (biceps brachii).',
        'Associate abduction and lateral rotation with deltoid and rotator cuff muscles.',
      ],
    },
    steps: [
      {
        glbMeshName: meshFor('upper-trapezius-descending-fibres', 'right'),
        focusPrompt: { en: 'Elevation: Inspect the right upper trapezius lifting the shoulder girdle.' },
        explanation: { en: 'Descending fibers pull the lateral clavicle and scapula superiorly.' },
      },
      {
        glbMeshName: meshFor('lower-trapezius-ascending-fibres', 'right'),
        focusPrompt: { en: 'Depression: Inspect the right lower trapezius drawing the scapula inferiorly.' },
        explanation: { en: 'Ascending fibers from T4–T12 oppose scapular elevation.' },
      },
      {
        glbMeshName: meshFor('lateral-deltoid', 'right'),
        focusPrompt: { en: 'Abduction: Examine the right lateral deltoid abducting the arm.' },
        explanation: { en: 'Takes over arm abduction from supraspinatus after the first 15°.' },
      },
      {
        glbMeshName: meshFor('superficial-head-of-pronator-teres', 'right'),
        focusPrompt: { en: 'Pronation: Locate the right pronator teres crossing the proximal forearm.' },
        explanation: { en: 'Rotates the radius over the ulna to turn the palm posteriorly.' },
      },
      {
        glbMeshName: meshFor('long-head-of-biceps-brachii', 'right'),
        focusPrompt: { en: 'Supination: Inspect the right biceps brachii inserting onto the radial tuberosity.' },
        explanation: { en: 'Unwinds the radius when the elbow is flexed—strongest forearm supinator.' },
      },
      {
        glbMeshName: meshFor('infraspinatus-muscle', 'right'),
        focusPrompt: { en: 'Lateral Rotation: Examine the right infraspinatus on the posterior scapula.' },
        explanation: { en: 'Pulls the greater tubercle posteriorly to externally rotate the humerus.' },
      },
    ],
  },
] as const;
