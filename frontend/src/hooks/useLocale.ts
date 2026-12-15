import { useCallback, useState } from 'react';
import { defaultAppLocale } from '@/services';
import type { SupportedLocale } from '@/types';

const LOCALE_STORAGE_KEY = 'val.preferredLocale';

function readStoredLocale(): SupportedLocale {
  try {
    const stored = globalThis.localStorage?.getItem(LOCALE_STORAGE_KEY);
    if (stored === 'en' || stored === 'so') {
      return stored;
    }
  } catch {
    // Ignore storage access restrictions
  }
  return defaultAppLocale;
}

export function useLocale() {
  const [locale, setLocaleState] = useState<SupportedLocale>(readStoredLocale);

  const setLocale = useCallback((nextLocale: SupportedLocale) => {
    setLocaleState(nextLocale);
    try {
      globalThis.localStorage?.setItem(LOCALE_STORAGE_KEY, nextLocale);
    } catch {
      // Ignore storage write errors
    }
  }, []);

  return {
    locale,
    setLocale,
  } as const;
}
