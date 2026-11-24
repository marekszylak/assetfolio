'use client';

import { useMemo } from 'react';
import { ThemeProvider, createTheme } from '@mui/material/styles';
import CssBaseline from '@mui/material/CssBaseline';
import GlobalStyles from '@mui/material/GlobalStyles';
import useMediaQuery from '@mui/material/useMediaQuery';
import { useSettings } from '@/contexts/SettingsContext';
import lightBg from '@/assets/light.jpg';
import darkBg from '@/assets/dark.jpeg';

const typography = {
  fontFamily: '"Inter", "Roboto", "Helvetica", "Arial", sans-serif',
  h4: { fontWeight: 700, letterSpacing: '-0.02em' },
  h5: { fontWeight: 700, letterSpacing: '-0.01em' },
  h6: { fontWeight: 600 },
  subtitle2: { fontWeight: 600 },
  button: { textTransform: 'none' as const, fontWeight: 600 },
};

function createAppTheme(mode: 'light' | 'dark') {
  const isLight = mode === 'light';
  const primaryColor = isLight ? '#000959' : '#d4af37';

  return createTheme({
    palette: {
      mode,
      primary: { main: primaryColor },
      secondary: { main: '#f50057' },
      background: isLight
        ? { default: 'transparent', paper: 'rgba(255,255,255,0.90)' }
        : { default: 'transparent', paper: 'rgba(20,20,20,0.90)' },
      divider: isLight ? 'rgba(0,0,0,0.1)' : 'rgba(255,255,255,0.08)',
    },
    typography,
    shape: { borderRadius: 12 },
    components: {
      MuiCard: {
        styleOverrides: {
          root: {
            borderRadius: 16,
            border: isLight
              ? '1px solid rgba(0,0,0,0.08)'
              : '1px solid rgba(255,255,255,0.06)',
            boxShadow: isLight
              ? '0 2px 12px rgba(0,0,0,0.06)'
              : '0 2px 12px rgba(0,0,0,0.5)',
            transition: 'box-shadow 0.25s ease, transform 0.25s ease, border-color 0.25s ease',
            '&:hover': {
              boxShadow: isLight
                ? '0 6px 24px rgba(0,0,0,0.1)'
                : '0 6px 24px rgba(212,175,55,0.15)',
              borderColor: isLight
                ? 'rgba(0,0,0,0.12)'
                : 'rgba(212,175,55,0.2)',
            },
          },
        },
      },
      MuiButton: {
        styleOverrides: {
          root: {
            borderRadius: 10,
            padding: '8px 20px',
          },
          contained: {
            boxShadow: 'none',
            '&:hover': {
              boxShadow: isLight
                ? '0 4px 12px rgba(63,81,181,0.3)'
                : '0 4px 12px rgba(212,175,55,0.35)',
            },
          },
        },
      },
      MuiPaper: {
        styleOverrides: {
          root: {
            borderRadius: 16,
            border: isLight
              ? '1px solid rgba(0,0,0,0.08)'
              : '1px solid rgba(255,255,255,0.06)',
            ...(isLight ? {} : { backgroundImage: 'none' }),
          },
        },
      },
      MuiDialog: {
        styleOverrides: {
          paper: {
            borderRadius: 16,
            border: isLight
              ? '1px solid rgba(0,0,0,0.1)'
              : '1px solid rgba(255,255,255,0.08)',
            backgroundColor: isLight ? '#ffffff' : '#1a1a1a',
          },
        },
      },
      MuiTooltip: {
        styleOverrides: {
          tooltip: {
            backgroundColor: isLight ? '#424242' : '#1a1a1a',
            color: '#fff',
            border: isLight
              ? '1px solid rgba(0,0,0,0.12)'
              : '1px solid rgba(255,255,255,0.12)',
            boxShadow: '0 4px 16px rgba(0,0,0,0.3)',
          },
          arrow: {
            color: isLight ? '#424242' : '#1a1a1a',
          },
        },
      },
      MuiAppBar: {
        styleOverrides: {
          root: {
            boxShadow: isLight
              ? '0 1px 8px rgba(0,0,0,0.08)'
              : '0 1px 8px rgba(0,0,0,0.5)',
          },
        },
      },
      MuiToggleButton: {
        styleOverrides: {
          root: isLight
            ? {}
            : {
                '&.Mui-selected': {
                  backgroundColor: 'rgba(212,175,55,0.15)',
                  color: '#d4af37',
                  '&:hover': {
                    backgroundColor: 'rgba(212,175,55,0.25)',
                  },
                },
              },
        },
      },
      MuiMenu: {
        styleOverrides: {
          paper: {
            backgroundColor: isLight ? '#ffffff' : '#1a1a1a',
          },
        },
      },
      MuiAutocomplete: {
        styleOverrides: {
          paper: {
            backgroundColor: isLight ? '#ffffff' : '#1a1a1a',
          },
        },
      },
      MuiPopover: {
        styleOverrides: {
          paper: {
            backgroundColor: isLight ? '#ffffff' : '#1a1a1a',
          },
        },
      },
      MuiDrawer: {
        styleOverrides: {
          paper: isLight
            ? {
              backgroundImage: 'none',
              backgroundColor: '#FFFFFF',
              borderLeft: '1px solid rgba(0,0,0,0.08)',
            }
            : {
                backgroundImage: 'none',
                backgroundColor: '#141414',
                borderLeft: '1px solid rgba(255,255,255,0.06)',
              },
        },
      },
      MuiInputBase: {
        styleOverrides: {
          root: {
            backgroundColor: isLight ? 'rgba(255,255,255,0.90)' : 'rgba(20,20,20,0.90)',
          },
        },
      },
    },
  });
}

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
