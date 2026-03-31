'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  Drawer,
  Box,
  Typography,
  ToggleButtonGroup,
  ToggleButton,
  FormControl,
  Select,
  MenuItem,
  Button,
  Divider,
  IconButton,
  List,
  ListItem,
  ListItemText,
} from '@mui/material';
import CloseIcon from '@mui/icons-material/Close';
import LogoutIcon from '@mui/icons-material/Logout';
import DeleteForeverIcon from '@mui/icons-material/DeleteForever';
import ArrowUpwardIcon from '@mui/icons-material/ArrowUpward';
import ArrowDownwardIcon from '@mui/icons-material/ArrowDownward';
import DragIndicatorIcon from '@mui/icons-material/DragIndicator';
import { useAuth } from '@/contexts/AuthContext';
import { useSettings, type Language, type Currency, type ThemeMode, type DateFormat, type PanelId } from '@/contexts/SettingsContext';
import { useNotification } from '@/contexts/NotificationContext';
import { useTranslation } from '@/hooks/useTranslation';
import { useDeleteAccountMutation } from '@/store/apiSlice';
import { ConfirmDialog } from '@/components/ConfirmDialog';

interface SettingsDrawerProps {
  open: boolean;
  onClose: () => void;
}

export function SettingsDrawer({ open, onClose }: SettingsDrawerProps) {
  const router = useRouter();
  const { signOut } = useAuth();
  const { language, currency, themeMode, dateFormat, panelOrder, setLanguage, setCurrency, setThemeMode, setDateFormat, setPanelOrder } = useSettings();
  const { showNotification } = useNotification();
  const { t } = useTranslation();

  const panelLabels: Record<PanelId, string> = {
    chart: t('panelChart'),
    table: t('panelTable'),
    portfolios: t('panelPortfolios'),
  };

  const movePanel = (index: number, direction: -1 | 1) => {
    const target = index + direction;
    if (target < 0 || target >= panelOrder.length) return;
    const next = [...panelOrder];
    [next[index], next[target]] = [next[target], next[index]];
    setPanelOrder(next);
  };
  const [deleteAccount] = useDeleteAccountMutation();
  const [confirmOpen, setConfirmOpen] = useState(false);

  const handleLogout = async () => {
    onClose();
    await signOut();
    router.replace('/login');
  };

  const handleDeleteAccount = async () => {
    setConfirmOpen(false);
    try {
      await deleteAccount().unwrap();
      showNotification(t('accountDeleted'), 'success');
      await signOut();
      router.replace('/login');
    } catch {
      showNotification(t('errorOccurred'), 'error');
    }
  };

  return (
    <>
      <Drawer anchor="right" open={open} onClose={onClose}>
        <Box sx={{ width: 320, p: 3, height: '100%', display: 'flex', flexDirection: 'column' }}>
          <Box display="flex" justifyContent="space-between" alignItems="center" mb={3}>
            <Typography variant="h6" fontWeight={700}>
              {t('settings')}
            </Typography>
            <IconButton onClick={onClose} size="small">
              <CloseIcon />
            </IconButton>
          </Box>

          {/* Theme */}
          <Typography variant="subtitle2" color="text.secondary" sx={{ mb: 1 }}>
            {t('theme')}
          </Typography>
          <ToggleButtonGroup
            value={themeMode}
            exclusive
            onChange={(_e, val) => val && setThemeMode(val as ThemeMode)}
            fullWidth
            size="small"
            sx={{ mb: 3 }}
          >
            <ToggleButton value="system">{t('themeSystem')}</ToggleButton>
            <ToggleButton value="light">{t('themeLight')}</ToggleButton>
            <ToggleButton value="dark">{t('themeDark')}</ToggleButton>
          </ToggleButtonGroup>

          {/* Language */}
          <Typography variant="subtitle2" color="text.secondary" sx={{ mb: 1 }}>
            {t('language')}
          </Typography>
          <ToggleButtonGroup
            value={language}
            exclusive
            onChange={(_e, val) => val && setLanguage(val as Language)}
            fullWidth
            size="small"
            sx={{ mb: 3 }}
          >
            <ToggleButton value="en">ENG</ToggleButton>
            <ToggleButton value="pl">POL</ToggleButton>
          </ToggleButtonGroup>

          {/* Currency */}
          <Typography variant="subtitle2" color="text.secondary" sx={{ mb: 1 }}>
            {t('currency')}
          </Typography>
          <FormControl fullWidth size="small" sx={{ mb: 3 }}>
            <Select
              value={currency}
              onChange={(e) => setCurrency(e.target.value as Currency)}
            >
              <MenuItem value="USD">USD ($)</MenuItem>
              <MenuItem value="EUR">EUR (&euro;)</MenuItem>
              <MenuItem value="PLN">PLN (z&#322;)</MenuItem>
            </Select>
          </FormControl>

          {/* Date format */}
          <Typography variant="subtitle2" color="text.secondary" sx={{ mb: 1 }}>
            {t('dateFormatLabel')}
          </Typography>
          <FormControl fullWidth size="small" sx={{ mb: 3 }}>
            <Select
              value={dateFormat}
              onChange={(e) => setDateFormat(e.target.value as DateFormat)}
            >
              <MenuItem value="DD/MM/YYYY">DD/MM/YYYY</MenuItem>
              <MenuItem value="MM/DD/YYYY">MM/DD/YYYY</MenuItem>
              <MenuItem value="YYYY/MM/DD">YYYY/MM/DD</MenuItem>
            </Select>
          </FormControl>

          {/* Panel order */}
          <Typography variant="subtitle2" color="text.secondary" sx={{ mb: 0.5 }}>
            {t('panelOrderLabel')}
          </Typography>
          <List disablePadding sx={{ mb: 3 }}>
            {panelOrder.map((id, idx) => (
              <ListItem
                key={id}
                sx={{
                  px: 1,
                  py: 0.5,
                  borderRadius: 1,
                  mb: 0.5,
                  bgcolor: 'action.hover',
                }}
                secondaryAction={
                  <Box>
                    <IconButton
                      size="small"
                      disabled={idx === 0}
                      onClick={() => movePanel(idx, -1)}
                    >
                      <ArrowUpwardIcon fontSize="small" />
                    </IconButton>
                    <IconButton
                      size="small"
                      disabled={idx === panelOrder.length - 1}
                      onClick={() => movePanel(idx, 1)}
                    >
                      <ArrowDownwardIcon fontSize="small" />
                    </IconButton>
                  </Box>
                }
              >
                <DragIndicatorIcon fontSize="small" sx={{ color: 'text.disabled', mr: 1 }} />
                <ListItemText
                  primary={panelLabels[id]}
                  primaryTypographyProps={{ variant: 'body2', fontWeight: 500 }}
                />
              </ListItem>
            ))}
          </List>

          <Divider sx={{ my: 2 }} />

          {/* Actions */}
          <Box sx={{ mt: 'auto', display: 'flex', flexDirection: 'column', gap: 1.5 }}>
            <Button
              variant="outlined"
              startIcon={<LogoutIcon />}
              onClick={handleLogout}
              fullWidth
            >
              {t('logout')}
            </Button>
            <Button
              variant="outlined"
              color="error"
              startIcon={<DeleteForeverIcon />}
              onClick={() => setConfirmOpen(true)}
              fullWidth
            >
              {t('deleteAccount')}
            </Button>
          </Box>
        </Box>
      </Drawer>

      <ConfirmDialog
        open={confirmOpen}
        title={t('deleteAccountConfirmTitle')}
        message={t('deleteAccountConfirmMessage')}
        confirmLabel={t('deleteAccountConfirmButton')}
        cancelLabel={t('cancel')}
        confirmColor="error"
        onConfirm={handleDeleteAccount}
        onCancel={() => setConfirmOpen(false)}
      />
    </>
  );
}
