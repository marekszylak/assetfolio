'use client';

import { useEffect } from 'react';
import { useSettings } from '@/contexts/SettingsContext';

/**
 * Keeps `<html lang>` in sync with the selected UI language so screen readers
 * use the correct pronunciation (WCAG 3.1.1 Language of Page).
 */
export function HtmlLang() {
  const { language } = useSettings();

  useEffect(() => {
    document.documentElement.lang = language;
  }, [language]);

  return null;
}
