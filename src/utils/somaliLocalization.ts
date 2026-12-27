import type { AnatomyStructure } from '../types/anatomy';
import type {
  LanguageMode,
  SomaliConceptEntry,
  SomaliLocalizationDatabase,
  SourceCitation,
  TerminologyRegistryRecord,
} from '../types/terminology';

export interface LocalizedPresentation {
  primaryTitle: string;
  secondarySomaliTitle: string | null;
  somaliExplanation: string | null;
  showSomaliFallbackBadge: boolean;
  somaliBadgeLabel: string | null;
  isReviewedSomali: boolean;
}

/**
 * Strictly validates that a Somali entry is genuinely reviewed with
 * valid reviewer identity, review date, and citation/evidence reference.
 * Draft entries are NEVER treated as approved.
 */
export function isValidReviewedSomaliEntry(
  entry: SomaliConceptEntry | undefined | null,
  citations?: Record<string, SourceCitation>
): entry is SomaliConceptEntry {
  if (!entry) return false;
  if (entry.status !== 'reviewed_somali') return false;
  if (!entry.reviewedBy || !entry.reviewedAt) return false;
  if (!entry.evidenceRef) return false;
  if (citations && !citations[entry.evidenceRef]) return false;
  return true;
}

function formatSomaliNameWithLaterality(
  baseName: string,
  side: AnatomyStructure['side'],
  somaliDb: SomaliLocalizationDatabase | null
): string {
  if (side === 'Midline' || !somaliDb?.lateralityLabelsReviewed) {
    return baseName;
  }
  const sideLabel = somaliDb.lateralityLabels[side];
  return sideLabel ? `${baseName} (${sideLabel})` : baseName;
}

export function resolveLocalizedPresentation(
  structure: AnatomyStructure | null,
  selectedId: string,
  registryRecord: TerminologyRegistryRecord | null | undefined,
  somaliDb: SomaliLocalizationDatabase | null,
  citations: Record<string, SourceCitation> | undefined,
  languageMode: LanguageMode
): LocalizedPresentation {
  const englishTitle = structure?.name ?? selectedId;
  const fallbackLabel = somaliDb?.fallbackLabel || 'Translation under review';

  if (languageMode === 'en') {
    return {
      primaryTitle: englishTitle,
      secondarySomaliTitle: null,
      somaliExplanation: null,
      showSomaliFallbackBadge: false,
      somaliBadgeLabel: null,
      isReviewedSomali: false,
    };
  }

  const conceptId = registryRecord?.canonicalConceptId;
  const rawEntry = conceptId && somaliDb?.entries ? somaliDb.entries[conceptId] : undefined;
  const reviewed = isValidReviewedSomaliEntry(rawEntry, citations);

  if (reviewed && rawEntry.somaliDisplayName) {
    const formattedSo = formatSomaliNameWithLaterality(
      rawEntry.somaliDisplayName,
      structure?.side ?? 'Midline',
      somaliDb
    );
    return {
      primaryTitle: languageMode === 'so' ? formattedSo : englishTitle,
      secondarySomaliTitle: languageMode === 'en_so' ? formattedSo : englishTitle,
      somaliExplanation: rawEntry.somaliExplanation ?? null,
      showSomaliFallbackBadge: false,
      somaliBadgeLabel: 'Reviewed (SO)',
      isReviewedSomali: true,
    };
  }

  // Safe fallback for untranslated or draft_community entries (never show drafts as approved)
  return {
    primaryTitle: englishTitle,
    secondarySomaliTitle: null,
    somaliExplanation: reviewed ? rawEntry.somaliExplanation ?? null : null,
    showSomaliFallbackBadge: true,
    somaliBadgeLabel: fallbackLabel,
    isReviewedSomali: false,
  };
}

/**
 * Matches a structure against a user search query using:
 * - English preferred name & display name
 * - Verified Latin terminology ONLY (never corrupted/unverified strings)
 * - Approved English synonyms
 * - Reviewed Somali display names & reviewed regional alternatives (never drafts)
 */
export function matchesLocalizedSearch(
  structure: AnatomyStructure,
  queryLower: string,
  registryRecord: TerminologyRegistryRecord | undefined,
  somaliDb: SomaliLocalizationDatabase | null,
  citations?: Record<string, SourceCitation>
): boolean {
  if (
    structure.name.toLowerCase().includes(queryLower) ||
    structure.englishName.toLowerCase().includes(queryLower) ||
    structure.systemLabel.toLowerCase().includes(queryLower)
  ) {
    return true;
  }

  if (registryRecord) {
    if (
      registryRecord.verifiedLatinTerm &&
      (registryRecord.terminologyStatus === 'source_verified' ||
        registryRecord.terminologyStatus === 'clinically_reviewed') &&
      registryRecord.verifiedLatinTerm.toLowerCase().includes(queryLower)
    ) {
      return true;
    }
    if (registryRecord.synonyms?.en?.some((syn) => syn.toLowerCase().includes(queryLower))) {
      return true;
    }

    const soEntry = somaliDb?.entries?.[registryRecord.canonicalConceptId];
    if (isValidReviewedSomaliEntry(soEntry, citations)) {
      if (soEntry.somaliDisplayName?.toLowerCase().includes(queryLower)) {
        return true;
      }
      if (
        soEntry.regionalAlternatives?.some((alt) =>
          alt.term.toLowerCase().includes(queryLower)
        )
      ) {
        return true;
      }
    }
  }

  return false;
}
