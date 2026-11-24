'use client';

import { useCallback } from 'react';
import { useSettings } from '@/contexts/SettingsContext';
import en from '@/i18n/en';
import pl from '@/i18n/pl';
import type { TranslationKey } from '@/i18n/en';

const dictionaries = { en, pl } as const;

export function polishPluralForm(count: number): 'one' | 'few' | 'many' {
  if (count === 1) return 'one';
  const mod10 = count % 10;
  const mod100 = count % 100;
  if (mod10 >= 2 && mod10 <= 4 && (mod100 < 12 || mod100 > 14)) return 'few';
  return 'many';
}

export function useTranslation() {
  const { language } = useSettings();
  const dict = dictionaries[language];

  const t = useCallback(
    (key: TranslationKey): string => dict[key] ?? en[key] ?? key,
    [dict],
  );

  const tPlural = useCallback(
    (count: number, one: TranslationKey, few: TranslationKey, many: TranslationKey): string => {
      if (language === 'pl') {
        const form = polishPluralForm(count);
        if (form === 'one') return dict[one];
        if (form === 'few') return dict[few];
        return dict[many];
      }
      return count === 1 ? dict[one] : dict[many];
    },
    [dict, language],
  );

  return { t, tPlural, language };
}
