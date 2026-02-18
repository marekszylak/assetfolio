'use client';

import { useState } from 'react';
import {
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  TextField,
  Button,
} from '@mui/material';
import { useTranslation } from '@/hooks/useTranslation';

interface CreatePortfolioDialogProps {
  open: boolean;
  onClose: () => void;
  onCreate: (name: string) => Promise<void>;
}

export function CreatePortfolioDialog({ open, onClose, onCreate }: CreatePortfolioDialogProps) {
  const { t } = useTranslation();
  const [name, setName] = useState('');

  const handleCreate = async () => {
    if (!name.trim()) return;
    await onCreate(name.trim());
    setName('');
    onClose();
  };

  const handleClose = () => {
    setName('');
    onClose();
  };

  return (
    <Dialog open={open} onClose={handleClose} maxWidth="xs" fullWidth>
      <DialogTitle>{t('newPortfolioTitle')}</DialogTitle>
      <DialogContent>
        <TextField
          autoFocus
          label={t('portfolioNameLabel')}
          fullWidth
          value={name}
          onChange={(e) => setName(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && handleCreate()}
          sx={{ mt: 1 }}
        />
      </DialogContent>
      <DialogActions>
        <Button onClick={handleClose}>{t('cancel')}</Button>
        <Button onClick={handleCreate} variant="contained" disabled={!name.trim()}>
          {t('create')}
        </Button>
      </DialogActions>
    </Dialog>
  );
}
