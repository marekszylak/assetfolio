'use client';

import { useCallback } from 'react';
import { useSettings } from '@/contexts/SettingsContext';
import en from '@/i18n/en';
import pl from '@/i18n/pl';
import type { TranslationKey } from '@/i18n/en';

const dictionaries = { en, pl } as const;

export function useTranslation() {
  const { language } = useSettings();
  const dict = dictionaries[language];

  const t = useCallback(
    (key: TranslationKey): string => dict[key] ?? en[key] ?? key,
    [dict],
  );

  return { t, language };
}
