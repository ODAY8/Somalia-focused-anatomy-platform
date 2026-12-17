import type { MuscleActionLearningModule } from '../types';

/**
 * Educational Muscle Action Learning Library.
 * Connects the 9 core biomechanical joint actions strictly to verified muscles
 * in `MUSCULAR_METADATA_RECORDS` supported by OpenStax A&P 2e and Gray's Anatomy.
 */
export const MUSCLE_ACTION_LEARNING_MODULES: readonly MuscleActionLearningModule[] =
  [
    {
      action: 'flexion',
      label: { en: 'Flexion' },
      definition: {
        en: 'Decreases the angle between articulating bones in the sagittal plane (e.g., bending the elbow, knee, trunk, or raising the arm anteriorly; dorsiflexion at the ankle).',
      },
      primaryJoints: {
        en: [
          'Glenohumeral (shoulder) joint',
          'Elbow joint',
          'Wrist joint',
          'Lumbar spine',
          'Hip & knee joints',
          'Ankle (dorsiflexion)',
        ],
      },
      planeSummary: { en: 'Sagittal plane' },
      muscleRecordIds: [
        'clavicular-head-of-pectoralis-major-muscle',
        'anterior-deltoid',
        'long-head-of-biceps-brachii',
        'short-head-of-biceps-brachii',
        'brachialis-muscle',
        'brachioradialis-muscle',
        'flexor-carpi-radialis',
        'rectus-abdominis-muscle',
        'rectus-femoris-muscle',
        'long-head-of-biceps-femoris',
        'semitendinosus-muscle',
        'tibialis-anterior-muscle',
      ],
    },
    {
      action: 'extension',
      label: { en: 'Extension' },
      definition: {
        en: 'Increases the angle between articulating bones in the sagittal plane, straightening a joint or moving a limb posteriorly (including ankle plantarflexion).',
      },
      primaryJoints: {
        en: [
          'Glenohumeral joint',
          'Elbow & wrist joints',
          'Thoracolumbar spine',
          'Hip & knee joints',
          'Ankle (plantarflexion)',
        ],
      },
      planeSummary: { en: 'Sagittal plane' },
      muscleRecordIds: [
        'posterior-deltoid',
        'latissimus-dorsi-muscle',
        'long-head-of-triceps-brachii',
        'lateral-head-of-triceps-brachii',
        'medial-head-of-triceps-brachii',
        'extensor-digitorum',
        'longissimus-thoracis-muscle',
        'gluteus-maximus-muscle',
        'rectus-femoris-muscle',
        'vastus-lateralis-muscle',
        'vastus-medialis-muscle',
        'vastus-intermedius-muscle',
        'medial-head-of-gastrocnemius',
        'soleus-muscle',
      ],
    },
    {
      action: 'abduction',
      label: { en: 'Abduction' },
      definition: {
        en: 'Moves a limb or structure away from the midline of the body in the coronal (frontal) plane.',
      },
      primaryJoints: {
        en: ['Glenohumeral (shoulder) joint', 'Hip joint', 'Wrist (radial deviation)'],
      },
      planeSummary: { en: 'Coronal (frontal) plane' },
      muscleRecordIds: [
        'supraspinatus-muscle',
        'lateral-deltoid',
        'flexor-carpi-radialis',
        'gluteus-medius-muscle',
        'tensor-fasciae-latae',
      ],
    },
    {
      action: 'adduction',
      label: { en: 'Adduction' },
      definition: {
        en: 'Draws a limb or structure toward the midline of the body in the coronal plane (or retracts the scapula medially).',
      },
      primaryJoints: {
        en: ['Glenohumeral joint', 'Scapulothoracic articulation', 'Hip joint'],
      },
      planeSummary: { en: 'Coronal (frontal) plane' },
      muscleRecordIds: [
        'sternocostal-head-of-pectoralis-major-muscle',
        'clavicular-head-of-pectoralis-major-muscle',
        'latissimus-dorsi-muscle',
        'teres-major-muscle',
        'middle-trapezius-transverse-fibres',
        'adductor-longus',
        'adductor-magnus',
        'gracilis-muscle',
      ],
    },
    {
      action: 'rotation',
      label: { en: 'Rotation (Medial & Lateral)' },
      definition: {
        en: 'Pivots a bone around its longitudinal axis—either medially (internally) toward the midline or laterally (externally) away from the midline—or rotates the trunk/scapula.',
      },
      primaryJoints: {
        en: ['Glenohumeral joint', 'Hip joint', 'Thoracolumbar spine', 'Scapulothoracic articulation'],
      },
      planeSummary: { en: 'Transverse (axial) plane' },
      muscleRecordIds: [
        'infraspinatus-muscle',
        'teres-minor-muscle',
        'posterior-deltoid',
        'anterior-deltoid',
        'teres-major-muscle',
        'latissimus-dorsi-muscle',
        'external-abdominal-oblique-muscle',
        'gluteus-maximus-muscle',
        'gluteus-medius-muscle',
      ],
    },
    {
      action: 'pronation',
      label: { en: 'Pronation' },
      definition: {
        en: 'Rotates the radius anteromedially over the ulna at the radioulnar joints so the palm turns posteriorly (or downward when the elbow is flexed).',
      },
      primaryJoints: {
        en: ['Proximal and distal radioulnar joints'],
      },
      planeSummary: { en: 'Transverse plane (forearm axis)' },
      muscleRecordIds: ['superficial-head-of-pronator-teres'],
    },
    {
      action: 'supination',
      label: { en: 'Supination' },
      definition: {
        en: 'Rotates the radius laterally back into parallel alignment with the ulna so the palm faces anteriorly (anatomical position) or upward.',
      },
      primaryJoints: {
        en: ['Proximal and distal radioulnar joints'],
      },
      planeSummary: { en: 'Transverse plane (forearm axis)' },
      muscleRecordIds: [
        'long-head-of-biceps-brachii',
        'short-head-of-biceps-brachii',
      ],
    },
    {
      action: 'elevation',
      label: { en: 'Elevation' },
      definition: {
        en: 'Lifts a structure superiorly in the coronal plane, classically elevating the scapula and shoulder girdle during a shrug.',
      },
      primaryJoints: {
        en: ['Scapulothoracic articulation', 'Sternoclavicular & acromioclavicular joints'],
      },
      planeSummary: { en: 'Coronal plane (superior translation)' },
      muscleRecordIds: ['upper-trapezius-descending-fibres'],
    },
    {
      action: 'depression',
      label: { en: 'Depression' },
      definition: {
        en: 'Draws a structure inferiorly in the coronal plane, returning or pulling the scapula and shoulder girdle downward.',
      },
      primaryJoints: {
        en: ['Scapulothoracic articulation', 'Sternoclavicular & acromioclavicular joints'],
      },
      planeSummary: { en: 'Coronal plane (inferior translation)' },
      muscleRecordIds: [
        'lower-trapezius-ascending-fibres',
        'abdominal-part-of-pectoralis-major-muscle',
      ],
    },
  ] as const;
