'use client';

import { createContext, useCallback, useContext, useEffect, useState } from 'react';

export type Language = 'en' | 'pl';
export type Currency = 'USD' | 'EUR' | 'PLN';

interface SettingsContextValue {
  language: Language;
  currency: Currency;
  setLanguage: (lang: Language) => void;
  setCurrency: (cur: Currency) => void;
}

const SettingsContext = createContext<SettingsContextValue | null>(null);

const STORAGE_KEY = 'assetfolio_settings';

interface PersistedSettings {
  language: Language;
  currency: Currency;
}

function loadSettings(): PersistedSettings {
  if (typeof window === 'undefined') return { language: 'en', currency: 'USD' };
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      return {
        language: parsed.language === 'pl' ? 'pl' : 'en',
        currency: ['EUR', 'PLN'].includes(parsed.currency) ? parsed.currency : 'USD',
      };
    }
  } catch {}
  return { language: 'en', currency: 'USD' };
}

function saveSettings(settings: PersistedSettings) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(settings));
  } catch {}
}

export function SettingsProvider({ children }: { children: React.ReactNode }) {
  const [language, setLanguageState] = useState<Language>('en');
  const [currency, setCurrencyState] = useState<Currency>('USD');
  const [loaded, setLoaded] = useState(false);

  // Load from localStorage on mount (client only)
  useEffect(() => {
    const s = loadSettings();
    setLanguageState(s.language);
    setCurrencyState(s.currency);
    setLoaded(true);
  }, []);

  const setLanguage = useCallback((lang: Language) => {
    setLanguageState(lang);
    saveSettings({ language: lang, currency: undefined as any });
    // Re-read to keep in sync
    const current = loadSettings();
    saveSettings({ ...current, language: lang });
  }, []);

  const setCurrency = useCallback((cur: Currency) => {
    setCurrencyState(cur);
    const current = loadSettings();
    saveSettings({ ...current, currency: cur });
  }, []);

  // Don't render children until settings are loaded to avoid flash
  if (!loaded) return null;

  return (
    <SettingsContext.Provider value={{ language, currency, setLanguage, setCurrency }}>
      {children}
    </SettingsContext.Provider>
  );
}

export function useSettings() {
  const ctx = useContext(SettingsContext);
  if (!ctx) throw new Error('useSettings must be used within SettingsProvider');
  return ctx;
}
