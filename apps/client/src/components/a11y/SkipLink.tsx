'use client';

import { styled } from '@mui/material/styles';
import { useTranslation } from '@/hooks/useTranslation';

export const MAIN_CONTENT_ID = 'main-content';

const Link = styled('a')(({ theme }) => ({
  position: 'absolute',
  left: theme.spacing(2),
  top: theme.spacing(-10),
  zIndex: theme.zIndex.tooltip + 1,
  padding: theme.spacing(1, 2),
  borderRadius: theme.shape.borderRadius,
  backgroundColor: theme.palette.primary.main,
  color: theme.palette.primary.contrastText,
  fontWeight: 600,
  textDecoration: 'none',
  '&:focus': {
    top: theme.spacing(2),
    outline: `3px solid ${theme.palette.secondary.main}`,
  },
}));

/** First focusable element on the page – lets keyboard users bypass the app bar (WCAG 2.4.1). */
export function SkipLink() {
  const { t } = useTranslation();
  return <Link href={`#${MAIN_CONTENT_ID}`}>{t('skipToContent')}</Link>;
}
