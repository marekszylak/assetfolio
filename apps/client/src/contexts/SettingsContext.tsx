'use client';

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  startTransition,
} from 'react';

export type Language = 'en' | 'pl';
export type Currency = 'USD' | 'EUR' | 'PLN';
export type ThemeMode = 'system' | 'light' | 'dark';
export type DateFormat = 'DD/MM/YYYY' | 'MM/DD/YYYY' | 'YYYY/MM/DD';
export type PanelId = 'chart' | 'table' | 'portfolios';

const VALID_DATE_FORMATS: DateFormat[] = ['DD/MM/YYYY', 'MM/DD/YYYY', 'YYYY/MM/DD'];
const ALL_PANELS: PanelId[] = ['chart', 'table', 'portfolios'];
const DEFAULT_PANEL_ORDER: PanelId[] = ['chart', 'table', 'portfolios'];

interface SettingsContextValue {
  language: Language;
  currency: Currency;
  themeMode: ThemeMode;
  dateFormat: DateFormat;
  panelOrder: PanelId[];
  setLanguage: (lang: Language) => void;
  setCurrency: (cur: Currency) => void;
  setThemeMode: (mode: ThemeMode) => void;
  setDateFormat: (fmt: DateFormat) => void;
  setPanelOrder: (order: PanelId[]) => void;
  formatDate: (date: string | Date) => string;
}

const SettingsContext = createContext<SettingsContextValue | null>(null);

const STORAGE_KEY = 'assetfolio_settings';

interface PersistedSettings {
  language: Language;
  currency: Currency;
  themeMode: ThemeMode;
  dateFormat: DateFormat;
  panelOrder: PanelId[];
}

const VALID_THEMES: ThemeMode[] = ['system', 'light', 'dark'];

function parsePanelOrder(raw: unknown): PanelId[] {
  if (!Array.isArray(raw)) return DEFAULT_PANEL_ORDER;
  const valid = raw.filter((x): x is PanelId => ALL_PANELS.includes(x as PanelId));
  const missing = ALL_PANELS.filter((p) => !valid.includes(p));
  const order = [...valid, ...missing];
  return order.length === ALL_PANELS.length ? order : DEFAULT_PANEL_ORDER;
}

function loadSettings(): PersistedSettings {
  if (typeof window === 'undefined') return { language: 'en', currency: 'USD', themeMode: 'system', dateFormat: 'DD/MM/YYYY', panelOrder: DEFAULT_PANEL_ORDER };
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      return {
        language: parsed.language === 'pl' ? 'pl' : 'en',
        currency: ['EUR', 'PLN'].includes(parsed.currency) ? parsed.currency : 'USD',
        themeMode: VALID_THEMES.includes(parsed.themeMode) ? parsed.themeMode : 'system',
        dateFormat: VALID_DATE_FORMATS.includes(parsed.dateFormat) ? parsed.dateFormat : 'DD/MM/YYYY',
        panelOrder: parsePanelOrder(parsed.panelOrder),
      };
    }
  } catch {}
  return { language: 'en', currency: 'USD', themeMode: 'system', dateFormat: 'DD/MM/YYYY', panelOrder: DEFAULT_PANEL_ORDER };
}

function applyDateFormat(date: Date, fmt: DateFormat): string {
  const dd = String(date.getDate()).padStart(2, '0');
  const mm = String(date.getMonth() + 1).padStart(2, '0');
  const yyyy = String(date.getFullYear());
  switch (fmt) {
    case 'DD/MM/YYYY': return `${dd}/${mm}/${yyyy}`;
    case 'MM/DD/YYYY': return `${mm}/${dd}/${yyyy}`;
    case 'YYYY/MM/DD': return `${yyyy}/${mm}/${dd}`;
  }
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
  const [dateFormat, setDateFormatState] = useState<DateFormat>('DD/MM/YYYY');
  const [panelOrder, setPanelOrderState] = useState<PanelId[]>(DEFAULT_PANEL_ORDER);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    const s = loadSettings();
    startTransition(() => {
      setLanguageState(s.language);
      setCurrencyState(s.currency);
      setThemeModeState(s.themeMode);
      setDateFormatState(s.dateFormat);
      setPanelOrderState(s.panelOrder);
      setLoaded(true);
    });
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

  const setDateFormat = useCallback((fmt: DateFormat) => {
    setDateFormatState(fmt);
    const current = loadSettings();
    saveSettings({ ...current, dateFormat: fmt });
  }, []);

  const setPanelOrder = useCallback((order: PanelId[]) => {
    setPanelOrderState(order);
    const current = loadSettings();
    saveSettings({ ...current, panelOrder: order });
  }, []);

  const formatDate = useCallback((date: string | Date) => {
    const d = typeof date === 'string' ? new Date(date) : date;
    return applyDateFormat(d, dateFormat);
  }, [dateFormat]);

  if (!loaded) return null;

  return (
    <SettingsContext.Provider value={{ language, currency, themeMode, dateFormat, panelOrder, setLanguage, setCurrency, setThemeMode, setDateFormat, setPanelOrder, formatDate }}>
      {children}
    </SettingsContext.Provider>
  );
}

export function useSettings() {
  const ctx = useContext(SettingsContext);
  if (!ctx) throw new Error('useSettings must be used within SettingsProvider');
  return ctx;
}
