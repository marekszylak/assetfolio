import { useMemo, type ReactNode } from 'react';
import type { Decorator, Preview } from '@storybook/nextjs-vite';
import CssBaseline from '@mui/material/CssBaseline';
import { ThemeProvider } from '@mui/material/styles';
import { SettingsProvider, type Language } from '../src/contexts/SettingsContext';
import { createAppTheme } from '../src/theme/createAppTheme';

const SETTINGS_KEY = 'assetfolio_settings';

function AppProviders({ mode, language, children }: { mode: 'light' | 'dark'; language: Language; children: ReactNode }) {
  const theme = useMemo(() => createAppTheme(mode), [mode]);

  // SettingsProvider hydrates from localStorage – seed it so the toolbar drives the language.
  try {
    const current = JSON.parse(localStorage.getItem(SETTINGS_KEY) ?? '{}');
    localStorage.setItem(SETTINGS_KEY, JSON.stringify({ ...current, language }));
  } catch {
    /* storage unavailable */
  }

  return (
    <SettingsProvider key={language}>
      <ThemeProvider theme={theme}>
        <CssBaseline />
        <div style={{ padding: 16, background: mode === 'dark' ? '#121212' : '#f5f5f5', minHeight: '100%' }}>
          {children}
        </div>
      </ThemeProvider>
    </SettingsProvider>
  );
}

/** Wraps every story in the same providers the app uses: MUI theme + settings / i18n. */
const withAppProviders: Decorator = (Story, context) => (
  <AppProviders
    mode={context.globals.theme === 'dark' ? 'dark' : 'light'}
    language={context.globals.locale === 'pl' ? 'pl' : 'en'}
  >
    <Story />
  </AppProviders>
);

const preview: Preview = {
  decorators: [withAppProviders],
  globalTypes: {
    theme: {
      description: 'Colour scheme',
      toolbar: {
        title: 'Theme',
        icon: 'mirror',
        items: [
          { value: 'light', title: 'Light' },
          { value: 'dark', title: 'Dark' },
        ],
        dynamicTitle: true,
      },
    },
    locale: {
      description: 'UI language',
      toolbar: {
        title: 'Language',
        icon: 'globe',
        items: [
          { value: 'en', title: 'English' },
          { value: 'pl', title: 'Polski' },
        ],
        dynamicTitle: true,
      },
    },
  },
  initialGlobals: {
    theme: 'light',
    locale: 'en',
  },
  parameters: {
    layout: 'fullscreen',
    controls: {
      matchers: { color: /(background|color)$/i, date: /Date$/i },
    },
    a11y: {
      // Fail the a11y panel on any WCAG A/AA violation
      test: 'error',
      options: {
        runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'] },
      },
    },
  },
};

export default preview;
