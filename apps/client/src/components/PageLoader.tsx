'use client';

import { Box, CircularProgress } from '@mui/material';
import { useTranslation } from '@/hooks/useTranslation';

/** Full-area spinner announced to assistive technology as a busy status region. */
export function PageLoader({ minHeight = '80vh' }: { minHeight?: string }) {
  const { t } = useTranslation();
  return (
    <Box display="flex" justifyContent="center" alignItems="center" minHeight={minHeight} role="status" aria-live="polite">
      <CircularProgress aria-label={t('loading')} />
    </Box>
  );
}
