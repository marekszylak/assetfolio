'use client';

import { useState } from 'react';
import { AppBar, Toolbar, Typography, IconButton, Box, Avatar } from '@mui/material';
import SettingsIcon from '@mui/icons-material/Settings';
import { useAuth } from '@/contexts/AuthContext';
import { useTranslation } from '@/hooks/useTranslation';
import { SettingsDrawer } from './SettingsDrawer';

export function DashboardAppBar() {
  const { user } = useAuth();
  const { t } = useTranslation();
  const [settingsOpen, setSettingsOpen] = useState(false);

  const email = user?.signInDetails?.loginId ?? '';
  const initial = email ? email[0].toUpperCase() : '?';

  return (
    <>
      <AppBar
        position="sticky"
        sx={{
          borderRadius: 0,
          bgcolor: '#3f51b5',
          backgroundImage: 'linear-gradient(135deg, #3f51b5 0%, #5c6bc0 100%)',
        }}
      >
        <Toolbar sx={{ justifyContent: 'space-between' }}>
          <Typography variant="h6" fontWeight={700} letterSpacing="-0.01em">
            {t('appName')}
          </Typography>
          <Box display="flex" alignItems="center" gap={1.5}>
            {email && (
              <Box display="flex" alignItems="center" gap={1}>
                <Avatar sx={{ width: 30, height: 30, fontSize: 14, bgcolor: 'rgba(255,255,255,0.2)' }}>
                  {initial}
                </Avatar>
                <Typography variant="body2" sx={{ opacity: 0.85, display: { xs: 'none', sm: 'block' } }}>
                  {email}
                </Typography>
              </Box>
            )}
            <IconButton color="inherit" onClick={() => setSettingsOpen(true)} size="small">
              <SettingsIcon />
            </IconButton>
          </Box>
        </Toolbar>
      </AppBar>
      <SettingsDrawer open={settingsOpen} onClose={() => setSettingsOpen(false)} />
    </>
  );
}
