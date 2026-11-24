'use client';

import { useMemo } from 'react';
import { ThemeProvider } from '@mui/material/styles';
import CssBaseline from '@mui/material/CssBaseline';
import GlobalStyles from '@mui/material/GlobalStyles';
import useMediaQuery from '@mui/material/useMediaQuery';
import { useSettings } from '@/contexts/SettingsContext';
import { createAppTheme } from '@/theme/createAppTheme';
import lightBg from '@/assets/light.jpg';
import darkBg from '@/assets/dark.jpeg';

export function AppThemeProvider({ children }: { children: React.ReactNode }) {
  const { themeMode } = useSettings();
  const prefersDark = useMediaQuery('(prefers-color-scheme: dark)');

  const resolvedMode = themeMode === 'system'
    ? (prefersDark ? 'dark' : 'light')
    : themeMode;

  const theme = useMemo(() => createAppTheme(resolvedMode), [resolvedMode]);

  const isLight = resolvedMode === 'light';

  return (
    <ThemeProvider theme={theme}>
      <CssBaseline />
      <GlobalStyles
        styles={{
          body: {
            backgroundImage: isLight ? `url(${lightBg.src})` : `url(${darkBg.src})`,
            backgroundSize: 'cover',
            backgroundPosition: 'center',
            backgroundAttachment: 'fixed',
            backgroundRepeat: 'no-repeat',
            backgroundBlendMode: 'overlay',
            backgroundColor: isLight ? 'rgba(255,255,255,0.5)' : 'rgba(0,0,0,0.5)',
          },
          // Visible keyboard focus for custom interactive SVG elements (WCAG 2.4.7)
          '.chart-focusable:focus-visible': {
            outline: `3px solid ${theme.palette.primary.main}`,
            outlineOffset: 2,
          },
          // Respect the OS "reduce motion" setting (WCAG 2.3.3)
          '@media (prefers-reduced-motion: reduce)': {
            '*, *::before, *::after': {
              animationDuration: '0.01ms !important',
              animationIterationCount: '1 !important',
              transitionDuration: '0.01ms !important',
              scrollBehavior: 'auto !important',
            },
          },
        }}
      />
      {children}
    </ThemeProvider>
  );
}
