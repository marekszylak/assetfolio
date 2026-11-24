import type { ReactNode } from 'react';
import { act, renderHook } from '@testing-library/react';
import { SettingsProvider, useSettings } from '@/contexts/SettingsContext';
import en from '@/i18n/en';
import pl from '@/i18n/pl';
import { polishPluralForm, useTranslation } from '../useTranslation';

const wrapper = ({ children }: { children: ReactNode }) => <SettingsProvider>{children}</SettingsProvider>;

describe('polishPluralForm', () => {
  it.each([
    [1, 'one'],
    [2, 'few'],
    [4, 'few'],
    [5, 'many'],
    [12, 'many'],
    [14, 'many'],
    [22, 'few'],
    [25, 'many'],
    [0, 'many'],
  ])('%i -> %s', (count, form) => {
    expect(polishPluralForm(count)).toBe(form);
  });
});

describe('dictionaries', () => {
  it('Polish dictionary defines every English key', () => {
    expect(Object.keys(pl).sort()).toEqual(Object.keys(en).sort());
  });
});

describe('useTranslation', () => {
  beforeEach(() => localStorage.clear());

  it('switches language at runtime', () => {
    const { result } = renderHook(() => ({ i18n: useTranslation(), settings: useSettings() }), { wrapper });

    expect(result.current.i18n.t('logout')).toBe(en.logout);

    act(() => result.current.settings.setLanguage('pl'));

    expect(result.current.i18n.language).toBe('pl');
    expect(result.current.i18n.t('logout')).toBe(pl.logout);
    expect(result.current.i18n.tPlural(3, 'chartAssetOne', 'chartAssetFew', 'chartAssetMany')).toBe(pl.chartAssetFew);
  });
});
