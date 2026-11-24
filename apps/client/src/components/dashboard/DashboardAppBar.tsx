'use client';

import { useState } from 'react';
import { AppBar, Toolbar, Typography, IconButton, Box, Avatar, useTheme } from '@mui/material';
import SettingsIcon from '@mui/icons-material/Settings';
import { useAuth } from '@/contexts/AuthContext';
import { useTranslation } from '@/hooks/useTranslation';
import { SettingsDrawer } from './SettingsDrawer';

export function DashboardAppBar() {
  const { user } = useAuth();
  const { t } = useTranslation();
  const [settingsOpen, setSettingsOpen] = useState(false);
  const theme = useTheme();
  const isDark = theme.palette.mode === 'dark';

  const email = user?.signInDetails?.loginId ?? '';
  const initial = email ? email[0].toUpperCase() : '?';

  return (
    <>
      <AppBar
        position="sticky"
        sx={{
          borderRadius: 0,
          bgcolor: isDark ? 'rgba(20,20,20,0.95)' : 'rgba(255,255,255,0.95)',
          backgroundImage: 'none',
          color: isDark ? '#fff' : theme.palette.text.primary,
          borderBottom: isDark
            ? '1px solid rgba(255,255,255,0.06)'
            : '1px solid rgba(0,0,0,0.08)',
        }}
      >
        <Toolbar sx={{ justifyContent: 'space-between' }}>
          <Typography
            variant="h4"
            component="h1"
            fontWeight={900}
            letterSpacing="0.04em"
            color="primary"
          >
            {t('appName')}
          </Typography>
          <Box display="flex" alignItems="center" gap={1.5}>
            {email && (
              <Box display="flex" alignItems="center" gap={1}>
                <Avatar
                  aria-hidden
                  sx={{
                    width: 30,
                    height: 30,
                    fontSize: 14,
                    bgcolor: isDark ? 'rgba(212,175,55,0.2)' : 'rgba(63,81,181,0.15)',
                    color: 'primary.main',
                  }}
                >
                  {initial}
                </Avatar>
                <Typography variant="body2" sx={{ opacity: 0.85, display: { xs: 'none', sm: 'block' } }}>
                  {email}
                </Typography>
              </Box>
            )}
            <IconButton
              onClick={() => setSettingsOpen(true)}
              aria-label={t('openSettings')}
              aria-haspopup="dialog"
              aria-expanded={settingsOpen}
              size="small"
              sx={{ color: theme.palette.primary.main }}
            >
              <SettingsIcon sx={{ fontSize: "2rem" }} />
            </IconButton>
          </Box>
        </Toolbar>
      </AppBar>
      <SettingsDrawer open={settingsOpen} onClose={() => setSettingsOpen(false)} />
    </>
  );
}
