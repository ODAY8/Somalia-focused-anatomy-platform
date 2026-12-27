import type { AnatomyStructure, Gender } from '../types/anatomy';

const FEMALE_ONLY_IDS = new Set([
  'Uterus',
  'Ovary',
  'Uterine tube.l',
  'Uterine tube.r',
  'Ligament of ovary',
]);

const MALE_ONLY_KEYWORDS = [
  'testis',
  'epididymis',
  'ductus deferens',
  'seminal gland',
  'prostate',
  'ejaculatory duct',
  'penis',
];

/**
 * Filters structures for normal production search/discovery.
 * Excludes `archived_rollback` records from ordinary search while leaving
 * direct `structures[id]` lookup and rollback asset resolution unrestricted.
 */
export function filterDiscoverableStructures(
  structures: Record<string, AnatomyStructure>,
  gender: Gender,
  archivedIds?: ReadonlySet<string>
): AnatomyStructure[] {
  return Object.values(structures).filter((s) => {
    if (archivedIds && archivedIds.has(s.id)) return false;

    const isFemaleOnly =
      s.name.includes('(Female)') ||
      s.name.includes('Female body surface') ||
      FEMALE_ONLY_IDS.has(s.id);
    if (gender === 'male') return !isFemaleOnly;

    const low = s.id.toLowerCase();
    const isMaleOnly = MALE_ONLY_KEYWORDS.some((kw) => low.includes(kw));
    return !isMaleOnly;
  });
}
