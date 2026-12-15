/**
 * Localization types supporting English (en) and future Somali (so)
 * medical explanations across all educational content models.
 */

export type SupportedLocale = 'en' | 'so';

export type TranslationStatus = 'en-only' | 'so-draft' | 'so-reviewed';

export interface LocalizedText {
  readonly en: string;
  readonly so?: string;
}

export interface LocalizedList {
  readonly en: readonly string[];
  readonly so?: readonly string[];
}

export interface LocaleDescriptor {
  readonly code: SupportedLocale;
  readonly label: string;
  readonly nativeLabel: string;
  readonly direction: 'ltr';
  readonly availability: 'active' | 'planned';
}

export const SUPPORTED_LOCALES: readonly LocaleDescriptor[] = [
  {
    code: 'en',
    label: 'English',
    nativeLabel: 'English',
    direction: 'ltr',
    availability: 'active',
  },
  {
    code: 'so',
    label: 'Somali',
    nativeLabel: 'Af-Soomaali',
    direction: 'ltr',
    availability: 'planned',
  },
] as const;

export function resolveLocalizedText(
  text: LocalizedText,
  locale: SupportedLocale = 'en',
): string {
  if (locale === 'so' && text.so && text.so.trim().length > 0) {
    return text.so;
  }
  return text.en;
}

export function resolveLocalizedList(
  list: LocalizedList,
  locale: SupportedLocale = 'en',
): readonly string[] {
  if (locale === 'so' && list.so && list.so.length > 0) {
    return list.so;
  }
  return list.en;
}
