import type { MuscularGlbMeshMappingEntry } from '../types';
import { MUSCULAR_METADATA_RECORDS } from './muscularMetadata';

/**
 * Five non-selectable contextual meshes bundled in `muscular.glb`
 * (supporting skeleton, head/hand/foot neutral surface, and fascia context).
 */
export const MUSCULAR_CONTEXT_MESH_NAMES: readonly string[] = [
  'context-atlas-c1',
  'context-body-of-sternum',
  'context-extensor-digitorum-longus-l',
  'context-iliotibial-tract-l',
  'context-surface-head',
] as const;

export const MUSCULAR_CONTEXT_MESH_SET: ReadonlySet<string> = new Set(
  MUSCULAR_CONTEXT_MESH_NAMES,
);

type RawMuscularSpec = Omit<MuscularGlbMeshMappingEntry, 'metadataId'>;

/**
 * Exhaustive 1-to-1 mapping of all 126 selectable muscle meshes in
 * `frontend/public/models/muscular.glb` (63 paired anatomical regions × Left/Right),
 * preserving exact Z-Anatomy source names and Meshopt GLB node identifiers.
 */
const RAW_MUSCULAR_MESH_SPECS: readonly RawMuscularSpec[] = [
  {
    "glbMeshName": "region-clavicular-head-of-pectoralis-major-mu-4ddf4239",
    "manifestId": "clavicular-head-of-pectoralis-major-muscle-left",
    "regionKey": "clavicular-head-of-pectoralis-major-muscle",
    "sourceName": "Clavicular head of pectoralis major muscle.l",
    "label": "Clavicular head of pectoralis major muscle",
    "laterality": "left",
    "region": "thorax",
    "muscleGroup": "chest",
    "aspect": "anterior",
    "layerDepth": "superficial",
    "focusDirection": [
      0,
      0.06,
      1
    ]
  },
  {
    "glbMeshName": "region-clavicular-head-of-pectoralis-major-mu-043eef59",
    "manifestId": "clavicular-head-of-pectoralis-major-muscle-right",
    "regionKey": "clavicular-head-of-pectoralis-major-muscle",
    "sourceName": "Clavicular head of pectoralis major muscle.r",
    "label": "Clavicular head of pectoralis major muscle",
    "laterality": "right",
    "region": "thorax",
    "muscleGroup": "chest",
    "aspect": "anterior",
    "layerDepth": "superficial",
    "focusDirection": [
      0,
      0.06,
      1
    ]
  },
  {
    "glbMeshName": "region-sternocostal-head-of-pectoralis-major--2efacf88",
    "manifestId": "sternocostal-head-of-pectoralis-major-muscle-left",
    "regionKey": "sternocostal-head-of-pectoralis-major-muscle",
    "sourceName": "Sternocostal head of pectoralis major muscle.l",
    "label": "Sternocostal head of pectoralis major muscle",
    "laterality": "left",
    "region": "thorax",
    "muscleGroup": "chest",
    "aspect": "anterior",
    "layerDepth": "superficial",
    "focusDirection": [
      0,
      0.06,
      1
    ]
  },
  {
    "glbMeshName": "region-sternocostal-head-of-pectoralis-major--258b60d7",
    "manifestId": "sternocostal-head-of-pectoralis-major-muscle-right",
    "regionKey": "sternocostal-head-of-pectoralis-major-muscle",
    "sourceName": "Sternocostal head of pectoralis major muscle.r",
    "label": "Sternocostal head of pectoralis major muscle",
    "laterality": "right",
    "region": "thorax",
    "muscleGroup": "chest",
    "aspect": "anterior",
    "layerDepth": "superficial",
    "focusDirection": [
      0,
      0.06,
      1
    ]
  },
  {
    "glbMeshName": "region-abdominal-part-of-pectoralis-major-mus-1b6d57f3",
    "manifestId": "abdominal-part-of-pectoralis-major-muscle-left",
    "regionKey": "abdominal-part-of-pectoralis-major-muscle",
    "sourceName": "(Abdominal part of pectoralis major muscle).l",
    "label": "Abdominal part of pectoralis major muscle",
    "laterality": "left",
    "region": "thorax",
    "muscleGroup": "chest",
    "aspect": "anterior",
    "layerDepth": "superficial",
    "focusDirection": [
      0,
      0.06,
      1
    ]
  },
  {
    "glbMeshName": "region-abdominal-part-of-pectoralis-major-mus-4e0dd697",
    "manifestId": "abdominal-part-of-pectoralis-major-muscle-right",
    "regionKey": "abdominal-part-of-pectoralis-major-muscle",
    "sourceName": "(Abdominal part of pectoralis major muscle).r",
    "label": "Abdominal part of pectoralis major muscle",
    "laterality": "right",
    "region": "thorax",
    "muscleGroup": "chest",
    "aspect": "anterior",
    "layerDepth": "superficial",
    "focusDirection": [
      0,
      0.06,
      1
    ]
  },
  {
    "glbMeshName": "region-anterior-deltoid-left-5bb3873d",
    "manifestId": "anterior-deltoid-left",
    "regionKey": "anterior-deltoid",
    "sourceName": "Clavicular part of deltoid muscle.l",
    "label": "Anterior deltoid",
    "laterality": "left",
    "region": "shoulder",
    "muscleGroup": "front-shoulders",
    "aspect": "anterior",
    "layerDepth": "superficial",
    "focusDirection": [
      0.42,
      0.06,
      1
    ]
  },
  {
    "glbMeshName": "region-anterior-deltoid-right-c5f1a2a4",
    "manifestId": "anterior-deltoid-right",
    "regionKey": "anterior-deltoid",
    "sourceName": "Clavicular part of deltoid muscle.r",
    "label": "Anterior deltoid",
    "laterality": "right",
    "region": "shoulder",
    "muscleGroup": "front-shoulders",
    "aspect": "anterior",
    "layerDepth": "superficial",
    "focusDirection": [
      -0.42,
      0.06,
      1
    ]
  },
  {
    "glbMeshName": "region-lateral-deltoid-left-97d42992",
    "manifestId": "lateral-deltoid-left",
    "regionKey": "lateral-deltoid",
    "sourceName": "Acromial part of deltoid muscle.l",
    "label": "Lateral deltoid",
    "laterality": "left",
    "region": "shoulder",
    "muscleGroup": "front-shoulders",
    "aspect": "lateral",
    "layerDepth": "superficial",
    "focusDirection": [
      0.42,
      0.06,
      1
    ]
  },
  {
    "glbMeshName": "region-lateral-deltoid-right-7f821f87",
    "manifestId": "lateral-deltoid-right",
    "regionKey": "lateral-deltoid",
    "sourceName": "Acromial part of deltoid muscle.r",
    "label": "Lateral deltoid",
    "laterality": "right",
    "region": "shoulder",
    "muscleGroup": "front-shoulders",
    "aspect": "lateral",
    "layerDepth": "superficial",
    "focusDirection": [
      -0.42,
      0.06,
      1
    ]
  },
  {
    "glbMeshName": "region-posterior-deltoid-left-8f30444d",
    "manifestId": "posterior-deltoid-left",
    "regionKey": "posterior-deltoid",
    "sourceName": "Scapular spinal part of deltoid muscle.l",
    "label": "Posterior deltoid",
    "laterality": "left",
    "region": "shoulder",
    "muscleGroup": "rear-shoulders",
    "aspect": "posterior",
    "layerDepth": "superficial",
    "focusDirection": [
      0.42,
      0.06,
      -1
    ]
  },
  {
    "glbMeshName": "region-posterior-deltoid-right-636724e1",
    "manifestId": "posterior-deltoid-right",
    "regionKey": "posterior-deltoid",
    "sourceName": "Scapular spinal part of deltoid muscle.r",
    "label": "Posterior deltoid",
    "laterality": "right",
    "region": "shoulder",
    "muscleGroup": "rear-shoulders",
    "aspect": "posterior",
    "layerDepth": "superficial",
    "focusDirection": [
      -0.42,
      0.06,
      -1
    ]
  },
  {
    "glbMeshName": "region-infraspinatus-muscle-left-8648baa3",
    "manifestId": "infraspinatus-muscle-left",
    "regionKey": "infraspinatus-muscle",
    "sourceName": "Infraspinatus muscle.l",
    "label": "Infraspinatus muscle",
    "laterality": "left",
    "region": "shoulder",
    "muscleGroup": "rear-shoulders",
    "aspect": "posterior",
    "layerDepth": "deep",
    "focusDirection": [
      0.42,
      0.06,
      -1
    ]
  },
  {
    "glbMeshName": "region-infraspinatus-muscle-right-5206a4a7",
    "manifestId": "infraspinatus-muscle-right",
    "regionKey": "infraspinatus-muscle",
    "sourceName": "Infraspinatus muscle.r",
    "label": "Infraspinatus muscle",
    "laterality": "right",
    "region": "shoulder",
    "muscleGroup": "rear-shoulders",
    "aspect": "posterior",
    "layerDepth": "deep",
    "focusDirection": [
      -0.42,
      0.06,
      -1
    ]
  },
  {
    "glbMeshName": "region-teres-major-muscle-left-981621f2",
    "manifestId": "teres-major-muscle-left",
    "regionKey": "teres-major-muscle",
    "sourceName": "Teres major muscle.l",
    "label": "Teres major muscle",
    "laterality": "left",
    "region": "shoulder",
    "muscleGroup": "rear-shoulders",
    "aspect": "posterior",
    "layerDepth": "superficial",
    "focusDirection": [
      0.42,
      0.06,
      -1
    ]
  },
  {
    "glbMeshName": "region-teres-major-muscle-right-d14e85b5",
    "manifestId": "teres-major-muscle-right",
    "regionKey": "teres-major-muscle",
    "sourceName": "Teres major muscle.r",
    "label": "Teres major muscle",
    "laterality": "right",
    "region": "shoulder",
    "muscleGroup": "rear-shoulders",
    "aspect": "posterior",
    "layerDepth": "superficial",
    "focusDirection": [
      -0.42,
      0.06,
      -1
    ]
  },
  {
    "glbMeshName": "region-teres-minor-muscle-left-9dade503",
    "manifestId": "teres-minor-muscle-left",
    "regionKey": "teres-minor-muscle",
    "sourceName": "Teres minor muscle.l",
    "label": "Teres minor muscle",
    "laterality": "left",
    "region": "shoulder",
    "muscleGroup": "rear-shoulders",
    "aspect": "posterior",
    "layerDepth": "deep",
    "focusDirection": [
      0.42,
      0.06,
      -1
    ]
  },
  {
    "glbMeshName": "region-teres-minor-muscle-right-e3eab924",
    "manifestId": "teres-minor-muscle-right",
    "regionKey": "teres-minor-muscle",
    "sourceName": "Teres minor muscle.r",
    "label": "Teres minor muscle",
    "laterality": "right",
    "region": "shoulder",
    "muscleGroup": "rear-shoulders",
    "aspect": "posterior",
    "layerDepth": "deep",
    "focusDirection": [
      -0.42,
      0.06,
      -1
    ]
  },
  {
    "glbMeshName": "region-supraspinatus-muscle-left-fa978064",
    "manifestId": "supraspinatus-muscle-left",
    "regionKey": "supraspinatus-muscle",
    "sourceName": "Supraspinatus muscle.l",
    "label": "Supraspinatus muscle",
    "laterality": "left",
    "region": "shoulder",
    "muscleGroup": "rear-shoulders",
    "aspect": "posterior",
    "layerDepth": "deep",
    "focusDirection": [
      0.42,
      0.06,
      -1
    ]
  },
  {
    "glbMeshName": "region-supraspinatus-muscle-right-a32e866b",
    "manifestId": "supraspinatus-muscle-right",
    "regionKey": "supraspinatus-muscle",
    "sourceName": "Supraspinatus muscle.r",
    "label": "Supraspinatus muscle",
    "laterality": "right",
    "region": "shoulder",
    "muscleGroup": "rear-shoulders",
    "aspect": "posterior",
    "layerDepth": "deep",
    "focusDirection": [
      -0.42,
      0.06,
      -1
    ]
  },
  {
    "glbMeshName": "region-long-head-of-biceps-brachii-left-2e5c1416",
    "manifestId": "long-head-of-biceps-brachii-left",
    "regionKey": "long-head-of-biceps-brachii",
    "sourceName": "Long head of biceps brachii.l",
    "label": "Long head of biceps brachii",
    "laterality": "left",
    "region": "arm",
    "muscleGroup": "biceps",
    "aspect": "anterior",
    "layerDepth": "superficial",
    "focusDirection": [
      0,
      0.06,
      1
    ]
  },
  {
    "glbMeshName": "region-long-head-of-biceps-brachii-right-78996728",
    "manifestId": "long-head-of-biceps-brachii-right",
    "regionKey": "long-head-of-biceps-brachii",
    "sourceName": "Long head of biceps brachii.r",
    "label": "Long head of biceps brachii",
    "laterality": "right",
    "region": "arm",
    "muscleGroup": "biceps",
    "aspect": "anterior",
    "layerDepth": "superficial",
    "focusDirection": [
      0,
      0.06,
      1
    ]
  },
  {
    "glbMeshName": "region-short-head-of-biceps-brachii-left-93d5bf22",
    "manifestId": "short-head-of-biceps-brachii-left",
    "regionKey": "short-head-of-biceps-brachii",
    "sourceName": "Short head of biceps brachii.l",
    "label": "Short head of biceps brachii",
    "laterality": "left",
    "region": "arm",
    "muscleGroup": "biceps",
    "aspect": "anterior",
    "layerDepth": "superficial",
    "focusDirection": [
      0,
      0.06,
      1
    ]
  },
  {
    "glbMeshName": "region-short-head-of-biceps-brachii-right-1fe1b0b5",
    "manifestId": "short-head-of-biceps-brachii-right",
    "regionKey": "short-head-of-biceps-brachii",
    "sourceName": "Short head of biceps brachii.r",
    "label": "Short head of biceps brachii",
    "laterality": "right",
    "region": "arm",
    "muscleGroup": "biceps",
    "aspect": "anterior",
    "layerDepth": "superficial",
    "focusDirection": [
      0,
      0.06,
      1
    ]
  },
  {
    "glbMeshName": "region-brachialis-muscle-left-243778c4",
    "manifestId": "brachialis-muscle-left",
    "regionKey": "brachialis-muscle",
    "sourceName": "Brachialis muscle.l",
    "label": "Brachialis muscle",
    "laterality": "left",
    "region": "arm",
    "muscleGroup": "biceps",
    "aspect": "anterior",
    "layerDepth": "deep",
    "focusDirection": [
      0,
      0.06,
      1
    ]
  },
  {
    "glbMeshName": "region-brachialis-muscle-right-a24cc6e0",
    "manifestId": "brachialis-muscle-right",
    "regionKey": "brachialis-muscle",
    "sourceName": "Brachialis muscle.r",
    "label": "Brachialis muscle",
    "laterality": "right",
    "region": "arm",
    "muscleGroup": "biceps",
    "aspect": "anterior",
    "layerDepth": "deep",
    "focusDirection": [
      0,
      0.06,
      1
    ]
  },
  {
    "glbMeshName": "region-long-head-of-triceps-brachii-left-fda9e46b",
    "manifestId": "long-head-of-triceps-brachii-left",
    "regionKey": "long-head-of-triceps-brachii",
    "sourceName": "Long head of triceps brachii.l",
    "label": "Long head of triceps brachii",
    "laterality": "left",
    "region": "arm",
    "muscleGroup": "triceps",
    "aspect": "posterior",
    "layerDepth": "superficial",
    "focusDirection": [
      0,
      0.06,
      -1
    ]
  },
  {
    "glbMeshName": "region-long-head-of-triceps-brachii-right-5e2039c3",
    "manifestId": "long-head-of-triceps-brachii-right",
    "regionKey": "long-head-of-triceps-brachii",
    "sourceName": "Long head of triceps brachii.r",
    "label": "Long head of triceps brachii",
    "laterality": "right",
    "region": "arm",
    "muscleGroup": "triceps",
    "aspect": "posterior",
    "layerDepth": "superficial",
    "focusDirection": [
      0,
      0.06,
      -1
    ]
  },
  {
    "glbMeshName": "region-lateral-head-of-triceps-brachii-left-aa84204d",
    "manifestId": "lateral-head-of-triceps-brachii-left",
    "regionKey": "lateral-head-of-triceps-brachii",
    "sourceName": "Lateral head of triceps brachii.l",
    "label": "Lateral head of triceps brachii",
    "laterality": "left",
    "region": "arm",
    "muscleGroup": "triceps",
    "aspect": "posterior",
    "layerDepth": "superficial",
    "focusDirection": [
      0,
      0.06,
      -1
    ]
  },
  {
    "glbMeshName": "region-lateral-head-of-triceps-brachii-right-2a1c414b",
    "manifestId": "lateral-head-of-triceps-brachii-right",
    "regionKey": "lateral-head-of-triceps-brachii",
    "sourceName": "Lateral head of triceps brachii.r",
    "label": "Lateral head of triceps brachii",
    "laterality": "right",
    "region": "arm",
    "muscleGroup": "triceps",
    "aspect": "posterior",
    "layerDepth": "superficial",
    "focusDirection": [
      0,
      0.06,
      -1
    ]
  },
  {
    "glbMeshName": "region-medial-head-of-triceps-brachii-left-f9b553ad",
    "manifestId": "medial-head-of-triceps-brachii-left",
    "regionKey": "medial-head-of-triceps-brachii",
    "sourceName": "Medial head of triceps brachii.l",
    "label": "Medial head of triceps brachii",
    "laterality": "left",
    "region": "arm",
    "muscleGroup": "triceps",
    "aspect": "posterior",
    "layerDepth": "deep",
    "focusDirection": [
      0,
      0.06,
      -1
    ]
  },
  {
    "glbMeshName": "region-medial-head-of-triceps-brachii-right-28d3a7b8",
    "manifestId": "medial-head-of-triceps-brachii-right",
    "regionKey": "medial-head-of-triceps-brachii",
    "sourceName": "Medial head of triceps brachii.r",
    "label": "Medial head of triceps brachii",
    "laterality": "right",
    "region": "arm",
    "muscleGroup": "triceps",
    "aspect": "posterior",
    "layerDepth": "deep",
    "focusDirection": [
      0,
      0.06,
      -1
    ]
  },
  {
    "glbMeshName": "region-brachioradialis-muscle-left-b773e59f",
    "manifestId": "brachioradialis-muscle-left",
    "regionKey": "brachioradialis-muscle",
    "sourceName": "Brachioradialis muscle.l",
    "label": "Brachioradialis muscle",
    "laterality": "left",
    "region": "forearm",
    "muscleGroup": "forearms",
    "aspect": "anterior",
    "layerDepth": "superficial",
    "focusDirection": [
      0.42,
      0.06,
      1
    ]
  },
  {
    "glbMeshName": "region-brachioradialis-muscle-right-db0cbc4e",
    "manifestId": "brachioradialis-muscle-right",
    "regionKey": "brachioradialis-muscle",
    "sourceName": "Brachioradialis muscle.r",
    "label": "Brachioradialis muscle",
    "laterality": "right",
    "region": "forearm",
    "muscleGroup": "forearms",
    "aspect": "anterior",
    "layerDepth": "superficial",
    "focusDirection": [
      -0.42,
      0.06,
      1
    ]
  },
  {
    "glbMeshName": "region-extensor-carpi-radialis-longus-left-43000c7f",
    "manifestId": "extensor-carpi-radialis-longus-left",
    "regionKey": "extensor-carpi-radialis-longus",
    "sourceName": "Extensor carpi radialis longus.l",
    "label": "Extensor carpi radialis longus",
    "laterality": "left",
    "region": "forearm",
    "muscleGroup": "forearms",
    "aspect": "posterior",
    "layerDepth": "superficial",
    "focusDirection": [
      0.42,
      0.06,
      1
    ]
  },
  {
    "glbMeshName": "region-extensor-carpi-radialis-longus-right-e9a6c65c",
    "manifestId": "extensor-carpi-radialis-longus-right",
    "regionKey": "extensor-carpi-radialis-longus",
    "sourceName": "Extensor carpi radialis longus.r",
    "label": "Extensor carpi radialis longus",
    "laterality": "right",
    "region": "forearm",
    "muscleGroup": "forearms",
    "aspect": "posterior",
    "layerDepth": "superficial",
    "focusDirection": [
      -0.42,
      0.06,
      1
    ]
  },
  {
    "glbMeshName": "region-extensor-carpi-radialis-brevis-left-8ceb0d5b",
    "manifestId": "extensor-carpi-radialis-brevis-left",
    "regionKey": "extensor-carpi-radialis-brevis",
    "sourceName": "Extensor carpi radialis brevis.l",
    "label": "Extensor carpi radialis brevis",
    "laterality": "left",
    "region": "forearm",
    "muscleGroup": "forearms",
    "aspect": "posterior",
    "layerDepth": "superficial",
    "focusDirection": [
      0.42,
      0.06,
      1
    ]
  },
  {
    "glbMeshName": "region-extensor-carpi-radialis-brevis-right-809d32a7",
    "manifestId": "extensor-carpi-radialis-brevis-right",
    "regionKey": "extensor-carpi-radialis-brevis",
    "sourceName": "Extensor carpi radialis brevis.r",
    "label": "Extensor carpi radialis brevis",
    "laterality": "right",
    "region": "forearm",
    "muscleGroup": "forearms",
    "aspect": "posterior",
    "layerDepth": "superficial",
    "focusDirection": [
      -0.42,
      0.06,
      1
    ]
  },
  {
    "glbMeshName": "region-extensor-digitorum-left-3cca9bff",
    "manifestId": "extensor-digitorum-left",
    "regionKey": "extensor-digitorum",
    "sourceName": "Extensor digitorum.l",
    "label": "Extensor digitorum",
    "laterality": "left",
    "region": "forearm",
    "muscleGroup": "forearms",
    "aspect": "posterior",
    "layerDepth": "superficial",
    "focusDirection": [
      0.42,
      0.06,
      1
    ]
  },
  {
    "glbMeshName": "region-extensor-digitorum-right-b2281155",
    "manifestId": "extensor-digitorum-right",
    "regionKey": "extensor-digitorum",
    "sourceName": "Extensor digitorum.r",
    "label": "Extensor digitorum",
    "laterality": "right",
    "region": "forearm",
    "muscleGroup": "forearms",
    "aspect": "posterior",
    "layerDepth": "superficial",
    "focusDirection": [
      -0.42,
      0.06,
      1
    ]
  },
  {
    "glbMeshName": "region-extensor-digiti-minimi-left-60f00ec3",
    "manifestId": "extensor-digiti-minimi-left",
    "regionKey": "extensor-digiti-minimi",
    "sourceName": "Extensor digiti minimi.l",
    "label": "Extensor digiti minimi",
    "laterality": "left",
    "region": "forearm",
    "muscleGroup": "forearms",
    "aspect": "posterior",
    "layerDepth": "superficial",
    "focusDirection": [
      0.42,
      0.06,
      1
    ]
  },
  {
    "glbMeshName": "region-extensor-digiti-minimi-right-f01f9439",
    "manifestId": "extensor-digiti-minimi-right",
    "regionKey": "extensor-digiti-minimi",
    "sourceName": "Extensor digiti minimi.r",
    "label": "Extensor digiti minimi",
    "laterality": "right",
    "region": "forearm",
    "muscleGroup": "forearms",
    "aspect": "posterior",
    "layerDepth": "superficial",
    "focusDirection": [
      -0.42,
      0.06,
      1
    ]
  },
  {
    "glbMeshName": "region-humeral-head-of-extensor-carpi-ulnaris-5b2e5d4f",
    "manifestId": "humeral-head-of-extensor-carpi-ulnaris-left",
    "regionKey": "humeral-head-of-extensor-carpi-ulnaris",
    "sourceName": "Humeral head of extensor carpi ulnaris.l",
    "label": "Humeral head of extensor carpi ulnaris",
    "laterality": "left",
    "region": "forearm",
    "muscleGroup": "forearms",
    "aspect": "posterior",
    "layerDepth": "superficial",
    "focusDirection": [
      0.42,
      0.06,
      1
    ]
  },
  {
    "glbMeshName": "region-humeral-head-of-extensor-carpi-ulnaris-706a788e",
    "manifestId": "humeral-head-of-extensor-carpi-ulnaris-right",
    "regionKey": "humeral-head-of-extensor-carpi-ulnaris",
    "sourceName": "Humeral head of extensor carpi ulnaris.r",
    "label": "Humeral head of extensor carpi ulnaris",
    "laterality": "right",
    "region": "forearm",
    "muscleGroup": "forearms",
    "aspect": "posterior",
    "layerDepth": "superficial",
    "focusDirection": [
      -0.42,
      0.06,
      1
    ]
  },
  {
    "glbMeshName": "region-ulnar-head-of-extensor-carpi-ulnaris-l-92fafd4b",
    "manifestId": "ulnar-head-of-extensor-carpi-ulnaris-left",
    "regionKey": "ulnar-head-of-extensor-carpi-ulnaris",
    "sourceName": "Ulnar head of extensor carpi ulnaris.l",
    "label": "Ulnar head of extensor carpi ulnaris",
    "laterality": "left",
    "region": "forearm",
    "muscleGroup": "forearms",
    "aspect": "posterior",
    "layerDepth": "superficial",
    "focusDirection": [
      0.42,
      0.06,
      1
    ]
  },
  {
    "glbMeshName": "region-ulnar-head-of-extensor-carpi-ulnaris-r-24ca5fb8",
    "manifestId": "ulnar-head-of-extensor-carpi-ulnaris-right",
    "regionKey": "ulnar-head-of-extensor-carpi-ulnaris",
    "sourceName": "Ulnar head of extensor carpi ulnaris.r",
    "label": "Ulnar head of extensor carpi ulnaris",
    "laterality": "right",
    "region": "forearm",
    "muscleGroup": "forearms",
    "aspect": "posterior",
    "layerDepth": "superficial",
    "focusDirection": [
      -0.42,
      0.06,
      1
    ]
  },
  {
    "glbMeshName": "region-humeral-head-of-flexor-carpi-ulnaris-l-ac9ce685",
    "manifestId": "humeral-head-of-flexor-carpi-ulnaris-left",
    "regionKey": "humeral-head-of-flexor-carpi-ulnaris",
    "sourceName": "Humeral head of flexor carpi ulnaris.l",
    "label": "Humeral head of flexor carpi ulnaris",
    "laterality": "left",
    "region": "forearm",
    "muscleGroup": "forearms",
    "aspect": "anterior",
    "layerDepth": "superficial",
    "focusDirection": [
      0.42,
      0.06,
      1
    ]
  },
  {
    "glbMeshName": "region-humeral-head-of-flexor-carpi-ulnaris-r-903de789",
    "manifestId": "humeral-head-of-flexor-carpi-ulnaris-right",
    "regionKey": "humeral-head-of-flexor-carpi-ulnaris",
    "sourceName": "Humeral head of flexor carpi ulnaris.r",
    "label": "Humeral head of flexor carpi ulnaris",
    "laterality": "right",
    "region": "forearm",
    "muscleGroup": "forearms",
    "aspect": "anterior",
    "layerDepth": "superficial",
    "focusDirection": [
      -0.42,
      0.06,
      1
    ]
  },
  {
    "glbMeshName": "region-ulnar-head-of-flexor-carpi-ulnaris-lef-9a3f19f9",
    "manifestId": "ulnar-head-of-flexor-carpi-ulnaris-left",
    "regionKey": "ulnar-head-of-flexor-carpi-ulnaris",
    "sourceName": "Ulnar head of flexor carpi ulnaris.l",
    "label": "Ulnar head of flexor carpi ulnaris",
    "laterality": "left",
    "region": "forearm",
    "muscleGroup": "forearms",
    "aspect": "anterior",
    "layerDepth": "superficial",
    "focusDirection": [
      0.42,
      0.06,
      1
    ]
  },
  {
    "glbMeshName": "region-ulnar-head-of-flexor-carpi-ulnaris-rig-a79d5e40",
    "manifestId": "ulnar-head-of-flexor-carpi-ulnaris-right",
    "regionKey": "ulnar-head-of-flexor-carpi-ulnaris",
    "sourceName": "Ulnar head of flexor carpi ulnaris.r",
    "label": "Ulnar head of flexor carpi ulnaris",
    "laterality": "right",
    "region": "forearm",
    "muscleGroup": "forearms",
    "aspect": "anterior",
    "layerDepth": "superficial",
    "focusDirection": [
      -0.42,
      0.06,
      1
    ]
  },
  {
    "glbMeshName": "region-flexor-carpi-radialis-left-8e9106c1",
    "manifestId": "flexor-carpi-radialis-left",
    "regionKey": "flexor-carpi-radialis",
    "sourceName": "Flexor carpi radialis.l",
    "label": "Flexor carpi radialis",
    "laterality": "left",
    "region": "forearm",
    "muscleGroup": "forearms",
    "aspect": "anterior",
    "layerDepth": "superficial",
    "focusDirection": [
      0.42,
      0.06,
      1
    ]
  },
  {
    "glbMeshName": "region-flexor-carpi-radialis-right-c374935d",
    "manifestId": "flexor-carpi-radialis-right",
    "regionKey": "flexor-carpi-radialis",
    "sourceName": "Flexor carpi radialis.r",
    "label": "Flexor carpi radialis",
    "laterality": "right",
    "region": "forearm",
    "muscleGroup": "forearms",
    "aspect": "anterior",
    "layerDepth": "superficial",
    "focusDirection": [
      -0.42,
      0.06,
      1
    ]
  },
  {
    "glbMeshName": "region-palmaris-longus-muscle-left-70d4d631",
    "manifestId": "palmaris-longus-muscle-left",
    "regionKey": "palmaris-longus-muscle",
    "sourceName": "Palmaris longus muscle.l",
    "label": "Palmaris longus muscle",
    "laterality": "left",
    "region": "forearm",
    "muscleGroup": "forearms",
    "aspect": "anterior",
    "layerDepth": "superficial",
    "focusDirection": [
      0.42,
      0.06,
      1
    ]
  },
  {
    "glbMeshName": "region-palmaris-longus-muscle-right-63dc76fa",
    "manifestId": "palmaris-longus-muscle-right",
    "regionKey": "palmaris-longus-muscle",
    "sourceName": "Palmaris longus muscle.r",
    "label": "Palmaris longus muscle",
    "laterality": "right",
    "region": "forearm",
    "muscleGroup": "forearms",
    "aspect": "anterior",
    "layerDepth": "superficial",
    "focusDirection": [
      -0.42,
      0.06,
      1
    ]
  },
  {
    "glbMeshName": "region-superficial-head-of-pronator-teres-lef-10376306",
    "manifestId": "superficial-head-of-pronator-teres-left",
    "regionKey": "superficial-head-of-pronator-teres",
    "sourceName": "Superficial head of pronator teres.l",
    "label": "Superficial head of pronator teres",
    "laterality": "left",
    "region": "forearm",
    "muscleGroup": "forearms",
    "aspect": "anterior",
    "layerDepth": "superficial",
    "focusDirection": [
      0.42,
      0.06,
      1
    ]
  },
  {
    "glbMeshName": "region-superficial-head-of-pronator-teres-rig-3d6c5624",
    "manifestId": "superficial-head-of-pronator-teres-right",
    "regionKey": "superficial-head-of-pronator-teres",
    "sourceName": "Superficial head of pronator teres.r",
    "label": "Superficial head of pronator teres",
    "laterality": "right",
    "region": "forearm",
    "muscleGroup": "forearms",
    "aspect": "anterior",
    "layerDepth": "superficial",
    "focusDirection": [
      -0.42,
      0.06,
      1
    ]
  },
  {
    "glbMeshName": "region-humero-ulnar-head-of-flexor-digitorum--3ab95ebb",
    "manifestId": "humero-ulnar-head-of-flexor-digitorum-superficialis-left",
    "regionKey": "humero-ulnar-head-of-flexor-digitorum-superficialis",
    "sourceName": "Humero-ulnar head of flexor digitorum superficialis.l",
    "label": "Humero-ulnar head of flexor digitorum superficialis",
    "laterality": "left",
    "region": "forearm",
    "muscleGroup": "forearms",
    "aspect": "anterior",
    "layerDepth": "deep",
    "focusDirection": [
      0.42,
      0.06,
      1
    ]
  },
  {
    "glbMeshName": "region-humero-ulnar-head-of-flexor-digitorum--2c73119a",
    "manifestId": "humero-ulnar-head-of-flexor-digitorum-superficialis-right",
    "regionKey": "humero-ulnar-head-of-flexor-digitorum-superficialis",
    "sourceName": "Humero-ulnar head of flexor digitorum superficialis.r",
    "label": "Humero-ulnar head of flexor digitorum superficialis",
    "laterality": "right",
    "region": "forearm",
    "muscleGroup": "forearms",
    "aspect": "anterior",
    "layerDepth": "deep",
    "focusDirection": [
      -0.42,
      0.06,
      1
    ]
  },
  {
    "glbMeshName": "region-radial-head-of-flexor-digitorum-superf-e0640b95",
    "manifestId": "radial-head-of-flexor-digitorum-superficialis-left",
    "regionKey": "radial-head-of-flexor-digitorum-superficialis",
    "sourceName": "Radial head of flexor digitorum superficialis.l",
    "label": "Radial head of flexor digitorum superficialis",
    "laterality": "left",
    "region": "forearm",
    "muscleGroup": "forearms",
    "aspect": "anterior",
    "layerDepth": "deep",
    "focusDirection": [
      0.42,
      0.06,
      1
    ]
  },
  {
    "glbMeshName": "region-radial-head-of-flexor-digitorum-superf-30c17dcc",
    "manifestId": "radial-head-of-flexor-digitorum-superficialis-right",
    "regionKey": "radial-head-of-flexor-digitorum-superficialis",
    "sourceName": "Radial head of flexor digitorum superficialis.r",
    "label": "Radial head of flexor digitorum superficialis",
    "laterality": "right",
    "region": "forearm",
    "muscleGroup": "forearms",
    "aspect": "anterior",
    "layerDepth": "deep",
    "focusDirection": [
      -0.42,
      0.06,
      1
    ]
  },
  {
    "glbMeshName": "region-abductor-pollicis-longus-left-21e7ae25",
    "manifestId": "abductor-pollicis-longus-left",
    "regionKey": "abductor-pollicis-longus",
    "sourceName": "Abductor pollicis longus.l",
    "label": "Abductor pollicis longus",
    "laterality": "left",
    "region": "forearm",
    "muscleGroup": "forearms",
    "aspect": "posterior",
    "layerDepth": "deep",
    "focusDirection": [
      0.42,
      0.06,
      1
    ]
  },
  {
    "glbMeshName": "region-abductor-pollicis-longus-right-9197d263",
    "manifestId": "abductor-pollicis-longus-right",
    "regionKey": "abductor-pollicis-longus",
    "sourceName": "Abductor pollicis longus.r",
    "label": "Abductor pollicis longus",
    "laterality": "right",
    "region": "forearm",
    "muscleGroup": "forearms",
    "aspect": "posterior",
    "layerDepth": "deep",
    "focusDirection": [
      -0.42,
      0.06,
      1
    ]
  },
  {
    "glbMeshName": "region-extensor-pollicis-brevis-left-d389d583",
    "manifestId": "extensor-pollicis-brevis-left",
    "regionKey": "extensor-pollicis-brevis",
    "sourceName": "Extensor pollicis brevis.l",
    "label": "Extensor pollicis brevis",
    "laterality": "left",
    "region": "forearm",
    "muscleGroup": "forearms",
    "aspect": "posterior",
    "layerDepth": "deep",
    "focusDirection": [
      0.42,
      0.06,
      1
    ]
  },
  {
    "glbMeshName": "region-extensor-pollicis-brevis-right-65c95af7",
    "manifestId": "extensor-pollicis-brevis-right",
    "regionKey": "extensor-pollicis-brevis",
    "sourceName": "Extensor pollicis brevis.r",
    "label": "Extensor pollicis brevis",
    "laterality": "right",
    "region": "forearm",
    "muscleGroup": "forearms",
    "aspect": "posterior",
    "layerDepth": "deep",
    "focusDirection": [
      -0.42,
      0.06,
      1
    ]
  },
  {
    "glbMeshName": "region-extensor-pollicis-longus-left-93340632",
    "manifestId": "extensor-pollicis-longus-left",
    "regionKey": "extensor-pollicis-longus",
    "sourceName": "Extensor pollicis longus.l",
    "label": "Extensor pollicis longus",
    "laterality": "left",
    "region": "forearm",
    "muscleGroup": "forearms",
    "aspect": "posterior",
    "layerDepth": "deep",
    "focusDirection": [
      0.42,
      0.06,
      1
    ]
  },
  {
    "glbMeshName": "region-extensor-pollicis-longus-right-80e376f7",
    "manifestId": "extensor-pollicis-longus-right",
    "regionKey": "extensor-pollicis-longus",
    "sourceName": "Extensor pollicis longus.r",
    "label": "Extensor pollicis longus",
    "laterality": "right",
    "region": "forearm",
    "muscleGroup": "forearms",
    "aspect": "posterior",
    "layerDepth": "deep",
    "focusDirection": [
      -0.42,
      0.06,
      1
    ]
  },
  {
    "glbMeshName": "region-rectus-abdominis-muscle-left-ce324c8e",
    "manifestId": "rectus-abdominis-muscle-left",
    "regionKey": "rectus-abdominis-muscle",
    "sourceName": "Rectus abdominis muscle.l",
    "label": "Rectus abdominis muscle",
    "laterality": "left",
    "region": "abdomen",
    "muscleGroup": "abdominals",
    "aspect": "anterior",
    "layerDepth": "superficial",
    "focusDirection": [
      0,
      0.06,
      1
    ]
  },
  {
    "glbMeshName": "region-rectus-abdominis-muscle-right-42e5d36f",
    "manifestId": "rectus-abdominis-muscle-right",
    "regionKey": "rectus-abdominis-muscle",
    "sourceName": "Rectus abdominis muscle.r",
    "label": "Rectus abdominis muscle",
    "laterality": "right",
    "region": "abdomen",
    "muscleGroup": "abdominals",
    "aspect": "anterior",
    "layerDepth": "superficial",
    "focusDirection": [
      0,
      0.06,
      1
    ]
  },
  {
    "glbMeshName": "region-external-abdominal-oblique-muscle-left-dfcc30c2",
    "manifestId": "external-abdominal-oblique-muscle-left",
    "regionKey": "external-abdominal-oblique-muscle",
    "sourceName": "External abdominal oblique muscle.l",
    "label": "External abdominal oblique muscle",
    "laterality": "left",
    "region": "abdomen",
    "muscleGroup": "obliques",
    "aspect": "lateral",
    "layerDepth": "superficial",
    "focusDirection": [
      0.42,
      0.06,
      1
    ]
  },
  {
    "glbMeshName": "region-external-abdominal-oblique-muscle-righ-57af2c2a",
    "manifestId": "external-abdominal-oblique-muscle-right",
    "regionKey": "external-abdominal-oblique-muscle",
    "sourceName": "External abdominal oblique muscle.r",
    "label": "External abdominal oblique muscle",
    "laterality": "right",
    "region": "abdomen",
    "muscleGroup": "obliques",
    "aspect": "lateral",
    "layerDepth": "superficial",
    "focusDirection": [
      -0.42,
      0.06,
      1
    ]
  },
  {
    "glbMeshName": "region-upper-trapezius-descending-fibres-left-c3270e63",
    "manifestId": "upper-trapezius-descending-fibres-left",
    "regionKey": "upper-trapezius-descending-fibres",
    "sourceName": "Ascending part of trapezius muscle.l",
    "label": "Upper trapezius · descending fibres",
    "laterality": "left",
    "region": "back",
    "muscleGroup": "traps",
    "aspect": "posterior",
    "layerDepth": "superficial",
    "focusDirection": [
      0,
      0.06,
      -1
    ]
  },
  {
    "glbMeshName": "region-upper-trapezius-descending-fibres-righ-cfb15d3b",
    "manifestId": "upper-trapezius-descending-fibres-right",
    "regionKey": "upper-trapezius-descending-fibres",
    "sourceName": "Ascending part of trapezius muscle.r",
    "label": "Upper trapezius · descending fibres",
    "laterality": "right",
    "region": "back",
    "muscleGroup": "traps",
    "aspect": "posterior",
    "layerDepth": "superficial",
    "focusDirection": [
      0,
      0.06,
      -1
    ]
  },
  {
    "glbMeshName": "region-middle-trapezius-transverse-fibres-lef-b82922f5",
    "manifestId": "middle-trapezius-transverse-fibres-left",
    "regionKey": "middle-trapezius-transverse-fibres",
    "sourceName": "Transverse part of trapezius muscle.l",
    "label": "Middle trapezius · transverse fibres",
    "laterality": "left",
    "region": "back",
    "muscleGroup": "traps-middle",
    "aspect": "posterior",
    "layerDepth": "superficial",
    "focusDirection": [
      0,
      0.06,
      -1
    ]
  },
  {
    "glbMeshName": "region-middle-trapezius-transverse-fibres-rig-f31a5aab",
    "manifestId": "middle-trapezius-transverse-fibres-right",
    "regionKey": "middle-trapezius-transverse-fibres",
    "sourceName": "Transverse part of trapezius muscle.r",
    "label": "Middle trapezius · transverse fibres",
    "laterality": "right",
    "region": "back",
    "muscleGroup": "traps-middle",
    "aspect": "posterior",
    "layerDepth": "superficial",
    "focusDirection": [
      0,
      0.06,
      -1
    ]
  },
  {
    "glbMeshName": "region-lower-trapezius-ascending-fibres-left-5202af4a",
    "manifestId": "lower-trapezius-ascending-fibres-left",
    "regionKey": "lower-trapezius-ascending-fibres",
    "sourceName": "Descending part of trapezius muscle.l",
    "label": "Lower trapezius · ascending fibres",
    "laterality": "left",
    "region": "back",
    "muscleGroup": "traps-middle",
    "aspect": "posterior",
    "layerDepth": "superficial",
    "focusDirection": [
      0,
      0.06,
      -1
    ]
  },
  {
    "glbMeshName": "region-lower-trapezius-ascending-fibres-right-1f163cd7",
    "manifestId": "lower-trapezius-ascending-fibres-right",
    "regionKey": "lower-trapezius-ascending-fibres",
    "sourceName": "Descending part of trapezius muscle.r",
    "label": "Lower trapezius · ascending fibres",
    "laterality": "right",
    "region": "back",
    "muscleGroup": "traps-middle",
    "aspect": "posterior",
    "layerDepth": "superficial",
    "focusDirection": [
      0,
      0.06,
      -1
    ]
  },
  {
    "glbMeshName": "region-latissimus-dorsi-muscle-left-91802492",
    "manifestId": "latissimus-dorsi-muscle-left",
    "regionKey": "latissimus-dorsi-muscle",
    "sourceName": "Latissimus dorsi muscle.l",
    "label": "Latissimus dorsi muscle",
    "laterality": "left",
    "region": "back",
    "muscleGroup": "lats",
    "aspect": "posterior",
    "layerDepth": "superficial",
    "focusDirection": [
      0,
      0.06,
      -1
    ]
  },
  {
    "glbMeshName": "region-latissimus-dorsi-muscle-right-5a94edc1",
    "manifestId": "latissimus-dorsi-muscle-right",
    "regionKey": "latissimus-dorsi-muscle",
    "sourceName": "Latissimus dorsi muscle.r",
    "label": "Latissimus dorsi muscle",
    "laterality": "right",
    "region": "back",
    "muscleGroup": "lats",
    "aspect": "posterior",
    "layerDepth": "superficial",
    "focusDirection": [
      0,
      0.06,
      -1
    ]
  },
  {
    "glbMeshName": "region-iliocostalis-lumborum-muscle-left-7d7605e9",
    "manifestId": "iliocostalis-lumborum-muscle-left",
    "regionKey": "iliocostalis-lumborum-muscle",
    "sourceName": "Iliocostalis lumborum muscle.l",
    "label": "Iliocostalis lumborum muscle",
    "laterality": "left",
    "region": "back",
    "muscleGroup": "lowerback",
    "aspect": "posterior",
    "layerDepth": "deep",
    "focusDirection": [
      0,
      0.06,
      -1
    ]
  },
  {
    "glbMeshName": "region-iliocostalis-lumborum-muscle-right-e1b92458",
    "manifestId": "iliocostalis-lumborum-muscle-right",
    "regionKey": "iliocostalis-lumborum-muscle",
    "sourceName": "Iliocostalis lumborum muscle.r",
    "label": "Iliocostalis lumborum muscle",
    "laterality": "right",
    "region": "back",
    "muscleGroup": "lowerback",
    "aspect": "posterior",
    "layerDepth": "deep",
    "focusDirection": [
      0,
      0.06,
      -1
    ]
  },
  {
    "glbMeshName": "region-iliocostalis-thoracis-muscle-left-18d72f87",
    "manifestId": "iliocostalis-thoracis-muscle-left",
    "regionKey": "iliocostalis-thoracis-muscle",
    "sourceName": "Iliocostalis thoracis muscle.l",
    "label": "Iliocostalis thoracis muscle",
    "laterality": "left",
    "region": "back",
    "muscleGroup": "lowerback",
    "aspect": "posterior",
    "layerDepth": "deep",
    "focusDirection": [
      0,
      0.06,
      -1
    ]
  },
  {
    "glbMeshName": "region-iliocostalis-thoracis-muscle-right-4e94930c",
    "manifestId": "iliocostalis-thoracis-muscle-right",
    "regionKey": "iliocostalis-thoracis-muscle",
    "sourceName": "Iliocostalis thoracis muscle.r",
    "label": "Iliocostalis thoracis muscle",
    "laterality": "right",
    "region": "back",
    "muscleGroup": "lowerback",
    "aspect": "posterior",
    "layerDepth": "deep",
    "focusDirection": [
      0,
      0.06,
      -1
    ]
  },
  {
    "glbMeshName": "region-longissimus-thoracis-muscle-left-22151542",
    "manifestId": "longissimus-thoracis-muscle-left",
    "regionKey": "longissimus-thoracis-muscle",
    "sourceName": "Longissimus thoracis muscle.l",
    "label": "Longissimus thoracis muscle",
    "laterality": "left",
    "region": "back",
    "muscleGroup": "lowerback",
    "aspect": "posterior",
    "layerDepth": "deep",
    "focusDirection": [
      0,
      0.06,
      -1
    ]
  },
  {
    "glbMeshName": "region-longissimus-thoracis-muscle-right-1ee9b068",
    "manifestId": "longissimus-thoracis-muscle-right",
    "regionKey": "longissimus-thoracis-muscle",
    "sourceName": "Longissimus thoracis muscle.r",
    "label": "Longissimus thoracis muscle",
    "laterality": "right",
    "region": "back",
    "muscleGroup": "lowerback",
    "aspect": "posterior",
    "layerDepth": "deep",
    "focusDirection": [
      0,
      0.06,
      -1
    ]
  },
  {
    "glbMeshName": "region-spinalis-thoracis-muscle-left-dc28dcb1",
    "manifestId": "spinalis-thoracis-muscle-left",
    "regionKey": "spinalis-thoracis-muscle",
    "sourceName": "Spinalis thoracis muscle.l",
    "label": "Spinalis thoracis muscle",
    "laterality": "left",
    "region": "back",
    "muscleGroup": "lowerback",
    "aspect": "posterior",
    "layerDepth": "deep",
    "focusDirection": [
      0,
      0.06,
      -1
    ]
  },
  {
    "glbMeshName": "region-spinalis-thoracis-muscle-right-b1d3c0de",
    "manifestId": "spinalis-thoracis-muscle-right",
    "regionKey": "spinalis-thoracis-muscle",
    "sourceName": "Spinalis thoracis muscle.r",
    "label": "Spinalis thoracis muscle",
    "laterality": "right",
    "region": "back",
    "muscleGroup": "lowerback",
    "aspect": "posterior",
    "layerDepth": "deep",
    "focusDirection": [
      0,
      0.06,
      -1
    ]
  },
  {
    "glbMeshName": "region-gluteus-maximus-muscle-left-9560e9f4",
    "manifestId": "gluteus-maximus-muscle-left",
    "regionKey": "gluteus-maximus-muscle",
    "sourceName": "Gluteus maximus muscle.l",
    "label": "Gluteus maximus muscle",
    "laterality": "left",
    "region": "gluteal",
    "muscleGroup": "glutes",
    "aspect": "posterior",
    "layerDepth": "superficial",
    "focusDirection": [
      0.42,
      0.06,
      -1
    ]
  },
  {
    "glbMeshName": "region-gluteus-maximus-muscle-right-1c507304",
    "manifestId": "gluteus-maximus-muscle-right",
    "regionKey": "gluteus-maximus-muscle",
    "sourceName": "Gluteus maximus muscle.r",
    "label": "Gluteus maximus muscle",
    "laterality": "right",
    "region": "gluteal",
    "muscleGroup": "glutes",
    "aspect": "posterior",
    "layerDepth": "superficial",
    "focusDirection": [
      -0.42,
      0.06,
      -1
    ]
  },
  {
    "glbMeshName": "region-gluteus-medius-muscle-left-e50da048",
    "manifestId": "gluteus-medius-muscle-left",
    "regionKey": "gluteus-medius-muscle",
    "sourceName": "Gluteus medius muscle.l",
    "label": "Gluteus medius muscle",
    "laterality": "left",
    "region": "gluteal",
    "muscleGroup": "glutes",
    "aspect": "lateral",
    "layerDepth": "deep",
    "focusDirection": [
      0.42,
      0.06,
      -1
    ]
  },
  {
    "glbMeshName": "region-gluteus-medius-muscle-right-ea674bf6",
    "manifestId": "gluteus-medius-muscle-right",
    "regionKey": "gluteus-medius-muscle",
    "sourceName": "Gluteus medius muscle.r",
    "label": "Gluteus medius muscle",
    "laterality": "right",
    "region": "gluteal",
    "muscleGroup": "glutes",
    "aspect": "lateral",
    "layerDepth": "deep",
    "focusDirection": [
      -0.42,
      0.06,
      -1
    ]
  },
  {
    "glbMeshName": "region-tensor-fasciae-latae-left-27a34a2d",
    "manifestId": "tensor-fasciae-latae-left",
    "regionKey": "tensor-fasciae-latae",
    "sourceName": "Tensor fasciae latae.l",
    "label": "Tensor fasciae latae",
    "laterality": "left",
    "region": "gluteal",
    "muscleGroup": "glutes",
    "aspect": "lateral",
    "layerDepth": "superficial",
    "focusDirection": [
      0.42,
      0.06,
      -1
    ]
  },
  {
    "glbMeshName": "region-tensor-fasciae-latae-right-61108ff2",
    "manifestId": "tensor-fasciae-latae-right",
    "regionKey": "tensor-fasciae-latae",
    "sourceName": "Tensor fasciae latae.r",
    "label": "Tensor fasciae latae",
    "laterality": "right",
    "region": "gluteal",
    "muscleGroup": "glutes",
    "aspect": "lateral",
    "layerDepth": "superficial",
    "focusDirection": [
      -0.42,
      0.06,
      -1
    ]
  },
  {
    "glbMeshName": "region-rectus-femoris-muscle-left-065c286a",
    "manifestId": "rectus-femoris-muscle-left",
    "regionKey": "rectus-femoris-muscle",
    "sourceName": "Rectus femoris muscle.l",
    "label": "Rectus femoris muscle",
    "laterality": "left",
    "region": "thigh",
    "muscleGroup": "quads",
    "aspect": "anterior",
    "layerDepth": "superficial",
    "focusDirection": [
      0,
      0.06,
      1
    ]
  },
  {
    "glbMeshName": "region-rectus-femoris-muscle-right-1dce32a8",
    "manifestId": "rectus-femoris-muscle-right",
    "regionKey": "rectus-femoris-muscle",
    "sourceName": "Rectus femoris muscle.r",
    "label": "Rectus femoris muscle",
    "laterality": "right",
    "region": "thigh",
    "muscleGroup": "quads",
    "aspect": "anterior",
    "layerDepth": "superficial",
    "focusDirection": [
      0,
      0.06,
      1
    ]
  },
  {
    "glbMeshName": "region-vastus-lateralis-muscle-left-81043f1e",
    "manifestId": "vastus-lateralis-muscle-left",
    "regionKey": "vastus-lateralis-muscle",
    "sourceName": "Vastus lateralis muscle.l",
    "label": "Vastus lateralis muscle",
    "laterality": "left",
    "region": "thigh",
    "muscleGroup": "quads",
    "aspect": "lateral",
    "layerDepth": "superficial",
    "focusDirection": [
      0,
      0.06,
      1
    ]
  },
  {
    "glbMeshName": "region-vastus-lateralis-muscle-right-af9972a3",
    "manifestId": "vastus-lateralis-muscle-right",
    "regionKey": "vastus-lateralis-muscle",
    "sourceName": "Vastus lateralis muscle.r",
    "label": "Vastus lateralis muscle",
    "laterality": "right",
    "region": "thigh",
    "muscleGroup": "quads",
    "aspect": "lateral",
    "layerDepth": "superficial",
    "focusDirection": [
      0,
      0.06,
      1
    ]
  },
  {
    "glbMeshName": "region-vastus-medialis-muscle-left-05d859a4",
    "manifestId": "vastus-medialis-muscle-left",
    "regionKey": "vastus-medialis-muscle",
    "sourceName": "Vastus medialis muscle.l",
    "label": "Vastus medialis muscle",
    "laterality": "left",
    "region": "thigh",
    "muscleGroup": "quads",
    "aspect": "anterior",
    "layerDepth": "superficial",
    "focusDirection": [
      0,
      0.06,
      1
    ]
  },
  {
    "glbMeshName": "region-vastus-medialis-muscle-right-100d6e47",
    "manifestId": "vastus-medialis-muscle-right",
    "regionKey": "vastus-medialis-muscle",
    "sourceName": "Vastus medialis muscle.r",
    "label": "Vastus medialis muscle",
    "laterality": "right",
    "region": "thigh",
    "muscleGroup": "quads",
    "aspect": "anterior",
    "layerDepth": "superficial",
    "focusDirection": [
      0,
      0.06,
      1
    ]
  },
  {
    "glbMeshName": "region-vastus-intermedius-muscle-left-62863f95",
    "manifestId": "vastus-intermedius-muscle-left",
    "regionKey": "vastus-intermedius-muscle",
    "sourceName": "Vastus intermedius muscle.l",
    "label": "Vastus intermedius muscle",
    "laterality": "left",
    "region": "thigh",
    "muscleGroup": "quads",
    "aspect": "anterior",
    "layerDepth": "deep",
    "focusDirection": [
      0,
      0.06,
      1
    ]
  },
  {
    "glbMeshName": "region-vastus-intermedius-muscle-right-161d89f4",
    "manifestId": "vastus-intermedius-muscle-right",
    "regionKey": "vastus-intermedius-muscle",
    "sourceName": "Vastus intermedius muscle.r",
    "label": "Vastus intermedius muscle",
    "laterality": "right",
    "region": "thigh",
    "muscleGroup": "quads",
    "aspect": "anterior",
    "layerDepth": "deep",
    "focusDirection": [
      0,
      0.06,
      1
    ]
  },
  {
    "glbMeshName": "region-adductor-longus-left-3342fd39",
    "manifestId": "adductor-longus-left",
    "regionKey": "adductor-longus",
    "sourceName": "Adductor longus.l",
    "label": "Adductor longus",
    "laterality": "left",
    "region": "thigh",
    "muscleGroup": "adductors",
    "aspect": "medial",
    "layerDepth": "superficial",
    "focusDirection": [
      0,
      0.06,
      1
    ]
  },
  {
    "glbMeshName": "region-adductor-longus-right-8439ea81",
    "manifestId": "adductor-longus-right",
    "regionKey": "adductor-longus",
    "sourceName": "Adductor longus.r",
    "label": "Adductor longus",
    "laterality": "right",
    "region": "thigh",
    "muscleGroup": "adductors",
    "aspect": "medial",
    "layerDepth": "superficial",
    "focusDirection": [
      0,
      0.06,
      1
    ]
  },
  {
    "glbMeshName": "region-adductor-magnus-left-69a8e090",
    "manifestId": "adductor-magnus-left",
    "regionKey": "adductor-magnus",
    "sourceName": "Adductor magnus.l",
    "label": "Adductor magnus",
    "laterality": "left",
    "region": "thigh",
    "muscleGroup": "adductors",
    "aspect": "medial",
    "layerDepth": "deep",
    "focusDirection": [
      0,
      0.06,
      1
    ]
  },
  {
    "glbMeshName": "region-adductor-magnus-right-319da18f",
    "manifestId": "adductor-magnus-right",
    "regionKey": "adductor-magnus",
    "sourceName": "Adductor magnus.r",
    "label": "Adductor magnus",
    "laterality": "right",
    "region": "thigh",
    "muscleGroup": "adductors",
    "aspect": "medial",
    "layerDepth": "deep",
    "focusDirection": [
      0,
      0.06,
      1
    ]
  },
  {
    "glbMeshName": "region-gracilis-muscle-left-a560aa47",
    "manifestId": "gracilis-muscle-left",
    "regionKey": "gracilis-muscle",
    "sourceName": "Gracilis muscle.l",
    "label": "Gracilis muscle",
    "laterality": "left",
    "region": "thigh",
    "muscleGroup": "adductors",
    "aspect": "medial",
    "layerDepth": "superficial",
    "focusDirection": [
      0,
      0.06,
      1
    ]
  },
  {
    "glbMeshName": "region-gracilis-muscle-right-216a38cd",
    "manifestId": "gracilis-muscle-right",
    "regionKey": "gracilis-muscle",
    "sourceName": "Gracilis muscle.r",
    "label": "Gracilis muscle",
    "laterality": "right",
    "region": "thigh",
    "muscleGroup": "adductors",
    "aspect": "medial",
    "layerDepth": "superficial",
    "focusDirection": [
      0,
      0.06,
      1
    ]
  },
  {
    "glbMeshName": "region-pectineus-muscle-left-bf285481",
    "manifestId": "pectineus-muscle-left",
    "regionKey": "pectineus-muscle",
    "sourceName": "Pectineus muscle.l",
    "label": "Pectineus muscle",
    "laterality": "left",
    "region": "thigh",
    "muscleGroup": "adductors",
    "aspect": "medial",
    "layerDepth": "deep",
    "focusDirection": [
      0,
      0.06,
      1
    ]
  },
  {
    "glbMeshName": "region-pectineus-muscle-right-e488a1b6",
    "manifestId": "pectineus-muscle-right",
    "regionKey": "pectineus-muscle",
    "sourceName": "Pectineus muscle.r",
    "label": "Pectineus muscle",
    "laterality": "right",
    "region": "thigh",
    "muscleGroup": "adductors",
    "aspect": "medial",
    "layerDepth": "deep",
    "focusDirection": [
      0,
      0.06,
      1
    ]
  },
  {
    "glbMeshName": "region-long-head-of-biceps-femoris-left-8132d07a",
    "manifestId": "long-head-of-biceps-femoris-left",
    "regionKey": "long-head-of-biceps-femoris",
    "sourceName": "Long head of biceps femoris.l",
    "label": "Long head of biceps femoris",
    "laterality": "left",
    "region": "thigh",
    "muscleGroup": "hamstrings",
    "aspect": "posterior",
    "layerDepth": "superficial",
    "focusDirection": [
      0,
      0.06,
      -1
    ]
  },
  {
    "glbMeshName": "region-long-head-of-biceps-femoris-right-f78f6090",
    "manifestId": "long-head-of-biceps-femoris-right",
    "regionKey": "long-head-of-biceps-femoris",
    "sourceName": "Long head of biceps femoris.r",
    "label": "Long head of biceps femoris",
    "laterality": "right",
    "region": "thigh",
    "muscleGroup": "hamstrings",
    "aspect": "posterior",
    "layerDepth": "superficial",
    "focusDirection": [
      0,
      0.06,
      -1
    ]
  },
  {
    "glbMeshName": "region-short-head-of-biceps-femoris-left-fe7df5b1",
    "manifestId": "short-head-of-biceps-femoris-left",
    "regionKey": "short-head-of-biceps-femoris",
    "sourceName": "Short head of biceps femoris.l",
    "label": "Short head of biceps femoris",
    "laterality": "left",
    "region": "thigh",
    "muscleGroup": "hamstrings",
    "aspect": "posterior",
    "layerDepth": "deep",
    "focusDirection": [
      0,
      0.06,
      -1
    ]
  },
  {
    "glbMeshName": "region-short-head-of-biceps-femoris-right-93a81e23",
    "manifestId": "short-head-of-biceps-femoris-right",
    "regionKey": "short-head-of-biceps-femoris",
    "sourceName": "Short head of biceps femoris.r",
    "label": "Short head of biceps femoris",
    "laterality": "right",
    "region": "thigh",
    "muscleGroup": "hamstrings",
    "aspect": "posterior",
    "layerDepth": "deep",
    "focusDirection": [
      0,
      0.06,
      -1
    ]
  },
  {
    "glbMeshName": "region-semitendinosus-muscle-left-e3ad714d",
    "manifestId": "semitendinosus-muscle-left",
    "regionKey": "semitendinosus-muscle",
    "sourceName": "Semitendinosus muscle.l",
    "label": "Semitendinosus muscle",
    "laterality": "left",
    "region": "thigh",
    "muscleGroup": "hamstrings",
    "aspect": "posterior",
    "layerDepth": "superficial",
    "focusDirection": [
      0,
      0.06,
      -1
    ]
  },
  {
    "glbMeshName": "region-semitendinosus-muscle-right-709bdb50",
    "manifestId": "semitendinosus-muscle-right",
    "regionKey": "semitendinosus-muscle",
    "sourceName": "Semitendinosus muscle.r",
    "label": "Semitendinosus muscle",
    "laterality": "right",
    "region": "thigh",
    "muscleGroup": "hamstrings",
    "aspect": "posterior",
    "layerDepth": "superficial",
    "focusDirection": [
      0,
      0.06,
      -1
    ]
  },
  {
    "glbMeshName": "region-semimembranosus-muscle-left-5335c2c0",
    "manifestId": "semimembranosus-muscle-left",
    "regionKey": "semimembranosus-muscle",
    "sourceName": "Semimembranosus muscle.l",
    "label": "Semimembranosus muscle",
    "laterality": "left",
    "region": "thigh",
    "muscleGroup": "hamstrings",
    "aspect": "posterior",
    "layerDepth": "deep",
    "focusDirection": [
      0,
      0.06,
      -1
    ]
  },
  {
    "glbMeshName": "region-semimembranosus-muscle-right-2d945834",
    "manifestId": "semimembranosus-muscle-right",
    "regionKey": "semimembranosus-muscle",
    "sourceName": "Semimembranosus muscle.r",
    "label": "Semimembranosus muscle",
    "laterality": "right",
    "region": "thigh",
    "muscleGroup": "hamstrings",
    "aspect": "posterior",
    "layerDepth": "deep",
    "focusDirection": [
      0,
      0.06,
      -1
    ]
  },
  {
    "glbMeshName": "region-tibialis-anterior-muscle-left-d8c425c1",
    "manifestId": "tibialis-anterior-muscle-left",
    "regionKey": "tibialis-anterior-muscle",
    "sourceName": "Tibialis anterior muscle.l",
    "label": "Tibialis anterior muscle",
    "laterality": "left",
    "region": "leg",
    "muscleGroup": "tibialis",
    "aspect": "anterior",
    "layerDepth": "superficial",
    "focusDirection": [
      0,
      0.06,
      1
    ]
  },
  {
    "glbMeshName": "region-tibialis-anterior-muscle-right-1facd411",
    "manifestId": "tibialis-anterior-muscle-right",
    "regionKey": "tibialis-anterior-muscle",
    "sourceName": "Tibialis anterior muscle.r",
    "label": "Tibialis anterior muscle",
    "laterality": "right",
    "region": "leg",
    "muscleGroup": "tibialis",
    "aspect": "anterior",
    "layerDepth": "superficial",
    "focusDirection": [
      0,
      0.06,
      1
    ]
  },
  {
    "glbMeshName": "region-lateral-head-of-gastrocnemius-left-3e9700bd",
    "manifestId": "lateral-head-of-gastrocnemius-left",
    "regionKey": "lateral-head-of-gastrocnemius",
    "sourceName": "Lateral head of gastrocnemius.l",
    "label": "Lateral head of gastrocnemius",
    "laterality": "left",
    "region": "leg",
    "muscleGroup": "calves",
    "aspect": "posterior",
    "layerDepth": "superficial",
    "focusDirection": [
      0,
      0.06,
      -1
    ]
  },
  {
    "glbMeshName": "region-lateral-head-of-gastrocnemius-right-4711db30",
    "manifestId": "lateral-head-of-gastrocnemius-right",
    "regionKey": "lateral-head-of-gastrocnemius",
    "sourceName": "Lateral head of gastrocnemius.r",
    "label": "Lateral head of gastrocnemius",
    "laterality": "right",
    "region": "leg",
    "muscleGroup": "calves",
    "aspect": "posterior",
    "layerDepth": "superficial",
    "focusDirection": [
      0,
      0.06,
      -1
    ]
  },
  {
    "glbMeshName": "region-medial-head-of-gastrocnemius-left-0a056f8b",
    "manifestId": "medial-head-of-gastrocnemius-left",
    "regionKey": "medial-head-of-gastrocnemius",
    "sourceName": "Medial head of gastrocnemius.l",
    "label": "Medial head of gastrocnemius",
    "laterality": "left",
    "region": "leg",
    "muscleGroup": "calves",
    "aspect": "posterior",
    "layerDepth": "superficial",
    "focusDirection": [
      0,
      0.06,
      -1
    ]
  },
  {
    "glbMeshName": "region-medial-head-of-gastrocnemius-right-ffca9071",
    "manifestId": "medial-head-of-gastrocnemius-right",
    "regionKey": "medial-head-of-gastrocnemius",
    "sourceName": "Medial head of gastrocnemius.r",
    "label": "Medial head of gastrocnemius",
    "laterality": "right",
    "region": "leg",
    "muscleGroup": "calves",
    "aspect": "posterior",
    "layerDepth": "superficial",
    "focusDirection": [
      0,
      0.06,
      -1
    ]
  },
  {
    "glbMeshName": "region-soleus-muscle-left-f0ab0de2",
    "manifestId": "soleus-muscle-left",
    "regionKey": "soleus-muscle",
    "sourceName": "Soleus muscle.l",
    "label": "Soleus muscle",
    "laterality": "left",
    "region": "leg",
    "muscleGroup": "calves",
    "aspect": "posterior",
    "layerDepth": "deep",
    "focusDirection": [
      0,
      0.06,
      -1
    ]
  },
  {
    "glbMeshName": "region-soleus-muscle-right-e246315f",
    "manifestId": "soleus-muscle-right",
    "regionKey": "soleus-muscle",
    "sourceName": "Soleus muscle.r",
    "label": "Soleus muscle",
    "laterality": "right",
    "region": "leg",
    "muscleGroup": "calves",
    "aspect": "posterior",
    "layerDepth": "deep",
    "focusDirection": [
      0,
      0.06,
      -1
    ]
  },
  {
    "glbMeshName": "region-achilles-tendon-left-dc088623",
    "manifestId": "achilles-tendon-left",
    "regionKey": "achilles-tendon",
    "sourceName": "Calcaneal tendon.l",
    "label": "Achilles tendon",
    "laterality": "left",
    "region": "leg",
    "muscleGroup": "calves",
    "aspect": "posterior",
    "layerDepth": "tendon",
    "focusDirection": [
      0,
      0.06,
      -1
    ]
  },
  {
    "glbMeshName": "region-achilles-tendon-right-1c81981a",
    "manifestId": "achilles-tendon-right",
    "regionKey": "achilles-tendon",
    "sourceName": "Calcaneal tendon.r",
    "label": "Achilles tendon",
    "laterality": "right",
    "region": "leg",
    "muscleGroup": "calves",
    "aspect": "posterior",
    "layerDepth": "tendon",
    "focusDirection": [
      0,
      0.06,
      -1
    ]
  }
] as const;

export const MUSCULAR_MESH_REGISTRY: readonly MuscularGlbMeshMappingEntry[] =
  RAW_MUSCULAR_MESH_SPECS.map((spec) => ({
    ...spec,
    metadataId:
      spec.regionKey in MUSCULAR_METADATA_RECORDS ? spec.regionKey : null,
  }));

export const MUSCULAR_MESH_BY_NODE: Readonly<
  Record<string, MuscularGlbMeshMappingEntry>
> = Object.fromEntries(
  MUSCULAR_MESH_REGISTRY.map((entry) => [entry.glbMeshName, entry]),
);
