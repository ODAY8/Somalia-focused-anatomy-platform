import type {
  AnatomicalAspect,
  MuscleActionCategory,
  MuscleGroupId,
  MuscleLayerDepth,
  MuscleStructureRecord,
  MuscularRegion,
  QuizDifficulty,
} from '../types';

const MUSCULAR_CORE_REFS = [
  'openstax-ap-2e',
  'ta2-fipat',
  'grays-students-5e',
  'z-anatomy-bp3d',
] as const;

export const MUSCULAR_REGION_LABELS: Readonly<Record<MuscularRegion, string>> = {
  thorax: 'Thorax (Anterior Chest)',
  shoulder: 'Shoulder & Scapular Region',
  arm: 'Arm (Brachium)',
  forearm: 'Forearm (Antebrachium)',
  abdomen: 'Abdominal Wall',
  back: 'Back (Dorsum)',
  gluteal: 'Gluteal Region',
  thigh: 'Thigh (Femoral Region)',
  leg: 'Leg (Crural Region)',
};

export const MUSCLE_GROUP_LABELS: Readonly<Record<MuscleGroupId, string>> = {
  chest: 'Pectoral (Chest)',
  'front-shoulders': 'Anterior & Lateral Shoulder',
  'rear-shoulders': 'Posterior Shoulder & Rotator Cuff',
  biceps: 'Anterior Arm (Flexors)',
  triceps: 'Posterior Arm (Extensors)',
  forearms: 'Forearm Flexors & Extensors',
  abdominals: 'Anterior Abdominal Wall',
  obliques: 'Lateral Abdominal Wall',
  traps: 'Upper Trapezius',
  'traps-middle': 'Middle & Lower Trapezius',
  lats: 'Latissimus Dorsi',
  lowerback: 'Erector Spinae (Deep Back)',
  glutes: 'Gluteal Muscles',
  quads: 'Quadriceps Femoris',
  adductors: 'Medial Thigh (Adductors)',
  hamstrings: 'Posterior Thigh (Hamstrings)',
  tibialis: 'Anterior Leg',
  calves: 'Posterior Leg (Triceps Surae)',
};

export const MUSCLE_LAYER_LABELS: Readonly<Record<MuscleLayerDepth, string>> = {
  superficial: 'Superficial Layer',
  deep: 'Deep Layer',
  tendon: 'Tendon / Aponeurosis',
  context: 'Anatomical Context Surface',
};

export const ANATOMICAL_ASPECT_LABELS: Readonly<Record<AnatomicalAspect, string>> = {
  anterior: 'Anterior',
  posterior: 'Posterior',
  lateral: 'Lateral',
  medial: 'Medial',
};

export const QUIZ_DIFFICULTY_LABELS: Readonly<Record<QuizDifficulty, string>> = {
  foundational: 'Foundational',
  intermediate: 'Intermediate',
  advanced: 'Advanced',
};

export const MUSCLE_ACTION_LABELS: Readonly<Record<MuscleActionCategory, string>> = {
  flexion: 'Flexion',
  extension: 'Extension',
  abduction: 'Abduction',
  adduction: 'Adduction',
  rotation: 'Rotation',
  pronation: 'Pronation',
  supination: 'Supination',
  elevation: 'Elevation',
  depression: 'Depression',
};

/**
 * Verified muscular anatomy metadata library grounded in OpenStax Anatomy and
 * Physiology 2e, Terminologia Anatomica (TA2), and Gray's Anatomy for Students.
 *
 * Structures without a record here remain honestly marked `indexed-pending-review`
 * in `muscularMeshMap.ts` rather than inventing anatomical facts.
 */
export const MUSCULAR_METADATA_RECORDS: Readonly<
  Record<string, MuscleStructureRecord>
> = {
  // === THORAX ===
  'clavicular-head-of-pectoralis-major-muscle': {
    id: 'clavicular-head-of-pectoralis-major-muscle',
    officialName: { en: 'Pectoralis major (clavicular head)' },
    latinName: 'Musculus pectoralis major (pars clavicularis)',
    commonName: { en: 'Upper chest muscle' },
    region: 'thorax',
    muscleGroup: 'chest',
    aspect: 'anterior',
    layerDepth: 'superficial',
    origin: { en: ['Anterior surface of the medial half of the clavicle'] },
    insertion: { en: ['Lateral lip of the intertubercular sulcus of the humerus'] },
    mainActions: {
      en: [
        'Flexes the humerus at the glenohumeral (shoulder) joint',
        'Adducts and medially rotates the humerus',
      ],
    },
    actionCategories: ['flexion', 'adduction', 'rotation'],
    innervation: { en: 'Lateral pectoral nerve (C5–C7)' },
    bloodSupply: { en: 'Pectoral branch of the thoracoacromial artery' },
    relatedBoneIds: ['clavicle', 'humerus', 'sternum'],
    relatedJoints: { en: ['Glenohumeral (shoulder) joint'] },
    clinicalRelevance: {
      en: 'Tests C5–C7 lateral pectoral nerve integrity; isolated clavicular head tears can occur during heavy eccentric bench pressing.',
    },
    description: {
      en: 'The superior subdivision of pectoralis major arising from the medial clavicle and converging laterally onto the proximal humerus to flex and adduct the arm.',
    },
    quizExplanation: {
      en: 'The clavicular head of pectoralis major originates on the medial half of the clavicle and assists shoulder flexion, adduction, and medial rotation.',
    },
    difficulty: 'foundational',
    referenceIds: MUSCULAR_CORE_REFS,
    verificationStatus: 'verified-reference',
  },

  'sternocostal-head-of-pectoralis-major-muscle': {
    id: 'sternocostal-head-of-pectoralis-major-muscle',
    officialName: { en: 'Pectoralis major (sternocostal head)' },
    latinName: 'Musculus pectoralis major (pars sternocostalis)',
    commonName: { en: 'Main chest muscle' },
    region: 'thorax',
    muscleGroup: 'chest',
    aspect: 'anterior',
    layerDepth: 'superficial',
    origin: {
      en: [
        'Anterior surface of the sternum',
        'Superior six costal cartilages',
      ],
    },
    insertion: { en: ['Lateral lip of the intertubercular sulcus of the humerus'] },
    mainActions: {
      en: [
        'Adducts and medially rotates the humerus',
        'Extends the humerus from a flexed position',
      ],
    },
    actionCategories: ['adduction', 'rotation', 'extension'],
    innervation: { en: 'Medial and lateral pectoral nerves (C6–T1)' },
    bloodSupply: { en: 'Pectoral branch of the thoracoacromial artery' },
    relatedBoneIds: ['sternum', 'costal-cartilages', 'humerus'],
    relatedJoints: { en: ['Glenohumeral (shoulder) joint'] },
    clinicalRelevance: {
      en: 'Forms the bulk of the anterior axillary fold; congenital absence of the sternocostal head is a hallmark feature of Poland syndrome.',
    },
    description: {
      en: 'The broad central portion of pectoralis major spanning the anterior thoracic wall from the sternum and costal cartilages to the humerus.',
    },
    quizExplanation: {
      en: 'The sternocostal head is the largest part of pectoralis major, powerfully adducting and medially rotating the humerus.',
    },
    difficulty: 'foundational',
    referenceIds: MUSCULAR_CORE_REFS,
    verificationStatus: 'verified-reference',
  },

  'abdominal-part-of-pectoralis-major-muscle': {
    id: 'abdominal-part-of-pectoralis-major-muscle',
    officialName: { en: 'Pectoralis major (abdominal part)' },
    latinName: 'Musculus pectoralis major (pars abdominalis)',
    commonName: { en: 'Lower chest fibers' },
    region: 'thorax',
    muscleGroup: 'chest',
    aspect: 'anterior',
    layerDepth: 'superficial',
    origin: { en: ['Anterior layer of the rectus sheath / external oblique aponeurosis'] },
    insertion: { en: ['Lateral lip of the intertubercular sulcus of the humerus'] },
    mainActions: {
      en: [
        'Adducts and medially rotates the humerus',
        'Assists depression of the shoulder girdle',
      ],
    },
    actionCategories: ['adduction', 'rotation', 'depression'],
    innervation: { en: 'Medial pectoral nerve (C8–T1)' },
    bloodSupply: { en: 'Thoracoacromial and lateral thoracic arteries' },
    relatedBoneIds: ['humerus', 'ribs', 'sternum'],
    relatedJoints: { en: ['Glenohumeral (shoulder) joint'] },
    clinicalRelevance: {
      en: 'Its inferior fibers twist superiorly behind the sternocostal fibers before inserting on the humerus, forming the rounded contour of the anterior axillary fold.',
    },
    description: {
      en: 'The inferior-most slip of pectoralis major arising from the superior abdominal aponeurosis and contributing to arm adduction and shoulder depression.',
    },
    quizExplanation: {
      en: 'The abdominal part forms the inferior slip of pectoralis major, arising from the external oblique aponeurosis to adduct and depress the arm.',
    },
    difficulty: 'advanced',
    referenceIds: MUSCULAR_CORE_REFS,
    verificationStatus: 'verified-reference',
  },

  // === SHOULDER & ROTATOR CUFF ===
  'anterior-deltoid': {
    id: 'anterior-deltoid',
    officialName: { en: 'Deltoid (anterior / clavicular part)' },
    latinName: 'Musculus deltoideus (pars clavicularis)',
    commonName: { en: 'Front shoulder muscle' },
    region: 'shoulder',
    muscleGroup: 'front-shoulders',
    aspect: 'anterior',
    layerDepth: 'superficial',
    origin: { en: ['Anterior border and superior surface of the lateral third of the clavicle'] },
    insertion: { en: ['Deltoid tuberosity of the humerus'] },
    mainActions: {
      en: [
        'Flexes the arm at the glenohumeral joint',
        'Medially rotates the humerus',
      ],
    },
    actionCategories: ['flexion', 'rotation'],
    innervation: { en: 'Axillary nerve (C5–C6)' },
    bloodSupply: { en: 'Posterior circumflex humeral and thoracoacromial arteries' },
    relatedBoneIds: ['clavicle', 'humerus'],
    relatedJoints: { en: ['Glenohumeral (shoulder) joint'] },
    clinicalRelevance: {
      en: 'Axillary nerve injury following shoulder dislocation or surgical neck fracture causes deltoid atrophy and loss of the rounded shoulder contour.',
    },
    description: {
      en: 'The anterior clavicular fibers of the deltoid muscle, working synergistically with the clavicular head of pectoralis major to flex and medially rotate the arm.',
    },
    quizExplanation: {
      en: 'The anterior deltoid originates on the lateral clavicle and flexes and medially rotates the humerus via the axillary nerve (C5–C6).',
    },
    difficulty: 'foundational',
    referenceIds: MUSCULAR_CORE_REFS,
    verificationStatus: 'verified-reference',
  },

  'lateral-deltoid': {
    id: 'lateral-deltoid',
    officialName: { en: 'Deltoid (lateral / acromial part)' },
    latinName: 'Musculus deltoideus (pars acromialis)',
    commonName: { en: 'Side shoulder muscle' },
    region: 'shoulder',
    muscleGroup: 'front-shoulders',
    aspect: 'lateral',
    layerDepth: 'superficial',
    origin: { en: ['Lateral margin and superior surface of the acromion of the scapula'] },
    insertion: { en: ['Deltoid tuberosity of the humerus'] },
    mainActions: {
      en: ['Prime abductor of the arm at the glenohumeral joint beyond the initial 15°'],
    },
    actionCategories: ['abduction'],
    innervation: { en: 'Axillary nerve (C5–C6)' },
    bloodSupply: { en: 'Posterior circumflex humeral artery' },
    relatedBoneIds: ['scapula', 'humerus'],
    relatedJoints: { en: ['Glenohumeral (shoulder) joint'] },
    clinicalRelevance: {
      en: 'Standard clinical site for intramuscular vaccine injection; injections are placed 2–3 fingerbreadths below the acromion to avoid the axillary nerve and subacromial bursa.',
    },
    description: {
      en: 'The multipennate middle fibers of the deltoid spanning from the acromion to the deltoid tuberosity, providing powerful shoulder abduction.',
    },
    quizExplanation: {
      en: 'The lateral (acromial) deltoid is the primary abductor of the arm beyond 15° and a key intramuscular injection site.',
    },
    difficulty: 'foundational',
    referenceIds: MUSCULAR_CORE_REFS,
    verificationStatus: 'verified-reference',
  },

  'posterior-deltoid': {
    id: 'posterior-deltoid',
    officialName: { en: 'Deltoid (posterior / spinal part)' },
    latinName: 'Musculus deltoideus (pars spinalis)',
    commonName: { en: 'Rear shoulder muscle' },
    region: 'shoulder',
    muscleGroup: 'rear-shoulders',
    aspect: 'posterior',
    layerDepth: 'superficial',
    origin: { en: ['Inferior lip of the spine of the scapula'] },
    insertion: { en: ['Deltoid tuberosity of the humerus'] },
    mainActions: {
      en: [
        'Extends the arm at the glenohumeral joint',
        'Laterally rotates the humerus',
      ],
    },
    actionCategories: ['extension', 'rotation'],
    innervation: { en: 'Axillary nerve (C5–C6)' },
    bloodSupply: { en: 'Posterior circumflex humeral artery' },
    relatedBoneIds: ['scapula', 'humerus'],
    relatedJoints: { en: ['Glenohumeral (shoulder) joint'] },
    clinicalRelevance: {
      en: 'Weakness in resisted shoulder extension and lateral rotation alongside diminished lateral shoulder ("regimental badge") sensation suggests axillary nerve injury.',
    },
    description: {
      en: 'The posterior fibers of the deltoid arising from the scapular spine to extend and externally rotate the arm.',
    },
    quizExplanation: {
      en: 'The posterior deltoid originates on the spine of the scapula and extends and laterally rotates the humerus.',
    },
    difficulty: 'foundational',
    referenceIds: MUSCULAR_CORE_REFS,
    verificationStatus: 'verified-reference',
  },

  'supraspinatus-muscle': {
    id: 'supraspinatus-muscle',
    officialName: { en: 'Supraspinatus muscle' },
    latinName: 'Musculus supraspinatus',
    commonName: { en: 'Upper rotator cuff muscle' },
    region: 'shoulder',
    muscleGroup: 'rear-shoulders',
    aspect: 'posterior',
    layerDepth: 'deep',
    origin: { en: ['Supraspinous fossa of the scapula'] },
    insertion: { en: ['Superior facet of the greater tubercle of the humerus'] },
    mainActions: {
      en: [
        'Initiates abduction of the arm (first 0–15°) at the glenohumeral joint',
        'Stabilizes the humeral head within the glenoid cavity (rotator cuff)',
      ],
    },
    actionCategories: ['abduction'],
    innervation: { en: 'Suprascapular nerve (C5–C6)' },
    bloodSupply: { en: 'Suprascapular artery' },
    relatedBoneIds: ['scapula', 'humerus'],
    relatedJoints: { en: ['Glenohumeral (shoulder) joint'] },
    clinicalRelevance: {
      en: 'The most frequently torn rotator cuff tendon; subacromial impingement beneath the coracoacromial arch produces a painful arc between 60° and 120° of abduction.',
    },
    description: {
      en: 'A deep scapulohumeral rotator cuff muscle passing beneath the acromion to initiate arm abduction and compress the humeral head against the glenoid.',
    },
    quizExplanation: {
      en: 'Supraspinatus lies in the supraspinous fossa of the scapula, initiates shoulder abduction (0–15°), and is the most commonly injured rotator cuff tendon.',
    },
    difficulty: 'intermediate',
    referenceIds: MUSCULAR_CORE_REFS,
    verificationStatus: 'verified-reference',
  },

  'infraspinatus-muscle': {
    id: 'infraspinatus-muscle',
    officialName: { en: 'Infraspinatus muscle' },
    latinName: 'Musculus infraspinatus',
    commonName: { en: 'Posterior rotator cuff muscle' },
    region: 'shoulder',
    muscleGroup: 'rear-shoulders',
    aspect: 'posterior',
    layerDepth: 'deep',
    origin: { en: ['Infraspinous fossa of the scapula'] },
    insertion: { en: ['Middle facet of the greater tubercle of the humerus'] },
    mainActions: {
      en: [
        'Primary lateral (external) rotator of the humerus',
        'Stabilizes the glenohumeral joint posteriorly (rotator cuff)',
      ],
    },
    actionCategories: ['rotation'],
    innervation: { en: 'Suprascapular nerve (C5–C6)' },
    bloodSupply: { en: 'Suprascapular and circumflex scapular arteries' },
    relatedBoneIds: ['scapula', 'humerus'],
    relatedJoints: { en: ['Glenohumeral (shoulder) joint'] },
    clinicalRelevance: {
      en: 'Entrapment of the suprascapular nerve at the spinoglenoid notch causes isolated infraspinatus wasting and weakened external rotation.',
    },
    description: {
      en: 'A thick triangular rotator cuff muscle occupying most of the infraspinous fossa of the scapula and serving as the chief external rotator of the shoulder.',
    },
    quizExplanation: {
      en: 'Infraspinatus fills the infraspinous fossa of the scapula and is the chief lateral (external) rotator of the humerus.',
    },
    difficulty: 'intermediate',
    referenceIds: MUSCULAR_CORE_REFS,
    verificationStatus: 'verified-reference',
  },

  'teres-minor-muscle': {
    id: 'teres-minor-muscle',
    officialName: { en: 'Teres minor muscle' },
    latinName: 'Musculus teres minor',
    commonName: { en: 'Small posterior rotator cuff muscle' },
    region: 'shoulder',
    muscleGroup: 'rear-shoulders',
    aspect: 'posterior',
    layerDepth: 'deep',
    origin: { en: ['Middle part of the lateral border of the scapula'] },
    insertion: { en: ['Inferior facet of the greater tubercle of the humerus'] },
    mainActions: {
      en: [
        'Laterally rotates the humerus',
        'Weakly adducts the arm and stabilizes the humeral head (rotator cuff)',
      ],
    },
    actionCategories: ['rotation', 'adduction'],
    innervation: { en: 'Axillary nerve (C5–C6)' },
    bloodSupply: { en: 'Circumflex scapular artery' },
    relatedBoneIds: ['scapula', 'humerus'],
    relatedJoints: { en: ['Glenohumeral (shoulder) joint'] },
    clinicalRelevance: {
      en: 'Forms the superior boundary of the quadrangular space transmitting the axillary nerve and posterior circumflex humeral vessels.',
    },
    description: {
      en: 'A narrow deep rotator cuff muscle lying directly inferior to infraspinatus along the lateral scapular border.',
    },
    quizExplanation: {
      en: 'Teres minor is a rotator cuff muscle innervated by the axillary nerve that laterally rotates and stabilizes the shoulder.',
    },
    difficulty: 'advanced',
    referenceIds: MUSCULAR_CORE_REFS,
    verificationStatus: 'verified-reference',
  },

  'teres-major-muscle': {
    id: 'teres-major-muscle',
    officialName: { en: 'Teres major muscle' },
    latinName: 'Musculus teres major',
    commonName: { en: 'Lower scapular adductor' },
    region: 'shoulder',
    muscleGroup: 'rear-shoulders',
    aspect: 'posterior',
    layerDepth: 'superficial',
    origin: { en: ['Posterior surface of the inferior angle of the scapula'] },
    insertion: { en: ['Medial lip of the intertubercular sulcus of the humerus'] },
    mainActions: {
      en: [
        'Adducts and medially rotates the humerus',
        'Assists extension of the humerus from a flexed position',
      ],
    },
    actionCategories: ['adduction', 'rotation', 'extension'],
    innervation: { en: 'Lower subscapular nerve (C5–C6)' },
    bloodSupply: { en: 'Subscapular and circumflex scapular arteries' },
    relatedBoneIds: ['scapula', 'humerus'],
    relatedJoints: { en: ['Glenohumeral (shoulder) joint'] },
    clinicalRelevance: {
      en: 'Not part of the rotator cuff; forms the inferior border of the quadrangular space and mimics latissimus dorsi actions ("lat\'s little helper").',
    },
    description: {
      en: 'A thick, rounded scapulohumeral muscle extending from the inferior scapular angle to the anterior humerus to adduct and medially rotate the arm.',
    },
    quizExplanation: {
      en: 'Teres major originates at the inferior angle of the scapula and adducts and medially rotates the humerus (not a rotator cuff muscle).',
    },
    difficulty: 'intermediate',
    referenceIds: MUSCULAR_CORE_REFS,
    verificationStatus: 'verified-reference',
  },

  // === ARM (BRACHIUM) ===
  'long-head-of-biceps-brachii': {
    id: 'long-head-of-biceps-brachii',
    officialName: { en: 'Biceps brachii (long head)' },
    latinName: 'Musculus biceps brachii (caput longum)',
    commonName: { en: 'Outer biceps head' },
    region: 'arm',
    muscleGroup: 'biceps',
    aspect: 'anterior',
    layerDepth: 'superficial',
    origin: { en: ['Supraglenoid tubercle of the scapula'] },
    insertion: { en: ['Radial tuberosity and fascia of the forearm via the bicipital aponeurosis'] },
    mainActions: {
      en: [
        'Powerful supinator of the flexed forearm',
        'Flexes the forearm at the elbow joint',
        'Assists flexion of the arm at the shoulder joint',
      ],
    },
    actionCategories: ['supination', 'flexion'],
    innervation: { en: 'Musculocutaneous nerve (C5–C6)' },
    bloodSupply: { en: 'Muscular branches of the brachial artery' },
    relatedBoneIds: ['scapula', 'humerus', 'radius'],
    relatedJoints: { en: ['Glenohumeral joint', 'Elbow joint', 'Proximal radioulnar joint'] },
    clinicalRelevance: {
      en: 'Its intracapsular tendon runs through the intertubercular sulcus; rupture produces a characteristic distal bulge in the anterior arm ("Popeye deformity").',
    },
    description: {
      en: 'The lateral head of biceps brachii crossing both the shoulder and elbow joints to supinate and flex the forearm.',
    },
    quizExplanation: {
      en: 'The long head of biceps brachii arises from the supraglenoid tubercle, inserts on the radial tuberosity, and powerfully supinates and flexes the forearm.',
    },
    difficulty: 'foundational',
    referenceIds: MUSCULAR_CORE_REFS,
    verificationStatus: 'verified-reference',
  },

  'short-head-of-biceps-brachii': {
    id: 'short-head-of-biceps-brachii',
    officialName: { en: 'Biceps brachii (short head)' },
    latinName: 'Musculus biceps brachii (caput breve)',
    commonName: { en: 'Inner biceps head' },
    region: 'arm',
    muscleGroup: 'biceps',
    aspect: 'anterior',
    layerDepth: 'superficial',
    origin: { en: ['Tip of the coracoid process of the scapula'] },
    insertion: { en: ['Radial tuberosity and bicipital aponeurosis'] },
    mainActions: {
      en: [
        'Supinates the forearm',
        'Flexes the forearm at the elbow joint',
        'Assists shoulder flexion',
      ],
    },
    actionCategories: ['supination', 'flexion'],
    innervation: { en: 'Musculocutaneous nerve (C5–C6)' },
    bloodSupply: { en: 'Muscular branches of the brachial artery' },
    relatedBoneIds: ['scapula', 'radius'],
    relatedJoints: { en: ['Glenohumeral joint', 'Elbow joint', 'Proximal radioulnar joint'] },
    clinicalRelevance: {
      en: 'The biceps tendon reflex tests the C5–C6 spinal cord segments and musculocutaneous nerve pathway.',
    },
    description: {
      en: 'The medial head of biceps brachii arising from the coracoid process and joining the long head distally before inserting onto the radius.',
    },
    quizExplanation: {
      en: 'The short head of biceps brachii originates at the coracoid process of the scapula and works with the long head to supinate and flex the forearm.',
    },
    difficulty: 'intermediate',
    referenceIds: MUSCULAR_CORE_REFS,
    verificationStatus: 'verified-reference',
  },

  'brachialis-muscle': {
    id: 'brachialis-muscle',
    officialName: { en: 'Brachialis muscle' },
    latinName: 'Musculus brachialis',
    commonName: { en: 'Deep elbow flexor' },
    region: 'arm',
    muscleGroup: 'biceps',
    aspect: 'anterior',
    layerDepth: 'deep',
    origin: { en: ['Distal half of the anterior surface of the humerus'] },
    insertion: { en: ['Coronoid process and tuberosity of the ulna'] },
    mainActions: {
      en: ['Primary flexor of the forearm at the elbow joint in all forearm positions (pronated or supinated)'],
    },
    actionCategories: ['flexion'],
    innervation: { en: 'Musculocutaneous nerve (C5–C6); small lateral contribution from radial nerve (C7)' },
    bloodSupply: { en: 'Brachial artery and radial recurrent artery' },
    relatedBoneIds: ['humerus', 'ulna'],
    relatedJoints: { en: ['Elbow (humeroulnar) joint'] },
    clinicalRelevance: {
      en: 'Because it inserts onto the ulna rather than the radius, brachialis remains a strong elbow flexor even when the forearm is pronated and biceps leverage is reduced.',
    },
    description: {
      en: 'A broad deep anterior arm muscle lying immediately beneath biceps brachii, acting as the workhorse pure flexor of the elbow.',
    },
    quizExplanation: {
      en: 'Brachialis lies deep to biceps brachii, inserts on the ulna, and is the primary pure flexor of the elbow regardless of forearm rotation.',
    },
    difficulty: 'intermediate',
    referenceIds: MUSCULAR_CORE_REFS,
    verificationStatus: 'verified-reference',
  },

  'long-head-of-triceps-brachii': {
    id: 'long-head-of-triceps-brachii',
    officialName: { en: 'Triceps brachii (long head)' },
    latinName: 'Musculus triceps brachii (caput longum)',
    commonName: { en: 'Inner posterior arm muscle' },
    region: 'arm',
    muscleGroup: 'triceps',
    aspect: 'posterior',
    layerDepth: 'superficial',
    origin: { en: ['Infraglenoid tubercle of the scapula'] },
    insertion: { en: ['Posterior surface of the olecranon process of the ulna'] },
    mainActions: {
      en: [
        'Extends the forearm at the elbow joint',
        'Extends and adducts the arm at the glenohumeral joint',
      ],
    },
    actionCategories: ['extension', 'adduction'],
    innervation: { en: 'Radial nerve (C6–C8)' },
    bloodSupply: { en: 'Profunda brachii (deep brachial) artery' },
    relatedBoneIds: ['scapula', 'humerus', 'ulna'],
    relatedJoints: { en: ['Elbow joint', 'Glenohumeral joint'] },
    clinicalRelevance: {
      en: 'The only triceps head crossing the shoulder joint; the triceps tendon reflex assesses C7 spinal nerve root integrity.',
    },
    description: {
      en: 'The biarticular medial-posterior head of triceps brachii extending from the infraglenoid tubercle to the olecranon.',
    },
    quizExplanation: {
      en: 'The long head of triceps brachii crosses both shoulder and elbow joints, originating at the infraglenoid tubercle to extend the elbow and shoulder.',
    },
    difficulty: 'foundational',
    referenceIds: MUSCULAR_CORE_REFS,
    verificationStatus: 'verified-reference',
  },

  'lateral-head-of-triceps-brachii': {
    id: 'lateral-head-of-triceps-brachii',
    officialName: { en: 'Triceps brachii (lateral head)' },
    latinName: 'Musculus triceps brachii (caput laterale)',
    commonName: { en: 'Outer posterior arm muscle' },
    region: 'arm',
    muscleGroup: 'triceps',
    aspect: 'posterior',
    layerDepth: 'superficial',
    origin: { en: ['Posterior surface of the humerus, superior to the radial groove'] },
    insertion: { en: ['Olecranon process of the ulna'] },
    mainActions: { en: ['Extends the forearm at the elbow joint'] },
    actionCategories: ['extension'],
    innervation: { en: 'Radial nerve (C6–C8)' },
    bloodSupply: { en: 'Profunda brachii artery' },
    relatedBoneIds: ['humerus', 'ulna'],
    relatedJoints: { en: ['Elbow joint'] },
    clinicalRelevance: {
      en: 'The radial nerve and profunda brachii artery travel directly beneath the lateral head in the radial groove of the humerus.',
    },
    description: {
      en: 'The strongest superficial head of triceps brachii on the posterolateral upper arm, recruited heavily during forceful elbow extension.',
    },
    quizExplanation: {
      en: 'The lateral head of triceps brachii originates superior to the radial groove on the humerus and extends the elbow via the radial nerve.',
    },
    difficulty: 'intermediate',
    referenceIds: MUSCULAR_CORE_REFS,
    verificationStatus: 'verified-reference',
  },

  'medial-head-of-triceps-brachii': {
    id: 'medial-head-of-triceps-brachii',
    officialName: { en: 'Triceps brachii (medial head)' },
    latinName: 'Musculus triceps brachii (caput mediale)',
    commonName: { en: 'Deep triceps head' },
    region: 'arm',
    muscleGroup: 'triceps',
    aspect: 'posterior',
    layerDepth: 'deep',
    origin: { en: ['Posterior surface of the humerus, inferior to the radial groove'] },
    insertion: { en: ['Olecranon process of the ulna'] },
    mainActions: { en: ['Extends the forearm at the elbow joint across all loads'] },
    actionCategories: ['extension'],
    innervation: { en: 'Radial nerve (C6–C8)' },
    bloodSupply: { en: 'Profunda brachii artery' },
    relatedBoneIds: ['humerus', 'ulna'],
    relatedJoints: { en: ['Elbow joint'] },
    clinicalRelevance: {
      en: 'Because midshaft humeral fractures occur distal to the proximal triceps nerve branches, elbow extension is often partially preserved even when wrist extension is lost.',
    },
    description: {
      en: 'The deep head of triceps brachii lying beneath the long and lateral heads on the distal posterior humerus.',
    },
    quizExplanation: {
      en: 'The medial head of triceps brachii sits deep on the posterior humerus inferior to the radial groove and continuously assists elbow extension.',
    },
    difficulty: 'advanced',
    referenceIds: MUSCULAR_CORE_REFS,
    verificationStatus: 'verified-reference',
  },

  // === FOREARM ===
  'brachioradialis-muscle': {
    id: 'brachioradialis-muscle',
    officialName: { en: 'Brachioradialis muscle' },
    latinName: 'Musculus brachioradialis',
    commonName: { en: 'Lateral forearm flexor' },
    region: 'forearm',
    muscleGroup: 'forearms',
    aspect: 'anterior',
    layerDepth: 'superficial',
    origin: { en: ['Proximal two-thirds of the lateral supracondylar ridge of the humerus'] },
    insertion: { en: ['Lateral surface of the distal radius proximal to the styloid process'] },
    mainActions: {
      en: ['Flexes the forearm at the elbow, most effectively in the mid-pronated ("neutral") position'],
    },
    actionCategories: ['flexion'],
    innervation: { en: 'Radial nerve (C5–C6)' },
    bloodSupply: { en: 'Radial recurrent artery' },
    relatedBoneIds: ['humerus', 'radius'],
    relatedJoints: { en: ['Elbow joint'] },
    clinicalRelevance: {
      en: 'Uniquely innervated by the radial nerve despite acting as an elbow flexor; the brachioradialis tendon reflex tests C5–C6.',
    },
    description: {
      en: 'A prominent superficial muscle forming the lateral boundary of the cubital fossa and flexing the mid-pronated forearm.',
    },
    quizExplanation: {
      en: 'Brachioradialis forms the lateral contour of the proximal forearm, flexes the neutral elbow, and is innervated by the radial nerve.',
    },
    difficulty: 'intermediate',
    referenceIds: MUSCULAR_CORE_REFS,
    verificationStatus: 'verified-reference',
  },

  'superficial-head-of-pronator-teres': {
    id: 'superficial-head-of-pronator-teres',
    officialName: { en: 'Pronator teres (humeral / superficial head)' },
    latinName: 'Musculus pronator teres (caput humerale)',
    commonName: { en: 'Forearm pronator' },
    region: 'forearm',
    muscleGroup: 'forearms',
    aspect: 'anterior',
    layerDepth: 'superficial',
    origin: { en: ['Medial epicondyle of the humerus (common flexor origin)'] },
    insertion: { en: ['Middle of the lateral convexity of the radius'] },
    mainActions: {
      en: [
        'Pronates the forearm at the radioulnar joints',
        'Assists flexion of the forearm at the elbow',
      ],
    },
    actionCategories: ['pronation', 'flexion'],
    innervation: { en: 'Median nerve (C6–C7)' },
    bloodSupply: { en: 'Ulnar and radial arteries' },
    relatedBoneIds: ['humerus', 'radius', 'ulna'],
    relatedJoints: { en: ['Proximal radioulnar joint', 'Elbow joint'] },
    clinicalRelevance: {
      en: 'The median nerve passes between the humeral and ulnar heads of pronator teres; compression here causes pronator teres syndrome.',
    },
    description: {
      en: 'The superficial humeral head of pronator teres forming the medial border of the cubital fossa and rotating the radius over the ulna.',
    },
    quizExplanation: {
      en: 'Pronator teres crosses obliquely from the medial humeral epicondyle to the lateral radius to pronate the forearm via the median nerve.',
    },
    difficulty: 'advanced',
    referenceIds: MUSCULAR_CORE_REFS,
    verificationStatus: 'verified-reference',
  },

  'flexor-carpi-radialis': {
    id: 'flexor-carpi-radialis',
    officialName: { en: 'Flexor carpi radialis' },
    latinName: 'Musculus flexor carpi radialis',
    commonName: { en: 'Radial wrist flexor' },
    region: 'forearm',
    muscleGroup: 'forearms',
    aspect: 'anterior',
    layerDepth: 'superficial',
    origin: { en: ['Medial epicondyle of the humerus (common flexor origin)'] },
    insertion: { en: ['Anterior base of the 2nd metacarpal (and slip to 3rd metacarpal)'] },
    mainActions: {
      en: [
        'Flexes the hand at the wrist (radiocarpal) joint',
        'Abducts (radially deviates) the hand at the wrist',
      ],
    },
    actionCategories: ['flexion', 'abduction'],
    innervation: { en: 'Median nerve (C6–C7)' },
    bloodSupply: { en: 'Radial artery' },
    relatedBoneIds: ['humerus', 'radius', 'metacarpals'],
    relatedJoints: { en: ['Wrist (radiocarpal) joint'] },
    clinicalRelevance: {
      en: 'Its prominent distal tendon serves as the anatomical landmark directly medial to the radial pulse at the wrist.',
    },
    description: {
      en: 'A superficial anterior forearm flexor running diagonally toward the lateral wrist to flex and radially deviate the hand.',
    },
    quizExplanation: {
      en: 'Flexor carpi radialis flexes and abducts the wrist; the radial artery pulse is palpated immediately lateral to its distal tendon.',
    },
    difficulty: 'advanced',
    referenceIds: MUSCULAR_CORE_REFS,
    verificationStatus: 'verified-reference',
  },

  'extensor-digitorum': {
    id: 'extensor-digitorum',
    officialName: { en: 'Extensor digitorum' },
    latinName: 'Musculus extensor digitorum',
    commonName: { en: 'Finger extensor' },
    region: 'forearm',
    muscleGroup: 'forearms',
    aspect: 'posterior',
    layerDepth: 'superficial',
    origin: { en: ['Lateral epicondyle of the humerus (common extensor origin)'] },
    insertion: { en: ['Extensor expansions of the medial four digits (digits 2–5)'] },
    mainActions: {
      en: [
        'Extends the medial four digits primarily at the metacarpophalangeal joints',
        'Assists extension of the wrist',
      ],
    },
    actionCategories: ['extension'],
    innervation: { en: 'Posterior interosseous nerve (deep branch of radial nerve, C7–C8)' },
    bloodSupply: { en: 'Posterior interosseous artery' },
    relatedBoneIds: ['humerus', 'phalanges-of-hand'],
    relatedJoints: { en: ['Wrist joint', 'Metacarpophalangeal joints'] },
    clinicalRelevance: {
      en: 'Overuse of the common extensor origin produces lateral epicondylitis ("tennis elbow"); radial nerve palsy causes loss of finger and wrist extension ("wrist drop").',
    },
    description: {
      en: 'The principal superficial extensor of the posterior forearm sending four tendons into the dorsal digital expansions of digits 2 through 5.',
    },
    quizExplanation: {
      en: 'Extensor digitorum arises from the lateral humeral epicondyle and extends the medial four fingers and wrist via the radial nerve.',
    },
    difficulty: 'intermediate',
    referenceIds: MUSCULAR_CORE_REFS,
    verificationStatus: 'verified-reference',
  },

  // === ABDOMEN ===
  'rectus-abdominis-muscle': {
    id: 'rectus-abdominis-muscle',
    officialName: { en: 'Rectus abdominis muscle' },
    latinName: 'Musculus rectus abdominis',
    commonName: { en: 'Anterior abdominal muscle' },
    region: 'abdomen',
    muscleGroup: 'abdominals',
    aspect: 'anterior',
    layerDepth: 'superficial',
    origin: { en: ['Pubic symphysis and pubic crest'] },
    insertion: { en: ['Xiphoid process of the sternum and costal cartilages of ribs 5–7'] },
    mainActions: {
      en: [
        'Flexes the trunk (lumbar vertebral column)',
        'Compresses abdominal viscera and stabilizes anterior pelvic tilt',
      ],
    },
    actionCategories: ['flexion'],
    innervation: { en: 'Thoracoabdominal nerves (T7–T11) and subcostal nerve (T12)' },
    bloodSupply: { en: 'Superior and inferior epigastric arteries' },
    relatedBoneIds: ['sternum', 'costal-cartilages', 'hip-bone'],
    relatedJoints: { en: ['Lumbar intervertebral joints'] },
    clinicalRelevance: {
      en: 'Enclosed within the rectus sheath and divided by tendinous intersections; separation of the paired bellies along the linea alba is diastasis recti.',
    },
    description: {
      en: 'Paired vertical strap muscles flanking the midline linea alba across the anterior abdominal wall, responsible for trunk flexion and core compression.',
    },
    quizExplanation: {
      en: 'Rectus abdominis runs vertically from the pubic crest to the xiphoid process and 5th–7th costal cartilages to flex the trunk.',
    },
    difficulty: 'foundational',
    referenceIds: MUSCULAR_CORE_REFS,
    verificationStatus: 'verified-reference',
  },

  'external-abdominal-oblique-muscle': {
    id: 'external-abdominal-oblique-muscle',
    officialName: { en: 'External abdominal oblique muscle' },
    latinName: 'Musculus obliquus externus abdominis',
    commonName: { en: 'Outer side abdominal muscle' },
    region: 'abdomen',
    muscleGroup: 'obliques',
    aspect: 'lateral',
    layerDepth: 'superficial',
    origin: { en: ['External surfaces of ribs 5–12'] },
    insertion: { en: ['Linea alba, pubic tubercle, and anterior half of the iliac crest'] },
    mainActions: {
      en: [
        'Bilaterally flexes the trunk and compresses abdominal contents',
        'Unilaterally laterally flexes the trunk and rotates it to the contralateral side',
      ],
    },
    actionCategories: ['flexion', 'rotation'],
    innervation: { en: 'Thoracoabdominal nerves (T7–T11) and subcostal nerve (T12)' },
    bloodSupply: { en: 'Lower posterior intercostal, subcostal, and deep circumflex iliac arteries' },
    relatedBoneIds: ['ribs', 'hip-bone'],
    relatedJoints: { en: ['Thoracolumbar intervertebral joints'] },
    clinicalRelevance: {
      en: 'Its thickened inferior aponeurotic border folds to form the inguinal ligament, and a triangular defect above the pubic crest forms the superficial inguinal ring.',
    },
    description: {
      en: 'The largest and most superficial of the three flat anterolateral abdominal muscles, with fibers angled inferomedially ("hands in pockets" direction).',
    },
    quizExplanation: {
      en: 'External abdominal oblique fibers slope inferomedially from ribs 5–12 to the linea alba and iliac crest, rotating the trunk to the opposite side.',
    },
    difficulty: 'foundational',
    referenceIds: MUSCULAR_CORE_REFS,
    verificationStatus: 'verified-reference',
  },

  // === BACK (DORSUM) ===
  'upper-trapezius-descending-fibres': {
    id: 'upper-trapezius-descending-fibres',
    officialName: { en: 'Trapezius (descending / upper part)' },
    latinName: 'Musculus trapezius (pars descendens)',
    commonName: { en: 'Upper trapezius' },
    region: 'back',
    muscleGroup: 'traps',
    aspect: 'posterior',
    layerDepth: 'superficial',
    origin: {
      en: [
        'Medial third of the superior nuchal line and external occipital protuberance',
        'Nuchal ligament',
      ],
    },
    insertion: { en: ['Posterior border of the lateral third of the clavicle'] },
    mainActions: {
      en: [
        'Elevates the scapula (shoulder shrug)',
        'Assists upward rotation of the scapula during arm abduction',
      ],
    },
    actionCategories: ['elevation', 'rotation'],
    innervation: { en: 'Spinal accessory nerve (CN XI) for motor; C3–C4 for proprioception' },
    bloodSupply: { en: 'Transverse cervical artery' },
    relatedBoneIds: ['occipital-bone', 'clavicle', 'scapula'],
    relatedJoints: { en: ['Scapulothoracic articulation', 'Acromioclavicular joint'] },
    clinicalRelevance: {
      en: 'Tested clinically by asking the patient to shrug both shoulders against resistance to assess cranial nerve XI (spinal accessory nerve) function.',
    },
    description: {
      en: 'The superior descending fibers of trapezius connecting the occiput and neck to the lateral clavicle to elevate and upwardly rotate the shoulder girdle.',
    },
    quizExplanation: {
      en: 'The upper (descending) trapezius elevates the scapula ("shrugging") and is innervated by the spinal accessory nerve (CN XI).',
    },
    difficulty: 'foundational',
    referenceIds: MUSCULAR_CORE_REFS,
    verificationStatus: 'verified-reference',
  },

  'middle-trapezius-transverse-fibres': {
    id: 'middle-trapezius-transverse-fibres',
    officialName: { en: 'Trapezius (transverse / middle part)' },
    latinName: 'Musculus trapezius (pars transversa)',
    commonName: { en: 'Middle trapezius' },
    region: 'back',
    muscleGroup: 'traps-middle',
    aspect: 'posterior',
    layerDepth: 'superficial',
    origin: { en: ['Spinous processes of C7–T3 vertebrae and supraspinous ligaments'] },
    insertion: { en: ['Medial margin of the acromion and superior lip of the scapular spine'] },
    mainActions: { en: ['Retracts (adducts) the scapula toward the vertebral column'] },
    actionCategories: ['adduction'],
    innervation: { en: 'Spinal accessory nerve (CN XI)' },
    bloodSupply: { en: 'Transverse cervical artery' },
    relatedBoneIds: ['thoracic-vertebrae', 'scapula'],
    relatedJoints: { en: ['Scapulothoracic articulation'] },
    clinicalRelevance: {
      en: 'Weakness of the middle trapezius contributes to protracted ("rounded") shoulder posture and scapular dyskinesis.',
    },
    description: {
      en: 'The horizontal middle fibers of trapezius drawing the scapula medially toward the thoracic spine.',
    },
    quizExplanation: {
      en: 'The middle (transverse) trapezius retracts (adducts) the scapula toward the thoracic vertebral column.',
    },
    difficulty: 'intermediate',
    referenceIds: MUSCULAR_CORE_REFS,
    verificationStatus: 'verified-reference',
  },

  'lower-trapezius-ascending-fibres': {
    id: 'lower-trapezius-ascending-fibres',
    officialName: { en: 'Trapezius (ascending / lower part)' },
    latinName: 'Musculus trapezius (pars ascendens)',
    commonName: { en: 'Lower trapezius' },
    region: 'back',
    muscleGroup: 'traps-middle',
    aspect: 'posterior',
    layerDepth: 'superficial',
    origin: { en: ['Spinous processes of T4–T12 vertebrae'] },
    insertion: { en: ['Tubercle at the medial end of the spine of the scapula'] },
    mainActions: {
      en: [
        'Depresses the scapula',
        'Assists upward rotation of the scapula with the upper trapezius and serratus anterior',
      ],
    },
    actionCategories: ['depression', 'rotation'],
    innervation: { en: 'Spinal accessory nerve (CN XI)' },
    bloodSupply: { en: 'Transverse cervical artery' },
    relatedBoneIds: ['thoracic-vertebrae', 'scapula'],
    relatedJoints: { en: ['Scapulothoracic articulation'] },
    clinicalRelevance: {
      en: 'Works in a force couple with upper trapezius and serratus anterior to upwardly rotate the glenoid cavity during overhead arm elevation.',
    },
    description: {
      en: 'The inferior triangular ascending fibers of trapezius extending from the mid-to-lower thoracic spine to the scapular spine to depress the scapula.',
    },
    quizExplanation: {
      en: 'The lower (ascending) trapezius originates from T4–T12 and depresses and upwardly rotates the scapula.',
    },
    difficulty: 'intermediate',
    referenceIds: MUSCULAR_CORE_REFS,
    verificationStatus: 'verified-reference',
  },

  'latissimus-dorsi-muscle': {
    id: 'latissimus-dorsi-muscle',
    officialName: { en: 'Latissimus dorsi muscle' },
    latinName: 'Musculus latissimus dorsi',
    commonName: { en: 'Broad back muscle ("lats")' },
    region: 'back',
    muscleGroup: 'lats',
    aspect: 'posterior',
    layerDepth: 'superficial',
    origin: {
      en: [
        'Spinous processes of T7–T12 vertebrae',
        'Thoracolumbar fascia, iliac crest, and inferior 3–4 ribs',
      ],
    },
    insertion: { en: ['Floor of the intertubercular sulcus of the humerus'] },
    mainActions: {
      en: [
        'Extends, adducts, and medially rotates the humerus',
        'Elevates the trunk toward the arm during climbing',
      ],
    },
    actionCategories: ['extension', 'adduction', 'rotation'],
    innervation: { en: 'Thoracodorsal nerve (C6–C8)' },
    bloodSupply: { en: 'Thoracodorsal artery' },
    relatedBoneIds: ['thoracic-vertebrae', 'lumbar-vertebrae', 'hip-bone', 'humerus'],
    relatedJoints: { en: ['Glenohumeral (shoulder) joint'] },
    clinicalRelevance: {
      en: 'Frequently harvested as a pedicled myocutaneous flap for reconstructive surgery; thoracodorsal nerve injury impairs pulling/climbing strength.',
    },
    description: {
      en: 'A broad, fan-shaped superficial muscle covering the lower half of the back and converging into the posterior axillary fold to insert on the humerus.',
    },
    quizExplanation: {
      en: 'Latissimus dorsi spans the lower back to the intertubercular sulcus of the humerus, extending, adducting, and medially rotating the arm via the thoracodorsal nerve.',
    },
    difficulty: 'foundational',
    referenceIds: MUSCULAR_CORE_REFS,
    verificationStatus: 'verified-reference',
  },

  'longissimus-thoracis-muscle': {
    id: 'longissimus-thoracis-muscle',
    officialName: { en: 'Longissimus thoracis muscle' },
    latinName: 'Musculus longissimus thoracis',
    commonName: { en: 'Intermediate erector spinae muscle' },
    region: 'back',
    muscleGroup: 'lowerback',
    aspect: 'posterior',
    layerDepth: 'deep',
    origin: { en: ['Posterior sacrum, iliac crest, and lumbar spinous/transverse processes via common erector spinae tendon'] },
    insertion: { en: ['Transverse processes of thoracic vertebrae and adjacent ribs (between tubercles and angles)'] },
    mainActions: {
      en: [
        'Bilaterally extends the vertebral column and maintains upright posture',
        'Unilaterally laterally flexes the vertebral column',
      ],
    },
    actionCategories: ['extension'],
    innervation: { en: 'Posterior rami of spinal nerves' },
    bloodSupply: { en: 'Posterior intercostal and lumbar arteries' },
    relatedBoneIds: ['sacrum', 'lumbar-vertebrae', 'thoracic-vertebrae', 'ribs'],
    relatedJoints: { en: ['Thoracolumbar intervertebral joints'] },
    clinicalRelevance: {
      en: 'Part of the deep intrinsic (erector spinae) back musculature; strain or spasm of these paraspinal muscles is a frequent source of mechanical back pain.',
    },
    description: {
      en: 'The largest, intermediate column of the deep erector spinae group running longitudinally alongside the thoracic and lumbar spine.',
    },
    quizExplanation: {
      en: 'Longissimus thoracis is the intermediate deep erector spinae column that extends the vertebral column and is innervated by posterior spinal rami.',
    },
    difficulty: 'advanced',
    referenceIds: MUSCULAR_CORE_REFS,
    verificationStatus: 'verified-reference',
  },

  // === GLUTEAL ===
  'gluteus-maximus-muscle': {
    id: 'gluteus-maximus-muscle',
    officialName: { en: 'Gluteus maximus muscle' },
    latinName: 'Musculus gluteus maximus',
    commonName: { en: 'Buttock muscle' },
    region: 'gluteal',
    muscleGroup: 'glutes',
    aspect: 'posterior',
    layerDepth: 'superficial',
    origin: {
      en: [
        'Ilium posterior to the posterior gluteal line',
        'Dorsal surface of the sacrum and coccyx, and sacrotuberous ligament',
      ],
    },
    insertion: {
      en: [
        'Iliotibial tract (most fibers)',
        'Gluteal tuberosity of the femur (deeper inferior fibers)',
      ],
    },
    mainActions: {
      en: [
        'Chief extensor of the flexed thigh at the hip joint (e.g., rising from seated, climbing stairs)',
        'Laterally rotates the thigh and steadies the extended knee via the iliotibial tract',
      ],
    },
    actionCategories: ['extension', 'rotation'],
    innervation: { en: 'Inferior gluteal nerve (L5–S2)' },
    bloodSupply: { en: 'Inferior and superior gluteal arteries' },
    relatedBoneIds: ['hip-bone', 'sacrum', 'femur'],
    relatedJoints: { en: ['Hip (coxofemoral) joint'] },
    clinicalRelevance: {
      en: 'Inferior gluteal nerve injury causes marked difficulty rising from a seated position or climbing stairs; gluteal IM injections target the upper outer quadrant to avoid the underlying sciatic nerve.',
    },
    description: {
      en: 'The largest and most superficial gluteal muscle, providing powerful hip extension and lateral rotation during running, climbing, and rising.',
    },
    quizExplanation: {
      en: 'Gluteus maximus is the primary extensor of the flexed hip, innervated by the inferior gluteal nerve (L5–S2).',
    },
    difficulty: 'foundational',
    referenceIds: MUSCULAR_CORE_REFS,
    verificationStatus: 'verified-reference',
  },

  'gluteus-medius-muscle': {
    id: 'gluteus-medius-muscle',
    officialName: { en: 'Gluteus medius muscle' },
    latinName: 'Musculus gluteus medius',
    commonName: { en: 'Lateral hip abductor' },
    region: 'gluteal',
    muscleGroup: 'glutes',
    aspect: 'lateral',
    layerDepth: 'deep',
    origin: { en: ['External surface of the ilium between the anterior and posterior gluteal lines'] },
    insertion: { en: ['Lateral surface of the greater trochanter of the femur'] },
    mainActions: {
      en: [
        'Abducts and medially rotates the thigh at the hip joint',
        'Keeps the pelvis level during single-leg stance in walking',
      ],
    },
    actionCategories: ['abduction', 'rotation'],
    innervation: { en: 'Superior gluteal nerve (L4–S1)' },
    bloodSupply: { en: 'Superior gluteal artery' },
    relatedBoneIds: ['hip-bone', 'femur'],
    relatedJoints: { en: ['Hip (coxofemoral) joint'] },
    clinicalRelevance: {
      en: 'Weakness of gluteus medius or superior gluteal nerve injury causes the contralateral pelvis to drop during single-leg stance (positive Trendelenburg sign).',
    },
    description: {
      en: 'A fan-shaped hip abductor partially covered posteriorly by gluteus maximus, essential for pelvic stability during gait.',
    },
    quizExplanation: {
      en: 'Gluteus medius abducts the thigh and stabilizes the pelvis during walking; paralysis produces a positive Trendelenburg sign.',
    },
    difficulty: 'intermediate',
    referenceIds: MUSCULAR_CORE_REFS,
    verificationStatus: 'verified-reference',
  },

  'tensor-fasciae-latae': {
    id: 'tensor-fasciae-latae',
    officialName: { en: 'Tensor fasciae latae' },
    latinName: 'Musculus tensor fasciae latae',
    commonName: { en: 'Lateral hip tensor' },
    region: 'gluteal',
    muscleGroup: 'glutes',
    aspect: 'lateral',
    layerDepth: 'superficial',
    origin: { en: ['Anterior superior iliac spine (ASIS) and anterior iliac crest'] },
    insertion: { en: ['Iliotibial tract (attaching to the anterolateral tubercle of the tibia)'] },
    mainActions: {
      en: [
        'Abducts and medially rotates the thigh',
        'Tenses the iliotibial tract to assist hip flexion and lateral knee stabilization',
      ],
    },
    actionCategories: ['abduction', 'rotation', 'flexion'],
    innervation: { en: 'Superior gluteal nerve (L4–S1)' },
    bloodSupply: { en: 'Superior gluteal and lateral circumflex femoral arteries' },
    relatedBoneIds: ['hip-bone', 'tibia'],
    relatedJoints: { en: ['Hip joint', 'Knee joint'] },
    clinicalRelevance: {
      en: 'Excessive tension in the iliotibial tract can cause lateral knee friction pain in distance runners (iliotibial band syndrome).',
    },
    description: {
      en: 'A fusiform anterolateral hip muscle enclosed between layers of fascia lata that inserts into the iliotibial tract.',
    },
    quizExplanation: {
      en: 'Tensor fasciae latae arises from the ASIS, inserts into the iliotibial tract, and abducts and medially rotates the thigh via the superior gluteal nerve.',
    },
    difficulty: 'advanced',
    referenceIds: MUSCULAR_CORE_REFS,
    verificationStatus: 'verified-reference',
  },

  // === THIGH ===
  'rectus-femoris-muscle': {
    id: 'rectus-femoris-muscle',
    officialName: { en: 'Rectus femoris muscle' },
    latinName: 'Musculus rectus femoris',
    commonName: { en: 'Central quadriceps muscle' },
    region: 'thigh',
    muscleGroup: 'quads',
    aspect: 'anterior',
    layerDepth: 'superficial',
    origin: { en: ['Anterior inferior iliac spine (AIIS) and ilium superior to the acetabulum'] },
    insertion: { en: ['Base of the patella and via the patellar ligament to the tibial tuberosity'] },
    mainActions: {
      en: [
        'Extends the leg at the knee joint',
        'Flexes the thigh at the hip joint (only biarticular quadriceps head)',
      ],
    },
    actionCategories: ['extension', 'flexion'],
    innervation: { en: 'Femoral nerve (L2–L4)' },
    bloodSupply: { en: 'Lateral circumflex femoral artery' },
    relatedBoneIds: ['hip-bone', 'femur', 'patella', 'tibia'],
    relatedJoints: { en: ['Hip joint', 'Knee joint'] },
    clinicalRelevance: {
      en: 'The only quadriceps muscle crossing the hip joint; vulnerable to strain during forceful sprinting or kicking ("kicking muscle").',
    },
    description: {
      en: 'The straight central superficial muscle of the quadriceps femoris descending down the anterior thigh to extend the knee and flex the hip.',
    },
    quizExplanation: {
      en: 'Rectus femoris is the central, biarticular quadriceps muscle—extending the knee and flexing the hip via the femoral nerve (L2–L4).',
    },
    difficulty: 'foundational',
    referenceIds: MUSCULAR_CORE_REFS,
    verificationStatus: 'verified-reference',
  },

  'vastus-lateralis-muscle': {
    id: 'vastus-lateralis-muscle',
    officialName: { en: 'Vastus lateralis muscle' },
    latinName: 'Musculus vastus lateralis',
    commonName: { en: 'Outer thigh muscle' },
    region: 'thigh',
    muscleGroup: 'quads',
    aspect: 'lateral',
    layerDepth: 'superficial',
    origin: { en: ['Greater trochanter and lateral lip of the linea aspera of the femur'] },
    insertion: { en: ['Base of the patella and via the patellar ligament to the tibial tuberosity'] },
    mainActions: { en: ['Extends the leg at the knee joint'] },
    actionCategories: ['extension'],
    innervation: { en: 'Femoral nerve (L2–L4)' },
    bloodSupply: { en: 'Lateral circumflex femoral artery' },
    relatedBoneIds: ['femur', 'patella', 'tibia'],
    relatedJoints: { en: ['Knee joint'] },
    clinicalRelevance: {
      en: 'The preferred intramuscular injection site in infants and a safe site for self-administered epinephrine auto-injectors due to its large muscle bulk away from major neurovascular bundles.',
    },
    description: {
      en: 'The largest component of the quadriceps femoris occupying the lateral anterior thigh.',
    },
    quizExplanation: {
      en: 'Vastus lateralis is the largest quadriceps muscle on the lateral thigh, extending the knee and serving as the standard pediatric IM injection site.',
    },
    difficulty: 'foundational',
    referenceIds: MUSCULAR_CORE_REFS,
    verificationStatus: 'verified-reference',
  },

  'vastus-medialis-muscle': {
    id: 'vastus-medialis-muscle',
    officialName: { en: 'Vastus medialis muscle' },
    latinName: 'Musculus vastus medialis',
    commonName: { en: 'Inner quadriceps muscle' },
    region: 'thigh',
    muscleGroup: 'quads',
    aspect: 'anterior',
    layerDepth: 'superficial',
    origin: { en: ['Intertrochanteric line and medial lip of the linea aspera of the femur'] },
    insertion: { en: ['Medial border of the patella and via the patellar ligament to the tibial tuberosity'] },
    mainActions: {
      en: [
        'Extends the leg at the knee joint',
        'Stabilizes the patella against lateral tracking during terminal knee extension',
      ],
    },
    actionCategories: ['extension'],
    innervation: { en: 'Femoral nerve (L2–L4)' },
    bloodSupply: { en: 'Femoral and profunda femoris arteries' },
    relatedBoneIds: ['femur', 'patella', 'tibia'],
    relatedJoints: { en: ['Knee joint'] },
    clinicalRelevance: {
      en: 'Forms the prominent teardrop contour just superomedial to the patella; its oblique distal fibers counteract lateral patellar subluxation.',
    },
    description: {
      en: 'The medial component of the quadriceps femoris extending the knee and stabilizing medial patellar alignment.',
    },
    quizExplanation: {
      en: 'Vastus medialis forms the medial quadriceps contour above the knee, extending the knee and stabilizing the patella medially.',
    },
    difficulty: 'intermediate',
    referenceIds: MUSCULAR_CORE_REFS,
    verificationStatus: 'verified-reference',
  },

  'vastus-intermedius-muscle': {
    id: 'vastus-intermedius-muscle',
    officialName: { en: 'Vastus intermedius muscle' },
    latinName: 'Musculus vastus intermedius',
    commonName: { en: 'Deep quadriceps muscle' },
    region: 'thigh',
    muscleGroup: 'quads',
    aspect: 'anterior',
    layerDepth: 'deep',
    origin: { en: ['Anterior and lateral surfaces of the femoral shaft'] },
    insertion: { en: ['Base of the patella and via the patellar ligament to the tibial tuberosity'] },
    mainActions: { en: ['Extends the leg at the knee joint'] },
    actionCategories: ['extension'],
    innervation: { en: 'Femoral nerve (L2–L4)' },
    bloodSupply: { en: 'Lateral circumflex femoral artery' },
    relatedBoneIds: ['femur', 'patella', 'tibia'],
    relatedJoints: { en: ['Knee joint'] },
    clinicalRelevance: {
      en: 'Lies directly deep to rectus femoris against the femoral shaft; hiding rectus femoris in 3D reveals this deep quadriceps layer cleanly.',
    },
    description: {
      en: 'The deep central component of the quadriceps femoris situated between vastus lateralis and vastus medialis directly over the femur.',
    },
    quizExplanation: {
      en: 'Vastus intermedius is the deep quadriceps muscle lying directly beneath rectus femoris along the anterior shaft of the femur.',
    },
    difficulty: 'advanced',
    referenceIds: MUSCULAR_CORE_REFS,
    verificationStatus: 'verified-reference',
  },

  'adductor-longus': {
    id: 'adductor-longus',
    officialName: { en: 'Adductor longus muscle' },
    latinName: 'Musculus adductor longus',
    commonName: { en: 'Inner thigh adductor' },
    region: 'thigh',
    muscleGroup: 'adductors',
    aspect: 'medial',
    layerDepth: 'superficial',
    origin: { en: ['Body of the pubis inferior to the pubic crest'] },
    insertion: { en: ['Middle third of the linea aspera of the femur'] },
    mainActions: { en: ['Adducts the thigh at the hip joint'] },
    actionCategories: ['adduction'],
    innervation: { en: 'Obturator nerve (anterior branch, L2–L4)' },
    bloodSupply: { en: 'Profunda femoris and obturator arteries' },
    relatedBoneIds: ['hip-bone', 'femur'],
    relatedJoints: { en: ['Hip joint'] },
    clinicalRelevance: {
      en: 'Forms the medial border of the femoral triangle and is the most commonly strained muscle in athletic groin pulls.',
    },
    description: {
      en: 'A triangular superficial muscle of the medial thigh compartment adducting the hip.',
    },
    quizExplanation: {
      en: 'Adductor longus forms the medial border of the femoral triangle and adducts the thigh via the obturator nerve.',
    },
    difficulty: 'intermediate',
    referenceIds: MUSCULAR_CORE_REFS,
    verificationStatus: 'verified-reference',
  },

  'adductor-magnus': {
    id: 'adductor-magnus',
    officialName: { en: 'Adductor magnus muscle' },
    latinName: 'Musculus adductor magnus',
    commonName: { en: 'Large deep inner thigh muscle' },
    region: 'thigh',
    muscleGroup: 'adductors',
    aspect: 'medial',
    layerDepth: 'deep',
    origin: { en: ['Inferior pubic ramus, ischial ramus, and ischial tuberosity'] },
    insertion: { en: ['Gluteal tuberosity, linea aspera, medial supracondylar line, and adductor tubercle of the femur'] },
    mainActions: {
      en: [
        'Adducts the thigh (adductor part)',
        'Extends the thigh at the hip (hamstring part)',
      ],
    },
    actionCategories: ['adduction', 'extension'],
    innervation: { en: 'Dual innervation: obturator nerve (adductor part) and tibial division of sciatic nerve (hamstring part)' },
    bloodSupply: { en: 'Profunda femoris, medial circumflex femoral, and obturator arteries' },
    relatedBoneIds: ['hip-bone', 'femur'],
    relatedJoints: { en: ['Hip joint'] },
    clinicalRelevance: {
      en: 'The opening between its adductor and hamstring insertions forms the adductor hiatus, through which the femoral vessels pass posteriorly to become the popliteal vessels.',
    },
    description: {
      en: 'The largest and deepest muscle of the medial thigh compartment, composed of a true adductor part and a hamstring part.',
    },
    quizExplanation: {
      en: 'Adductor magnus is the largest deep medial thigh muscle with dual innervation (obturator and sciatic/tibial nerves) and forms the adductor hiatus.',
    },
    difficulty: 'advanced',
    referenceIds: MUSCULAR_CORE_REFS,
    verificationStatus: 'verified-reference',
  },

  'gracilis-muscle': {
    id: 'gracilis-muscle',
    officialName: { en: 'Gracilis muscle' },
    latinName: 'Musculus gracilis',
    commonName: { en: 'Slender inner thigh muscle' },
    region: 'thigh',
    muscleGroup: 'adductors',
    aspect: 'medial',
    layerDepth: 'superficial',
    origin: { en: ['Body and inferior ramus of the pubis'] },
    insertion: { en: ['Superior medial surface of the tibia (pes anserinus)'] },
    mainActions: {
      en: [
        'Adducts the thigh at the hip joint',
        'Flexes the leg at the knee and assists medial rotation of the flexed leg',
      ],
    },
    actionCategories: ['adduction', 'flexion', 'rotation'],
    innervation: { en: 'Obturator nerve (L2–L3)' },
    bloodSupply: { en: 'Medial circumflex femoral and obturator arteries' },
    relatedBoneIds: ['hip-bone', 'tibia'],
    relatedJoints: { en: ['Hip joint', 'Knee joint'] },
    clinicalRelevance: {
      en: 'One of three muscles inserting at the pes anserinus (with sartorius and semitendinosus); its tendon is commonly used as an autograft for ACL reconstruction.',
    },
    description: {
      en: 'A long, strap-like superficial muscle along the medial border of the thigh crossing both hip and knee joints.',
    },
    quizExplanation: {
      en: 'Gracilis is the long superficial strap muscle of the medial thigh inserting at the pes anserinus to adduct the hip and flex the knee.',
    },
    difficulty: 'intermediate',
    referenceIds: MUSCULAR_CORE_REFS,
    verificationStatus: 'verified-reference',
  },

  'long-head-of-biceps-femoris': {
    id: 'long-head-of-biceps-femoris',
    officialName: { en: 'Biceps femoris (long head)' },
    latinName: 'Musculus biceps femoris (caput longum)',
    commonName: { en: 'Outer hamstring muscle' },
    region: 'thigh',
    muscleGroup: 'hamstrings',
    aspect: 'posterior',
    layerDepth: 'superficial',
    origin: { en: ['Ischial tuberosity'] },
    insertion: { en: ['Lateral side of the head of the fibula'] },
    mainActions: {
      en: [
        'Extends the thigh at the hip joint',
        'Flexes the leg at the knee and laterally rotates the flexed leg',
      ],
    },
    actionCategories: ['extension', 'flexion', 'rotation'],
    innervation: { en: 'Tibial division of the sciatic nerve (L5–S2)' },
    bloodSupply: { en: 'Perforating branches of the profunda femoris artery' },
    relatedBoneIds: ['hip-bone', 'femur', 'fibula'],
    relatedJoints: { en: ['Hip joint', 'Knee joint'] },
    clinicalRelevance: {
      en: 'The most frequently strained hamstring muscle during high-speed sprinting; forms the superolateral border of the popliteal fossa.',
    },
    description: {
      en: 'The superficial lateral hamstring head arising from the ischial tuberosity and inserting onto the fibular head.',
    },
    quizExplanation: {
      en: 'The long head of biceps femoris is the lateral hamstring extending the hip and flexing/laterally rotating the knee.',
    },
    difficulty: 'foundational',
    referenceIds: MUSCULAR_CORE_REFS,
    verificationStatus: 'verified-reference',
  },

  'semitendinosus-muscle': {
    id: 'semitendinosus-muscle',
    officialName: { en: 'Semitendinosus muscle' },
    latinName: 'Musculus semitendinosus',
    commonName: { en: 'Superficial medial hamstring' },
    region: 'thigh',
    muscleGroup: 'hamstrings',
    aspect: 'posterior',
    layerDepth: 'superficial',
    origin: { en: ['Ischial tuberosity'] },
    insertion: { en: ['Superior medial surface of the tibia (pes anserinus)'] },
    mainActions: {
      en: [
        'Extends the thigh at the hip joint',
        'Flexes the leg at the knee and medially rotates the flexed leg',
      ],
    },
    actionCategories: ['extension', 'flexion', 'rotation'],
    innervation: { en: 'Tibial division of the sciatic nerve (L5–S2)' },
    bloodSupply: { en: 'Perforating branches of profunda femoris artery' },
    relatedBoneIds: ['hip-bone', 'tibia'],
    relatedJoints: { en: ['Hip joint', 'Knee joint'] },
    clinicalRelevance: {
      en: 'Named for its long cord-like distal tendon inserting at the pes anserinus; widely used alongside gracilis as a hamstring tendon graft for ACL repair.',
    },
    description: {
      en: 'A superficial posteromedial hamstring muscle overlying semimembranosus and ending in a long distal tendon.',
    },
    quizExplanation: {
      en: 'Semitendinosus is the superficial medial hamstring inserting at the pes anserinus to extend the hip and flex/medially rotate the knee.',
    },
    difficulty: 'intermediate',
    referenceIds: MUSCULAR_CORE_REFS,
    verificationStatus: 'verified-reference',
  },

  'semimembranosus-muscle': {
    id: 'semimembranosus-muscle',
    officialName: { en: 'Semimembranosus muscle' },
    latinName: 'Musculus semimembranosus',
    commonName: { en: 'Deep medial hamstring' },
    region: 'thigh',
    muscleGroup: 'hamstrings',
    aspect: 'posterior',
    layerDepth: 'deep',
    origin: { en: ['Ischial tuberosity'] },
    insertion: { en: ['Posterior part of the medial condyle of the tibia'] },
    mainActions: {
      en: [
        'Extends the thigh at the hip joint',
        'Flexes the leg at the knee and medially rotates the flexed leg',
      ],
    },
    actionCategories: ['extension', 'flexion', 'rotation'],
    innervation: { en: 'Tibial division of the sciatic nerve (L5–S2)' },
    bloodSupply: { en: 'Perforating branches of profunda femoris artery' },
    relatedBoneIds: ['hip-bone', 'tibia'],
    relatedJoints: { en: ['Hip joint', 'Knee joint'] },
    clinicalRelevance: {
      en: 'Forms the superomedial border of the popliteal fossa; its broad proximal membranous aponeurosis gives the muscle its name.',
    },
    description: {
      en: 'A broad medial hamstring lying directly deep to semitendinosus, extending the hip and flexing the knee.',
    },
    quizExplanation: {
      en: 'Semimembranosus lies deep to semitendinosus on the posteromedial thigh, inserting on the posterior medial tibial condyle.',
    },
    difficulty: 'advanced',
    referenceIds: MUSCULAR_CORE_REFS,
    verificationStatus: 'verified-reference',
  },

  // === LEG & TENDON ===
  'tibialis-anterior-muscle': {
    id: 'tibialis-anterior-muscle',
    officialName: { en: 'Tibialis anterior muscle' },
    latinName: 'Musculus tibialis anterior',
    commonName: { en: 'Front shin muscle' },
    region: 'leg',
    muscleGroup: 'tibialis',
    aspect: 'anterior',
    layerDepth: 'superficial',
    origin: { en: ['Lateral condyle and superior half of the lateral surface of the tibia, and interosseous membrane'] },
    insertion: { en: ['Medial and inferior surfaces of the medial cuneiform and base of the 1st metatarsal'] },
    mainActions: {
      en: [
        'Dorsiflexes the foot at the ankle (talocrural) joint',
        'Inverts the foot at the subtalar and transverse tarsal joints',
      ],
    },
    actionCategories: ['flexion'],
    innervation: { en: 'Deep fibular (peroneal) nerve (L4–L5)' },
    bloodSupply: { en: 'Anterior tibial artery' },
    relatedBoneIds: ['tibia', 'medial-cuneiform-bone', 'metatarsals'],
    relatedJoints: { en: ['Ankle (talocrural) joint', 'Subtalar joint'] },
    clinicalRelevance: {
      en: 'Paralysis from common or deep fibular nerve injury prevents foot dorsiflexion during swing phase of gait, resulting in foot drop and high-stepping gait.',
    },
    description: {
      en: 'The prominent superficial muscle immediately lateral to the anterior border of the tibia, dorsiflexing and inverting the foot.',
    },
    quizExplanation: {
      en: 'Tibialis anterior lies along the anterior lateral tibia, dorsiflexes and inverts the foot, and is paralyzed in foot drop (deep fibular nerve).',
    },
    difficulty: 'foundational',
    referenceIds: MUSCULAR_CORE_REFS,
    verificationStatus: 'verified-reference',
  },

  'medial-head-of-gastrocnemius': {
    id: 'medial-head-of-gastrocnemius',
    officialName: { en: 'Gastrocnemius (medial head)' },
    latinName: 'Musculus gastrocnemius (caput mediale)',
    commonName: { en: 'Inner calf muscle' },
    region: 'leg',
    muscleGroup: 'calves',
    aspect: 'posterior',
    layerDepth: 'superficial',
    origin: { en: ['Popliteal surface of the femur superior to the medial condyle'] },
    insertion: { en: ['Posterior surface of the calcaneus via the calcaneal (Achilles) tendon'] },
    mainActions: {
      en: [
        'Plantarflexes the foot at the ankle when the knee is extended',
        'Assists flexion of the leg at the knee joint',
      ],
    },
    actionCategories: ['extension', 'flexion'],
    innervation: { en: 'Tibial nerve (S1–S2)' },
    bloodSupply: { en: 'Sural branches of the popliteal artery' },
    relatedBoneIds: ['femur', 'calcaneus'],
    relatedJoints: { en: ['Knee joint', 'Ankle (talocrural) joint'] },
    clinicalRelevance: {
      en: 'Forms the inferomedial border of the popliteal fossa; sudden eccentric loading of the musculotendinous junction causes "tennis leg."',
    },
    description: {
      en: 'The larger superficial medial belly of gastrocnemius spanning both knee and ankle joints to plantarflex the foot during walking and jumping.',
    },
    quizExplanation: {
      en: 'The medial head of gastrocnemius originates above the medial femoral condyle and plantarflexes the ankle via the calcaneal tendon.',
    },
    difficulty: 'foundational',
    referenceIds: MUSCULAR_CORE_REFS,
    verificationStatus: 'verified-reference',
  },

  'lateral-head-of-gastrocnemius': {
    id: 'lateral-head-of-gastrocnemius',
    officialName: { en: 'Gastrocnemius (lateral head)' },
    latinName: 'Musculus gastrocnemius (caput laterale)',
    commonName: { en: 'Outer calf muscle' },
    region: 'leg',
    muscleGroup: 'calves',
    aspect: 'posterior',
    layerDepth: 'superficial',
    origin: { en: ['Lateral aspect of the lateral condyle of the femur'] },
    insertion: { en: ['Posterior surface of the calcaneus via the calcaneal (Achilles) tendon'] },
    mainActions: {
      en: [
        'Plantarflexes the foot at the ankle joint',
        'Assists knee flexion',
      ],
    },
    actionCategories: ['extension', 'flexion'],
    innervation: { en: 'Tibial nerve (S1–S2)' },
    bloodSupply: { en: 'Sural branches of the popliteal artery' },
    relatedBoneIds: ['femur', 'calcaneus'],
    relatedJoints: { en: ['Knee joint', 'Ankle (talocrural) joint'] },
    clinicalRelevance: {
      en: 'Forms the inferolateral boundary of the popliteal fossa; the calcaneal (ankle jerk) reflex evaluates S1–S2 tibial nerve integrity.',
    },
    description: {
      en: 'The superficial lateral belly of gastrocnemius uniting with the medial head and soleus into the calcaneal tendon.',
    },
    quizExplanation: {
      en: 'The lateral head of gastrocnemius arises from the lateral femoral condyle and works with the medial head to plantarflex the ankle and flex the knee.',
    },
    difficulty: 'intermediate',
    referenceIds: MUSCULAR_CORE_REFS,
    verificationStatus: 'verified-reference',
  },

  'soleus-muscle': {
    id: 'soleus-muscle',
    officialName: { en: 'Soleus muscle' },
    latinName: 'Musculus soleus',
    commonName: { en: 'Deep calf muscle' },
    region: 'leg',
    muscleGroup: 'calves',
    aspect: 'posterior',
    layerDepth: 'deep',
    origin: {
      en: [
        'Posterior aspect of the head and superior quarter of the fibula',
        'Soleal line and medial border of the tibia',
      ],
    },
    insertion: { en: ['Posterior surface of the calcaneus via the calcaneal (Achilles) tendon'] },
    mainActions: {
      en: [
        'Plantarflexes the foot at the ankle independent of knee position',
        'Steadies the leg over the foot during quiet standing',
      ],
    },
    actionCategories: ['extension'],
    innervation: { en: 'Tibial nerve (S1–S2)' },
    bloodSupply: { en: 'Posterior tibial and fibular arteries' },
    relatedBoneIds: ['tibia', 'fibula', 'calcaneus'],
    relatedJoints: { en: ['Ankle (talocrural) joint'] },
    clinicalRelevance: {
      en: 'Rich in slow-twitch postural fibers and acts as the "musculovenous pump" returning venous blood from the lower limb against gravity.',
    },
    description: {
      en: 'A broad flat deep posterior leg muscle lying beneath gastrocnemius; unlike gastrocnemius, it does not cross the knee joint.',
    },
    quizExplanation: {
      en: 'Soleus lies deep to gastrocnemius, arises from the tibia and fibula, and plantarflexes the ankle regardless of knee flexion.',
    },
    difficulty: 'intermediate',
    referenceIds: MUSCULAR_CORE_REFS,
    verificationStatus: 'verified-reference',
  },

  'achilles-tendon': {
    id: 'achilles-tendon',
    officialName: { en: 'Calcaneal tendon (Achilles tendon)' },
    latinName: 'Tendo calcaneus',
    commonName: { en: 'Achilles tendon' },
    region: 'leg',
    muscleGroup: 'calves',
    aspect: 'posterior',
    layerDepth: 'tendon',
    origin: { en: ['Conjoined aponeuroses of the gastrocnemius and soleus muscles (triceps surae)'] },
    insertion: { en: ['Posterior tuberosity of the calcaneus'] },
    mainActions: {
      en: ['Transmits plantarflexion force from gastrocnemius and soleus to the heel during walking, running, and jumping'],
    },
    actionCategories: ['extension'],
    innervation: { en: 'Sensory fibers from sural and tibial nerves (driven by triceps surae motor supply, S1–S2)' },
    bloodSupply: { en: 'Posterior tibial and fibular arteries (relative hypovascular watershed zone 2–6 cm above insertion)' },
    relatedBoneIds: ['calcaneus'],
    relatedJoints: { en: ['Ankle (talocrural) joint'] },
    clinicalRelevance: {
      en: 'The thickest and strongest tendon in the body; rupture is diagnosed clinically via a positive Thompson (calf squeeze) test showing absence of passive plantarflexion.',
    },
    description: {
      en: 'The dense fibrous common tendon uniting the gastrocnemius and soleus muscles onto the posterior calcaneus.',
    },
    quizExplanation: {
      en: 'The calcaneal (Achilles) tendon attaches gastrocnemius and soleus to the calcaneus; rupture yields a positive Thompson squeeze test.',
    },
    difficulty: 'foundational',
    referenceIds: MUSCULAR_CORE_REFS,
    verificationStatus: 'verified-reference',
  },
} as const;
