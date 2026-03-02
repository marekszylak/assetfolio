'use client';

import { createContext, useCallback, useContext, useEffect, useState } from 'react';

export type Language = 'en' | 'pl';
export type Currency = 'USD' | 'EUR' | 'PLN';
export type ThemeMode = 'system' | 'light' | 'dark';

interface SettingsContextValue {
  language: Language;
  currency: Currency;
  themeMode: ThemeMode;
  setLanguage: (lang: Language) => void;
  setCurrency: (cur: Currency) => void;
  setThemeMode: (mode: ThemeMode) => void;
}

const SettingsContext = createContext<SettingsContextValue | null>(null);

const STORAGE_KEY = 'assetfolio_settings';

interface PersistedSettings {
  language: Language;
  currency: Currency;
  themeMode: ThemeMode;
}

const VALID_THEMES: ThemeMode[] = ['system', 'light', 'dark'];

function loadSettings(): PersistedSettings {
  if (typeof window === 'undefined') return { language: 'en', currency: 'USD', themeMode: 'system' };
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      return {
        language: parsed.language === 'pl' ? 'pl' : 'en',
        currency: ['EUR', 'PLN'].includes(parsed.currency) ? parsed.currency : 'USD',
        themeMode: VALID_THEMES.includes(parsed.themeMode) ? parsed.themeMode : 'system',
      };
    }
  } catch {}
  return { language: 'en', currency: 'USD', themeMode: 'system' };
}

function saveSettings(settings: PersistedSettings) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(settings));
  } catch {}
}

export function SettingsProvider({ children }: { children: React.ReactNode }) {
  const [language, setLanguageState] = useState<Language>('en');
  const [currency, setCurrencyState] = useState<Currency>('USD');
  const [themeMode, setThemeModeState] = useState<ThemeMode>('system');
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    const s = loadSettings();
    setLanguageState(s.language);
    setCurrencyState(s.currency);
    setThemeModeState(s.themeMode);
    setLoaded(true);
  }, []);

  const setLanguage = useCallback((lang: Language) => {
    setLanguageState(lang);
    const current = loadSettings();
    saveSettings({ ...current, language: lang });
  }, []);

  const setCurrency = useCallback((cur: Currency) => {
    setCurrencyState(cur);
    const current = loadSettings();
    saveSettings({ ...current, currency: cur });
  }, []);

  const setThemeMode = useCallback((mode: ThemeMode) => {
    setThemeModeState(mode);
    const current = loadSettings();
    saveSettings({ ...current, themeMode: mode });
  }, []);

  if (!loaded) return null;

  return (
    <SettingsContext.Provider value={{ language, currency, themeMode, setLanguage, setCurrency, setThemeMode }}>
      {children}
    </SettingsContext.Provider>
  );
}

export function useSettings() {
  const ctx = useContext(SettingsContext);
  if (!ctx) throw new Error('useSettings must be used within SettingsProvider');
  return ctx;
}
