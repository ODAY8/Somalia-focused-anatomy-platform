import type { SkeletalStructureRecord } from '../types';

const CORE_REFERENCES = [
  'openstax-ap-2e',
  'ta2-fipat',
  'grays-students-5e',
  'z-anatomy-bp3d',
] as const;

/**
 * Verified skeletal anatomy metadata library.
 *
 * Only core structures supported by established anatomical references
 * (OpenStax Anatomy and Physiology 2e, Terminologia Anatomica TA2, and
 * Gray's Anatomy for Students) are marked `verified-reference`.
 *
 * Remaining structures in `skeletal.glb` are explicitly indexed in
 * `skeletalMeshMap.ts` as pending full academic review rather than guessed.
 */
export const SKELETAL_METADATA_RECORDS: Readonly<
  Record<string, SkeletalStructureRecord>
> = {
  'frontal-bone': {
    id: 'frontal-bone',
    officialName: { en: 'Frontal bone' },
    latinName: 'Os frontale',
    commonName: { en: 'Forehead bone' },
    region: 'cranium',
    locationSummary: {
      en: 'Anterior neurocranium; forms the forehead, anterior cranial fossa floor, and superior orbital margins.',
    },
    classification: 'flat-bone',
    isCompositeGroup: false,
    description: {
      en: 'An unpaired cranial flat bone forming the anterior vault of the skull and the roofs of both orbits. It encloses the frontal paranasal sinuses behind the superciliary arches.',
    },
    mainFunctions: {
      en: [
        'Protects the frontal lobes of the brain.',
        'Forms the superior rim and roof of the bony orbits.',
        'Houses the frontal sinuses, which lighten the anterior skull and resonate voice.',
      ],
    },
    articulations: {
      en: [
        'Parietal bones (coronal suture)',
        'Sphenoid bone',
        'Ethmoid bone',
        'Nasal, maxillary, lacrimal, and zygomatic bones',
      ],
    },
    clinicalRelevance: {
      en: 'High-impact trauma to the anterior skull can fracture the frontal sinus wall or orbital roof, risking cerebrospinal fluid (CSF) rhinorrhea if the posterior sinus table is breached.',
    },
    referenceIds: CORE_REFERENCES,
    verificationStatus: 'verified-reference',
  },

  'parietal-bone': {
    id: 'parietal-bone',
    officialName: { en: 'Parietal bone' },
    latinName: 'Os parietale',
    commonName: { en: 'Upper side skull bone' },
    region: 'cranium',
    locationSummary: {
      en: 'Superior and lateral calvaria (skull vault), paired left and right behind the frontal bone.',
    },
    classification: 'flat-bone',
    isCompositeGroup: false,
    description: {
      en: 'Paired quadrilateral flat bones forming the majority of the roof and upper lateral walls of the cranial vault. The two parietal bones meet at the midline sagittal suture.',
    },
    mainFunctions: {
      en: [
        'Protects the underlying parietal and superior cerebral cortex.',
        'Provides attachment for the temporalis muscle along the temporal lines.',
      ],
    },
    articulations: {
      en: [
        'Contralateral parietal bone (sagittal suture)',
        'Frontal bone (coronal suture)',
        'Occipital bone (lambdoid suture)',
        'Temporal bone (squamous suture) and sphenoid bone',
      ],
    },
    clinicalRelevance: {
      en: 'The pterion—where the parietal, frontal, temporal, and sphenoid bones converge—overlies the anterior branch of the middle meningeal artery; fractures here can cause epidural hematoma.',
    },
    referenceIds: CORE_REFERENCES,
    verificationStatus: 'verified-reference',
  },

  'occipital-bone': {
    id: 'occipital-bone',
    officialName: { en: 'Occipital bone' },
    latinName: 'Os occipitale',
    commonName: { en: 'Back of skull bone' },
    region: 'cranium',
    locationSummary: {
      en: 'Posterior and inferior neurocranium, forming the posterior cranial fossa and surrounding the foramen magnum.',
    },
    classification: 'flat-bone',
    isCompositeGroup: false,
    description: {
      en: 'A trapezoidal bone forming the posterior wall and base of the cranium. Its base contains the foramen magnum and paired occipital condyles that articulate with the first cervical vertebra (atlas).',
    },
    mainFunctions: {
      en: [
        'Protects the cerebellum, brainstem, and occipital lobes.',
        'Transmits the spinal cord and vertebral arteries through the foramen magnum.',
        'Articulates the skull with the vertebral column via the occipital condyles.',
      ],
    },
    articulations: {
      en: [
        'Parietal bones (lambdoid suture)',
        'Temporal bones and sphenoid bone',
        'Atlas (C1 vertebra) at the atlanto-occipital joints',
      ],
    },
    clinicalRelevance: {
      en: 'Basilar skull fractures involving the occipital region can endanger the brainstem and lower cranial nerves; the external occipital protuberance serves as a key posterior surface landmark.',
    },
    referenceIds: CORE_REFERENCES,
    verificationStatus: 'verified-reference',
  },

  'temporal-bone': {
    id: 'temporal-bone',
    officialName: { en: 'Temporal bone' },
    latinName: 'Os temporale',
    commonName: { en: 'Temple bone' },
    region: 'cranium',
    locationSummary: {
      en: 'Inferior lateral wall and base of the cranium, surrounding the external acoustic meatus.',
    },
    classification: 'irregular-bone',
    isCompositeGroup: false,
    description: {
      en: 'Paired complex cranial bones composed of squamous, tympanic, mastoid, and petrous parts. The dense petrous part houses the middle and inner ear structures.',
    },
    mainFunctions: {
      en: [
        'Protects the temporal lobe and the organs of hearing and balance.',
        'Forms the mandibular fossa of the temporomandibular joint (TMJ).',
        'Provides attachment for the sternocleidomastoid muscle at the mastoid process.',
      ],
    },
    articulations: {
      en: [
        'Parietal, occipital, sphenoid, and zygomatic bones',
        'Mandible (temporomandibular joint)',
      ],
    },
    clinicalRelevance: {
      en: 'Temporal bone fractures can injure the facial nerve (CN VII), vestibulocochlear nerve (CN VIII), or middle ear ossicles, and infections of the middle ear may spread into mastoid air cells (mastoiditis).',
    },
    referenceIds: CORE_REFERENCES,
    verificationStatus: 'verified-reference',
  },

  mandible: {
    id: 'mandible',
    officialName: { en: 'Mandible' },
    latinName: 'Mandibula',
    commonName: { en: 'Lower jawbone' },
    region: 'facial-skeleton',
    locationSummary: {
      en: 'Inferior anterior facial skeleton; forms the lower jaw.',
    },
    classification: 'irregular-bone',
    isCompositeGroup: false,
    description: {
      en: 'The largest and strongest bone of the face and the only freely movable bone of the skull. It consists of a horizontal U-shaped body bearing the lower alveolar arch and two vertical rami.',
    },
    mainFunctions: {
      en: [
        'Supports the lower teeth within the alveolar processes.',
        'Enables mastication and speech via movement at the temporomandibular joints.',
        'Provides attachment for the muscles of mastication.',
      ],
    },
    articulations: {
      en: ['Left and right temporal bones (temporomandibular joints)'],
    },
    clinicalRelevance: {
      en: 'Because the mandible forms a U-shaped ring with the skull base, blunt facial trauma frequently causes bilateral fractures; anterior TMJ dislocation prevents mouth closure.',
    },
    referenceIds: CORE_REFERENCES,
    verificationStatus: 'verified-reference',
  },

  maxilla: {
    id: 'maxilla',
    officialName: { en: 'Maxilla' },
    latinName: 'Maxilla',
    commonName: { en: 'Upper jawbone' },
    region: 'facial-skeleton',
    locationSummary: {
      en: 'Central midface; forms the upper jaw, floor of the orbit, lateral nasal walls, and anterior hard palate.',
    },
    classification: 'irregular-bone',
    isCompositeGroup: false,
    description: {
      en: 'Paired facial bones fused at the intermaxillary suture to form the upper jaw. Each maxilla contains the large maxillary paranasal sinus.',
    },
    mainFunctions: {
      en: [
        'Holds the upper teeth in the maxillary alveolar processes.',
        'Forms the anterior two-thirds of the hard palate separating oral and nasal cavities.',
        'Contributes to the floor of the orbit and lateral margins of the nasal aperture.',
      ],
    },
    articulations: {
      en: [
        'Contralateral maxilla',
        'Frontal, zygomatic, nasal, lacrimal, ethmoid, palatine, vomer, and inferior nasal concha bones',
      ],
    },
    clinicalRelevance: {
      en: 'Midfacial fractures are classified using the Le Fort system (Types I–III); maxillary sinusitis is clinically common because the sinus ostium drains superiorly into the middle nasal meatus.',
    },
    referenceIds: CORE_REFERENCES,
    verificationStatus: 'verified-reference',
  },

  atlas: {
    id: 'atlas',
    officialName: { en: 'Atlas (C1 vertebra)' },
    latinName: 'Atlas',
    commonName: { en: 'First cervical vertebra (C1)' },
    region: 'vertebral-column',
    locationSummary: {
      en: 'Superior-most vertebra of the cervical spine, directly beneath the occipital bone of the skull.',
    },
    classification: 'irregular-bone',
    isCompositeGroup: false,
    description: {
      en: 'A ring-shaped atypical cervical vertebra lacking both a vertebral body and a spinous process. It consists of anterior and posterior arches joined by two lateral masses.',
    },
    mainFunctions: {
      en: [
        'Supports the weight of the cranium.',
        'Permits flexion and extension of the head ("nodding") at the atlanto-occipital joints.',
        'Pivots around the dens of the axis (C2) for head rotation.',
      ],
    },
    articulations: {
      en: [
        'Occipital condyles of the occipital bone (atlanto-occipital joints)',
        'Axis (C2 vertebra) at the median and lateral atlantoaxial joints',
      ],
    },
    clinicalRelevance: {
      en: 'Axial loading on the vertex of the head can produce a burst fracture of the atlas ring (Jefferson fracture), requiring careful cervical spine immobilization.',
    },
    referenceIds: CORE_REFERENCES,
    verificationStatus: 'verified-reference',
  },

  axis: {
    id: 'axis',
    officialName: { en: 'Axis (C2 vertebra)' },
    latinName: 'Axis',
    commonName: { en: 'Second cervical vertebra (C2)' },
    region: 'vertebral-column',
    locationSummary: {
      en: 'Second cervical vertebra, immediately inferior to the atlas (C1).',
    },
    classification: 'irregular-bone',
    isCompositeGroup: false,
    description: {
      en: 'An atypical cervical vertebra distinguished by the dens (odontoid process), a vertical peg projecting superiorly from its body to serve as the pivot for rotation of the atlas and skull.',
    },
    mainFunctions: {
      en: [
        'Provides the vertical rotational axis (dens) for turning the head side-to-side.',
        'Transfers cranial loads into the lower cervical column.',
      ],
    },
    articulations: {
      en: [
        'Atlas (C1) at the median and lateral atlantoaxial joints',
        'Third cervical vertebra (C3)',
      ],
    },
    clinicalRelevance: {
      en: 'Fractures of the odontoid process (dens) or bilateral pars interarticularis ("hangman fracture") pose serious risk to the upper cervical spinal cord and require urgent imaging and stabilization.',
    },
    referenceIds: CORE_REFERENCES,
    verificationStatus: 'verified-reference',
  },

  'cervical-vertebrae': {
    id: 'cervical-vertebrae',
    officialName: { en: 'Cervical vertebrae (C3–C7 group)' },
    latinName: 'Vertebrae cervicales',
    commonName: { en: 'Neck vertebrae (grouped mesh)' },
    region: 'vertebral-column',
    locationSummary: {
      en: 'Cervical region of the vertebral column between the axis (C2) and first thoracic vertebra (T1).',
    },
    classification: 'bone-group',
    isCompositeGroup: true,
    description: {
      en: 'Composite mesh representing the subaxial cervical vertebrae (C3–C7). Cervical vertebrae are characterized by small oval bodies, transverse foramina transmitting the vertebral vessels, and typically bifid spinous processes (C3–C6), with C7 (vertebra prominens) having a prominent non-bifid spine.',
    },
    mainFunctions: {
      en: [
        'Enclose and protect the cervical spinal cord.',
        'Provide high mobility for flexion, extension, lateral bending, and rotation of the neck.',
        'Protect the vertebral arteries ascending through the transverse foramina.',
      ],
    },
    articulations: {
      en: [
        'Axis (C2) superiorly and first thoracic vertebra (T1) inferiorly',
        'Adjacent cervical vertebrae via intervertebral discs and facet (zygapophyseal) joints',
      ],
    },
    clinicalRelevance: {
      en: 'Cervical spondylosis and intervertebral disc herniation commonly compress cervical nerve roots (radiculopathy), and C7 serves as a reliable posterior surface landmark for vertebral counting.',
    },
    referenceIds: CORE_REFERENCES,
    verificationStatus: 'verified-reference',
  },

  'thoracic-vertebrae': {
    id: 'thoracic-vertebrae',
    officialName: { en: 'Thoracic vertebrae (T1–T12 group)' },
    latinName: 'Vertebrae thoracicae',
    commonName: { en: 'Upper and mid-back vertebrae (grouped mesh)' },
    region: 'vertebral-column',
    locationSummary: {
      en: 'Posterior midline of the thorax between C7 and L1.',
    },
    classification: 'bone-group',
    isCompositeGroup: true,
    description: {
      en: 'Composite mesh representing the twelve thoracic vertebrae (T1–T12). They feature heart-shaped vertebral bodies, long downward-sloping spinous processes, and costal facets for articulation with the ribs.',
    },
    mainFunctions: {
      en: [
        'Form the posterior wall of the thoracic cage.',
        'Protect the thoracic spinal cord.',
        'Articulate with all twelve pairs of ribs.',
      ],
    },
    articulations: {
      en: [
        'C7 superiorly and L1 inferiorly',
        'Heads and tubercles of the ribs (costovertebral and costotransverse joints)',
      ],
    },
    clinicalRelevance: {
      en: 'Osteoporotic vertebral compression fractures frequently occur in the mid-to-lower thoracic spine, leading to exaggerated thoracic kyphosis.',
    },
    referenceIds: CORE_REFERENCES,
    verificationStatus: 'verified-reference',
  },

  'lumbar-vertebrae': {
    id: 'lumbar-vertebrae',
    officialName: { en: 'Lumbar vertebrae (L1–L5 group)' },
    latinName: 'Vertebrae lumbales',
    commonName: { en: 'Lower back vertebrae (grouped mesh)' },
    region: 'vertebral-column',
    locationSummary: {
      en: 'Lower back region of the vertebral column between T12 and the sacrum.',
    },
    classification: 'bone-group',
    isCompositeGroup: true,
    description: {
      en: 'Composite mesh representing the five lumbar vertebrae (L1–L5). They possess large, kidney-shaped bodies and thick, blunt spinous processes adapted to carry the weight of the upper body.',
    },
    mainFunctions: {
      en: [
        'Bear and transmit the axial weight of the trunk and upper limbs to the pelvis.',
        'Protect the cauda equina within the lumbar vertebral canal.',
        'Allow sagittal flexion and extension while limiting axial rotation.',
      ],
    },
    articulations: {
      en: [
        'T12 vertebra superiorly',
        'Sacrum inferiorly at the lumbosacral (L5–S1) joint',
      ],
    },
    clinicalRelevance: {
      en: 'Lumbar puncture is safely performed at the L3/L4 or L4/L5 interspace below the conus medullaris; L4–L5 and L5–S1 are the most common sites of intervertebral disc herniation causing sciatica.',
    },
    referenceIds: CORE_REFERENCES,
    verificationStatus: 'verified-reference',
  },

  sacrum: {
    id: 'sacrum',
    officialName: { en: 'Sacrum' },
    latinName: 'Os sacrum',
    commonName: { en: 'Sacral bone' },
    region: 'vertebral-column',
    locationSummary: {
      en: 'Posterior midline of the pelvis, wedged between the left and right hip bones inferior to L5.',
    },
    classification: 'irregular-bone',
    isCompositeGroup: false,
    description: {
      en: 'A large, triangular curved bone formed by the fusion of five sacral vertebrae (S1–S5) in adulthood. It forms the posterior wall of the pelvic cavity and contains anterior and posterior sacral foramina.',
    },
    mainFunctions: {
      en: [
        'Transfers axial load from the vertebral column to the pelvic girdle via the sacroiliac joints.',
        'Protects the sacral nerve roots and forms the posterior pelvic wall.',
      ],
    },
    articulations: {
      en: [
        'Fifth lumbar vertebra (L5) superiorly',
        'Left and right hip bones (sacroiliac joints)',
        'Coccyx inferiorly (sacrococcygeal joint)',
      ],
    },
    clinicalRelevance: {
      en: 'The sacral hiatus is the anatomical entry point for caudal epidural anesthesia; sacroiliac joint inflammation (sacroiliitis) is a classic cause of inflammatory low back pain.',
    },
    referenceIds: CORE_REFERENCES,
    verificationStatus: 'verified-reference',
  },

  sternum: {
    id: 'sternum',
    officialName: { en: 'Sternum' },
    latinName: 'Sternum',
    commonName: { en: 'Breastbone' },
    region: 'thoracic-cage',
    locationSummary: {
      en: 'Anterior midline of the thoracic cage.',
    },
    classification: 'flat-bone',
    isCompositeGroup: false,
    description: {
      en: 'An elongated, dagger-shaped flat bone consisting of three parts: the superior manubrium, the central body (gladiolus), and the inferior xiphoid process.',
    },
    mainFunctions: {
      en: [
        'Protects the heart, great vessels, and anterior mediastinum.',
        'Anchors the anterior thoracic cage via costal cartilages and connects the upper limb skeleton via the clavicles.',
      ],
    },
    articulations: {
      en: [
        'Left and right clavicles (sternoclavicular joints)',
        'Costal cartilages of ribs 1–7 (sternocostal joints)',
      ],
    },
    clinicalRelevance: {
      en: 'The sternal angle (angle of Louis) marks the level of the second costal cartilage and T4/T5 intervertebral disc; median sternotomy provides surgical access to the heart, and proper CPR hand placement targets the lower half of the sternal body.',
    },
    referenceIds: CORE_REFERENCES,
    verificationStatus: 'verified-reference',
  },

  ribs: {
    id: 'ribs',
    officialName: { en: 'Ribs (thoracic rib set)' },
    latinName: 'Costae',
    commonName: { en: 'Rib cage bones (grouped mesh)' },
    region: 'thoracic-cage',
    locationSummary: {
      en: 'Lateral, posterior, and anterior walls of the thoracic cage (12 pairs total: ribs 1–7 true, 8–10 false, 11–12 floating).',
    },
    classification: 'bone-group',
    isCompositeGroup: true,
    description: {
      en: 'Composite mesh grouping the curved flat ribs on one side of the thoracic cage. Each rib articulates posteriorly with the thoracic vertebrae and extends anteriorly toward the costal cartilages (ribs 1–10) or ends freely in the abdominal wall musculature (ribs 11–12).',
    },
    mainFunctions: {
      en: [
        'Protect the lungs, heart, liver, and spleen.',
        'Expand and contract the thoracic cavity during inspiration and expiration.',
        'Provide attachment for intercostal, pectoral, and abdominal muscles.',
      ],
    },
    articulations: {
      en: [
        'Thoracic vertebrae posteriorly (costovertebral and costotransverse joints)',
        'Costal cartilages anteriorly (costochondral junctions, ribs 1–10)',
      ],
    },
    clinicalRelevance: {
      en: 'Rib fractures (most commonly ribs 4–9) can lacerate the pleura or lung causing pneumothorax or hemothorax; the neurovascular bundle runs in the costal groove along the inferior border, so chest tubes are inserted above the superior rib border.',
    },
    referenceIds: CORE_REFERENCES,
    verificationStatus: 'verified-reference',
  },

  clavicle: {
    id: 'clavicle',
    officialName: { en: 'Clavicle' },
    latinName: 'Clavicula',
    commonName: { en: 'Collarbone' },
    region: 'pectoral-girdle',
    locationSummary: {
      en: 'Horizontal subcutaneous bone across the anterior superior thorax, linking the sternum to the scapula.',
    },
    classification: 'long-bone',
    isCompositeGroup: false,
    description: {
      en: 'An S-shaped slender long bone serving as the only direct bony strut between the upper limb (appendicular skeleton) and the trunk (axial skeleton).',
    },
    mainFunctions: {
      en: [
        'Holds the shoulder joint laterally away from the thorax to maximize upper limb range of motion.',
        'Transmits mechanical forces from the upper limb to the axial skeleton.',
        'Protects the underlying subclavian vessels and brachial plexus.',
      ],
    },
    articulations: {
      en: [
        'Manubrium of the sternum medially (sternoclavicular joint)',
        'Acromion of the scapula laterally (acromioclavicular joint)',
      ],
    },
    clinicalRelevance: {
      en: 'One of the most frequently fractured bones in the body, typically at the junction of its middle and lateral thirds following a fall onto the shoulder or outstretched hand.',
    },
    referenceIds: CORE_REFERENCES,
    verificationStatus: 'verified-reference',
  },

  scapula: {
    id: 'scapula',
    officialName: { en: 'Scapula' },
    latinName: 'Scapula',
    commonName: { en: 'Shoulder blade' },
    region: 'pectoral-girdle',
    locationSummary: {
      en: 'Posterolateral aspect of the upper thoracic cage, overlying ribs 2–7.',
    },
    classification: 'flat-bone',
    isCompositeGroup: false,
    description: {
      en: 'A large, flat triangular bone featuring the posterior scapular spine terminating in the acromion, the anterior coracoid process, and the lateral glenoid cavity.',
    },
    mainFunctions: {
      en: [
        'Forms the glenoid socket of the glenohumeral (shoulder) joint.',
        'Provides broad attachment sites for the rotator cuff and periscapular muscles.',
        'Glides across the posterior rib cage to increase shoulder elevation.',
      ],
    },
    articulations: {
      en: [
        'Head of the humerus (glenohumeral joint)',
        'Lateral end of the clavicle (acromioclavicular joint)',
      ],
    },
    clinicalRelevance: {
      en: 'Injury to the long thoracic nerve paralyzes the serratus anterior muscle, causing medial winging of the scapula when pushing against resistance.',
    },
    referenceIds: CORE_REFERENCES,
    verificationStatus: 'verified-reference',
  },

  humerus: {
    id: 'humerus',
    officialName: { en: 'Humerus' },
    latinName: 'Humerus',
    commonName: { en: 'Upper arm bone' },
    region: 'upper-limb',
    locationSummary: {
      en: 'Brachium (upper arm), extending from the shoulder joint to the elbow joint.',
    },
    classification: 'long-bone',
    isCompositeGroup: false,
    description: {
      en: 'The single long bone of the upper arm. Proximally it bears the humeral head and greater/lesser tubercles; distally it widens into medial and lateral epicondyles, the trochlea, and the capitulum.',
    },
    mainFunctions: {
      en: [
        'Forms the structural lever of the upper arm connecting shoulder and elbow.',
        'Provides attachment for rotator cuff, deltoid, pectoralis major, and forearm muscles.',
      ],
    },
    articulations: {
      en: [
        'Glenoid cavity of the scapula (glenohumeral joint)',
        'Ulna (humeroulnar joint) and radius (humeroradial joint)',
      ],
    },
    clinicalRelevance: {
      en: 'Different fracture levels risk distinct nerves: surgical neck fractures endanger the axillary nerve, midshaft fractures risk the radial nerve in the radial groove (wrist drop), and medial epicondyle fractures risk the ulnar nerve.',
    },
    referenceIds: CORE_REFERENCES,
    verificationStatus: 'verified-reference',
  },

  radius: {
    id: 'radius',
    officialName: { en: 'Radius' },
    latinName: 'Radius',
    commonName: { en: 'Lateral forearm bone' },
    region: 'upper-limb',
    locationSummary: {
      en: 'Lateral (thumb-side) aspect of the forearm in anatomical position.',
    },
    classification: 'long-bone',
    isCompositeGroup: false,
    description: {
      en: 'The lateral long bone of the forearm, narrower proximally at its disc-shaped radial head and broader distally where it forms the primary bony articulation of the wrist.',
    },
    mainFunctions: {
      en: [
        'Rotates over the ulna to execute forearm pronation and supination.',
        'Transmits axial forces from the hand and wrist proximally across the interosseous membrane.',
      ],
    },
    articulations: {
      en: [
        'Capitulum of the humerus (humeroradial joint)',
        'Ulna (proximal and distal radioulnar joints)',
        'Scaphoid and lunate carpal bones (radiocarpal/wrist joint)',
      ],
    },
    clinicalRelevance: {
      en: 'Distal radius fracture with dorsal angulation (Colles fracture) is a classic injury after falling onto an outstretched hand (FOOSH), particularly in patients with osteoporosis.',
    },
    referenceIds: CORE_REFERENCES,
    verificationStatus: 'verified-reference',
  },

  ulna: {
    id: 'ulna',
    officialName: { en: 'Ulna' },
    latinName: 'Ulna',
    commonName: { en: 'Medial forearm bone' },
    region: 'upper-limb',
    locationSummary: {
      en: 'Medial (little-finger side) aspect of the forearm in anatomical position.',
    },
    classification: 'long-bone',
    isCompositeGroup: false,
    description: {
      en: 'The medial stabilizing long bone of the forearm. Proximally it forms the olecranon and trochlear notch that interlock tightly with the humeral trochlea; distally it narrows to the ulnar head and styloid process.',
    },
    mainFunctions: {
      en: [
        'Forms the primary hinge articulation of the elbow joint with the humerus.',
        'Acts as the stable medial axis around which the radius pivots during pronation and supination.',
      ],
    },
    articulations: {
      en: [
        'Trochlea of the humerus (humeroulnar joint)',
        'Radius (proximal and distal radioulnar joints)',
      ],
    },
    clinicalRelevance: {
      en: 'Direct trauma to the raised forearm can cause an isolated ulnar shaft fracture ("nightstick fracture"); proximal ulnar fracture with radial head dislocation constitutes a Monteggia fracture-dislocation.',
    },
    referenceIds: CORE_REFERENCES,
    verificationStatus: 'verified-reference',
  },

  'hip-bone': {
    id: 'hip-bone',
    officialName: { en: 'Hip bone (os coxae)' },
    latinName: 'Os coxae',
    commonName: { en: 'Pelvic bone / innominate bone' },
    region: 'pelvic-girdle',
    locationSummary: {
      en: 'Lateral and anterior walls of the pelvic girdle, paired left and right.',
    },
    classification: 'irregular-bone',
    isCompositeGroup: false,
    description: {
      en: 'A large irregular bone formed by the fusion of three developmental bones—the ilium, ischium, and pubis—which converge at the deep cup-shaped acetabulum.',
    },
    mainFunctions: {
      en: [
        'Transfers body weight from the sacrum to the femora during standing and walking.',
        'Forms the acetabular socket of the hip joint.',
        'Protects pelvic viscera and anchors trunk, gluteal, and thigh musculature.',
      ],
    },
    articulations: {
      en: [
        'Sacrum posteriorly (sacroiliac joint)',
        'Contralateral hip bone anteriorly (pubic symphysis)',
        'Head of the femur laterally (coxofemoral/hip joint)',
      ],
    },
    clinicalRelevance: {
      en: 'High-energy pelvic ring fractures can cause life-threatening retroperitoneal hemorrhage; the iliac crest is a standard site for bone marrow aspiration and biopsy.',
    },
    referenceIds: CORE_REFERENCES,
    verificationStatus: 'verified-reference',
  },

  femur: {
    id: 'femur',
    officialName: { en: 'Femur' },
    latinName: 'Femur',
    commonName: { en: 'Thigh bone' },
    region: 'lower-limb',
    locationSummary: {
      en: 'Thigh region of the lower limb, extending from the hip joint (acetabulum) to the knee joint.',
    },
    classification: 'long-bone',
    isCompositeGroup: false,
    description: {
      en: 'The longest, heaviest, and strongest bone in the human body. Its proximal end includes the spherical head, femoral neck, and greater/lesser trochanters; its distal end expands into medial and lateral condyles.',
    },
    mainFunctions: {
      en: [
        'Supports body weight and transmits ground reaction forces during standing and locomotion.',
        'Forms the primary weight-bearing lever of the lower limb.',
        'Provides attachment for the gluteal, quadriceps, hamstring, and adductor muscles.',
      ],
    },
    articulations: {
      en: [
        'Acetabulum of the hip bone (hip joint)',
        'Tibia (tibiofemoral/knee joint)',
        'Patella (patellofemoral joint)',
      ],
    },
    clinicalRelevance: {
      en: 'Femoral neck fractures in older adults risk disrupting the retinacular arteries supplying the femoral head, potentially leading to avascular necrosis; femoral shaft fractures can cause significant blood loss into the thigh compartment.',
    },
    referenceIds: CORE_REFERENCES,
    verificationStatus: 'verified-reference',
  },

  patella: {
    id: 'patella',
    officialName: { en: 'Patella' },
    latinName: 'Patella',
    commonName: { en: 'Kneecap' },
    region: 'lower-limb',
    locationSummary: {
      en: 'Anterior to the distal femur at the knee joint, embedded within the quadriceps femoris tendon.',
    },
    classification: 'sesamoid-bone',
    isCompositeGroup: false,
    description: {
      en: 'The largest sesamoid bone in the human body, roughly triangular with a broad superior base and an inferior apex attached to the patellar ligament.',
    },
    mainFunctions: {
      en: [
        'Increases the mechanical leverage of the quadriceps femoris during knee extension.',
        'Protects the anterior articular surfaces of the knee joint.',
      ],
    },
    articulations: {
      en: ['Patellar surface (trochlear groove) of the distal femur'],
    },
    clinicalRelevance: {
      en: 'Lateral patellar dislocation and patellofemoral pain syndrome are common clinical knee presentations; transverse patellar fractures can disrupt the extensor mechanism.',
    },
    referenceIds: CORE_REFERENCES,
    verificationStatus: 'verified-reference',
  },

  tibia: {
    id: 'tibia',
    officialName: { en: 'Tibia' },
    latinName: 'Tibia',
    commonName: { en: 'Shinbone' },
    region: 'lower-limb',
    locationSummary: {
      en: 'Anteromedial aspect of the leg between the knee and ankle joints.',
    },
    classification: 'long-bone',
    isCompositeGroup: false,
    description: {
      en: 'The second largest bone in the body and the primary weight-bearing bone of the lower leg. Proximally it forms the tibial plateau (medial and lateral condyles); distally it forms the medial malleolus of the ankle.',
    },
    mainFunctions: {
      en: [
        'Bears the vast majority of axial weight transmitted from the femur to the foot.',
        'Provides attachment for the patellar ligament (tibial tuberosity) and leg muscles.',
      ],
    },
    articulations: {
      en: [
        'Femoral condyles (knee joint)',
        'Fibula (proximal and distal tibiofibular joints)',
        'Talus (talocrural/ankle joint)',
      ],
    },
    clinicalRelevance: {
      en: 'Because the anteromedial tibial shaft lies directly beneath skin, tibial shaft fractures are frequently open fractures and carry high risk of acute compartment syndrome.',
    },
    referenceIds: CORE_REFERENCES,
    verificationStatus: 'verified-reference',
  },

  fibula: {
    id: 'fibula',
    officialName: { en: 'Fibula' },
    latinName: 'Fibula',
    commonName: { en: 'Calf bone (lateral leg bone)' },
    region: 'lower-limb',
    locationSummary: {
      en: 'Posterolateral aspect of the lower leg, running parallel to the tibia.',
    },
    classification: 'long-bone',
    isCompositeGroup: false,
    description: {
      en: 'A slender lateral long bone of the leg that does not participate in the knee joint and carries minimal direct axial load, terminating distally as the lateral malleolus.',
    },
    mainFunctions: {
      en: [
        'Stabilizes the lateral side of the ankle mortise via the lateral malleolus.',
        'Provides extensive attachment area for muscles of the lateral, anterior, and posterior leg compartments.',
      ],
    },
    articulations: {
      en: [
        'Tibia (proximal and distal tibiofibular joints)',
        'Talus laterally (talocrural/ankle joint)',
      ],
    },
    clinicalRelevance: {
      en: 'The common fibular (peroneal) nerve winds superficially around the fibular neck; fractures or compression here cause foot drop and loss of lateral/dorsal foot sensation.',
    },
    referenceIds: CORE_REFERENCES,
    verificationStatus: 'verified-reference',
  },

  talus: {
    id: 'talus',
    officialName: { en: 'Talus' },
    latinName: 'Talus',
    commonName: { en: 'Ankle bone' },
    region: 'lower-limb',
    locationSummary: {
      en: 'Superior-most tarsal bone of the hindfoot, situated between the tibial/fibular mortise above and the calcaneus below.',
    },
    classification: 'short-bone',
    isCompositeGroup: false,
    description: {
      en: 'The second largest tarsal bone, largely covered by articular cartilage and uniquely lacking any muscular attachments. It transmits body weight from the tibia downward to the calcaneus and anteriorly to the forefoot.',
    },
    mainFunctions: {
      en: [
        'Forms the hinge of the talocrural (ankle) joint for dorsiflexion and plantarflexion.',
        'Distributes axial load from the leg across the arches of the foot.',
      ],
    },
    articulations: {
      en: [
        'Tibia and fibula (talocrural/ankle joint)',
        'Calcaneus (subtalar joint)',
        'Navicular bone (talonavicular joint)',
      ],
    },
    clinicalRelevance: {
      en: 'Because the talus has a retrograde vascular supply and extensive cartilage coverage, displaced talar neck fractures carry a high risk of avascular necrosis.',
    },
    referenceIds: CORE_REFERENCES,
    verificationStatus: 'verified-reference',
  },

  calcaneus: {
    id: 'calcaneus',
    officialName: { en: 'Calcaneus' },
    latinName: 'Calcaneus',
    commonName: { en: 'Heel bone' },
    region: 'lower-limb',
    locationSummary: {
      en: 'Inferior posterior hindfoot, forming the prominence of the heel.',
    },
    classification: 'short-bone',
    isCompositeGroup: false,
    description: {
      en: 'The largest and strongest tarsal bone. Its posterior tuberosity receives the calcaneal (Achilles) tendon and bears initial ground impact during heel strike.',
    },
    mainFunctions: {
      en: [
        'Supports body weight during heel strike and standing.',
        'Serves as the posterior lever arm for the gastrocnemius and soleus via the Achilles tendon.',
        'Forms the posterior pillar of the longitudinal arches of the foot.',
      ],
    },
    articulations: {
      en: [
        'Talus superiorly (subtalar joint)',
        'Cuboid bone anteriorly (calcaneocuboid joint)',
      ],
    },
    clinicalRelevance: {
      en: 'Falls from a height onto the heels classically cause intra-articular calcaneal fractures ("lover fracture"), which may coincide with lumbar vertebral compression fractures.',
    },
    referenceIds: CORE_REFERENCES,
    verificationStatus: 'verified-reference',
  },
} as const;
