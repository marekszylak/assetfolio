'use client';
import { Authenticator } from '@aws-amplify/ui-react';
import '@aws-amplify/ui-react/styles.css';
import {
  Box,
  Container,
  Typography,
  CircularProgress,
  Paper,
  ToggleButtonGroup,
  ToggleButton,
  Stack,
  useTheme,
  Alert,
  Button,
} from '@mui/material';
import type { SxProps, Theme } from '@mui/material/styles';
import LightModeIcon from '@mui/icons-material/LightMode';
import DarkModeIcon from '@mui/icons-material/DarkMode';
import SettingsBrightnessIcon from '@mui/icons-material/SettingsBrightness';
import { useRouter } from 'next/navigation';
import { useEffect } from 'react';
import { keyframes } from '@emotion/react';
import { useAuth } from '@/contexts/AuthContext';
import { useSettings, type Language, type ThemeMode } from '@/contexts/SettingsContext';
import { useTranslation } from '@/hooks/useTranslation';
import { MAIN_CONTENT_ID } from '@/components/a11y/SkipLink';
import { IS_LOCAL_AUTH, LOCAL_DEMO_EMAIL } from '@/lib/authMode';
import goldVault from '@/assets/gold_vault.jpg';
import silverVault from '@/assets/silver_vault.jpg';

const fadeInOutIn = keyframes`
  0%   { opacity: 0; }
  100% { opacity: 1; }
`;

function RedirectAfterLogin() {
  const router = useRouter();
  const { refresh } = useAuth();
  const { t } = useTranslation();

  useEffect(() => {
    refresh().then(() => router.replace('/'));
  }, [router, refresh]);

  return (
    <Box sx={{ py: 4, textAlign: 'center' }} role="status">
      <CircularProgress aria-hidden />
      <Typography sx={{ mt: 2 }} color="text.secondary">{t('loginRedirecting')}</Typography>
    </Box>
  );
}

/** Local auth mode: one-click demo session instead of the Cognito Authenticator. */
function LocalSignIn() {
  const { signInLocal } = useAuth();
  const { t } = useTranslation();
  return (
    <Stack spacing={2} alignItems="center">
      <Alert severity="info" sx={{ textAlign: 'left' }}>
        {t('loginLocalNotice')}
      </Alert>
      <Button variant="contained" size="large" onClick={signInLocal}>
        {t('loginLocalButton')}
      </Button>
      <Typography variant="caption" color="text.secondary">
        {LOCAL_DEMO_EMAIL}
      </Typography>
    </Stack>
  );
}

export default function LoginPage() {
  const router = useRouter();
  const { user } = useAuth();
  const { t } = useTranslation();
  const { language, themeMode, setLanguage, setThemeMode } = useSettings();
  const theme = useTheme();
  const isDark = theme.palette.mode === 'dark';

  useEffect(() => {
    if (user) router.replace('/');
  }, [user, router]);

  const vaultSrc = isDark ? goldVault.src : silverVault.src;

  return (
    <Box
      sx={{
        minHeight: '100vh',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        position: 'relative',
      }}
    >
      <title>{t('pageTitleLogin')}</title>
      <Stack
        direction="row"
        spacing={1}
        sx={{
          position: 'absolute',
          top: 16,
          right: 16,
          zIndex: 1,
        }}
      >
        <ToggleButtonGroup
          aria-label={t('language')}
          value={language}
          exclusive
          onChange={(_e, val) => val && setLanguage(val as Language)}
          size="small"
          sx={{
            bgcolor: 'background.paper',
            '& .MuiToggleButton-root': { px: 1.5, py: 0.5, fontSize: '0.8rem', fontWeight: 600 },
          }}
        >
          <ToggleButton value="en" lang="en" aria-label="EN – English">EN</ToggleButton>
          <ToggleButton value="pl" lang="pl" aria-label="PL – Polski">PL</ToggleButton>
        </ToggleButtonGroup>

        <ToggleButtonGroup
          aria-label={t('theme')}
          value={themeMode}
          exclusive
          onChange={(_e, val) => val && setThemeMode(val as ThemeMode)}
          size="small"
          sx={{
            bgcolor: 'background.paper',
            '& .MuiToggleButton-root': { px: 1, py: 0.5 },
          }}
        >
          <ToggleButton value="system" aria-label={t('themeSystem')}>
            <SettingsBrightnessIcon fontSize="small" />
          </ToggleButton>
          <ToggleButton value="light" aria-label={t('themeLight')}>
            <LightModeIcon fontSize="small" />
          </ToggleButton>
          <ToggleButton value="dark" aria-label={t('themeDark')}>
            <DarkModeIcon fontSize="small" />
          </ToggleButton>
        </ToggleButtonGroup>
      </Stack>

      <Container component="main" id={MAIN_CONTENT_ID} tabIndex={-1} sx={{ outline: 'none' }}>
        <Paper
          sx={{
            p: { xs: 3, sm: 5 },
            textAlign: 'center',
            position: 'relative',
            overflow: 'hidden',
            '&::before': {
              content: '""',
              position: 'absolute',
              inset: 0,
              backgroundImage: `url(${vaultSrc})`,
              backgroundSize: 'cover',
              backgroundPosition: 'center',
              zIndex: 0,
              pointerEvents: 'none',
              animation: `${fadeInOutIn} 0.5s ease-in-out`,
            },
            '& > *': { position: 'relative', zIndex: 1 },
          }}
        >
          <Box
            key={theme.palette.mode}
            sx={{
              p: { xs: 3, sm: 5 },
              backgroundColor: isDark ? 'rgba(20,20,20,0.97)' : 'rgba(255,255,255,0.95)',
              border: isDark ? '1px solid rgba(255,255,255,0.06)' : '1px solid rgba(0,0,0,0.08)',
              boxShadow: isDark ? '0 2px 12px rgba(0,0,0,0.5)' : '0 2px 12px rgba(0,0,0,0.06)',
              padding: 6,
              maxWidth: 800,
              margin: '0 auto 0 auto',
              animation: `${fadeInOutIn} 7s ease-in-out`,
            }}
          >
            <Typography variant="h4" component="h1" gutterBottom color="primary" fontWeight={700}>
              {t('loginWelcome')}
            </Typography>
            <Typography variant="body2" color="text.secondary" sx={{ mb: 3 }}>
              {IS_LOCAL_AUTH
                ? t('loginSubtitleLocal')
                : process.env.NEXT_PUBLIC_AWS_COGNITO_DOMAIN
                  ? t('loginSubtitleGoogle')
                  : t('loginSubtitle')}
            </Typography>
            {IS_LOCAL_AUTH ? (
              <LocalSignIn />
            ) : (
            <Box
              sx={{
                '--amplify-colors-background-primary': isDark ? 'rgba(20,20,20,0.97)' : 'rgba(255,255,255,0.95)',
                '--amplify-colors-background-secondary': isDark ? 'rgba(35,35,35,0.95)' : 'rgba(245,245,245,0.9)',
                '--amplify-colors-background-tertiary': isDark ? 'rgba(45,45,45,0.9)' : 'rgba(235,235,235,0.9)',

                '--amplify-colors-font-primary': theme.palette.text.primary,
                '--amplify-colors-font-secondary': theme.palette.text.secondary,
                '--amplify-colors-font-interactive': theme.palette.primary.main,

                '--amplify-colors-brand-primary-10': isDark ? 'rgba(212,175,55,0.1)' : 'rgba(63,81,181,0.1)',
                '--amplify-colors-brand-primary-80': theme.palette.primary.main,
                '--amplify-colors-brand-primary-90': theme.palette.primary.dark,
                '--amplify-colors-brand-primary-100': theme.palette.primary.dark,

                '--amplify-colors-border-primary': theme.palette.divider,
                '--amplify-colors-border-secondary': theme.palette.divider,
                '--amplify-colors-border-focus': theme.palette.primary.main,

                '--amplify-colors-overlay-10': isDark ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.05)',
                '--amplify-colors-overlay-20': isDark ? 'rgba(255,255,255,0.1)' : 'rgba(0,0,0,0.1)',

                '--amplify-components-authenticator-router-border-color': 'transparent',
                '--amplify-components-authenticator-router-background-color': 'transparent',
                '--amplify-components-authenticator-router-box-shadow': 'none',

                '--amplify-components-button-primary-background-color': theme.palette.primary.main,
                '--amplify-components-button-primary-hover-background-color': theme.palette.primary.dark,
                '--amplify-components-button-primary-color': '#fff',

                '--amplify-components-button-background-color': isDark ? 'rgba(50,50,50,0.9)' : 'rgba(240,240,240,0.9)',
                '--amplify-components-button-color': theme.palette.text.primary,
                '--amplify-components-button-border-color': theme.palette.divider,
                '--amplify-components-button-hover-background-color': isDark ? 'rgba(60,60,60,0.95)' : 'rgba(230,230,230,0.95)',
                '--amplify-components-button-hover-border-color': theme.palette.divider,
                '--amplify-components-button-hover-color': theme.palette.text.primary,

                '--amplify-components-button-link-color': theme.palette.primary.main,
                '--amplify-components-button-link-hover-color': theme.palette.primary.dark,
                '--amplify-components-button-link-hover-background-color': 'transparent',

                '--amplify-components-fieldcontrol-border-color': isDark ? 'rgba(255,255,255,0.15)' : theme.palette.divider,
                '--amplify-components-fieldcontrol-color': theme.palette.text.primary,
                '--amplify-components-fieldcontrol-background-color': isDark ? 'rgba(30,30,30,0.9)' : '#fff',
                '--amplify-components-fieldcontrol-focus-border-color': theme.palette.primary.main,

                '--amplify-components-field-label-color': theme.palette.text.secondary,

                '--amplify-components-tabs-item-active-border-color': theme.palette.primary.main,
                '--amplify-components-tabs-item-active-color': theme.palette.primary.main,
                '--amplify-components-tabs-item-color': theme.palette.text.secondary,
                '--amplify-components-tabs-item-hover-color': theme.palette.text.primary,
                '--amplify-components-tabs-item-background-color': 'transparent',
                '--amplify-components-tabs-border-color': theme.palette.divider,

                '--amplify-components-heading-color': theme.palette.text.primary,
                '--amplify-components-text-color': theme.palette.text.secondary,

                '--amplify-radii-small': '10px',
                '--amplify-radii-medium': '12px',
              } as SxProps<Theme>}
            >
              <Authenticator
                socialProviders={
                  process.env.NEXT_PUBLIC_AWS_COGNITO_DOMAIN ? ['google'] : []
                }
                loginMechanisms={['email']}
                signUpAttributes={['email']}
              >
                <RedirectAfterLogin />
              </Authenticator>
            </Box>
            )}
          </Box>
        </Paper>
      </Container>
    </Box>
  );
}
