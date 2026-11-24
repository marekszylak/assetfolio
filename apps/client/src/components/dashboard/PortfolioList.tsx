'use client';

import { Box, Typography, Card, CardContent, Button, Grid, Alert, Fade } from '@mui/material';
import AddIcon from '@mui/icons-material/Add';
import AccountBalanceWalletIcon from '@mui/icons-material/AccountBalanceWallet';
import { PortfolioCard } from './PortfolioCard';
import { useTranslation } from '@/hooks/useTranslation';
import type { Portfolio } from '@/store/apiSlice';
import { visuallyHidden } from '@/lib/a11y';

interface PortfolioListProps {
  portfolios: Portfolio[];
  error?: unknown;
  onCreateClick: () => void;
  onManage: (portfolio: Portfolio) => void;
  onDelete: (id: string) => void;
}

export function PortfolioList({
  portfolios,
  error,
  onCreateClick,
  onManage,
  onDelete,
}: PortfolioListProps) {
  const { t } = useTranslation();

  return (
    <Box component="section" aria-labelledby="portfolios-heading">
      <Typography id="portfolios-heading" component="h2" sx={visuallyHidden}>
        {t('myPortfolios')}
      </Typography>
      {Boolean(error) && (
        <Alert severity="error" sx={{ mb: 2 }}>
          {t('portfolioApiError')}
        </Alert>
      )}

      {!portfolios.length ? (
        <Card>
          <CardContent sx={{ textAlign: 'center', py: 8 }}>
            <AccountBalanceWalletIcon sx={{ fontSize: 72, color: 'grey.300', mb: 2 }} />
            <Typography variant="h6" component="p" color="text.secondary">
              {t('portfolioEmpty')}
            </Typography>
            <Typography variant="body2" color="text.secondary" sx={{ mt: 1, mb: 3, maxWidth: 400, mx: 'auto' }}>
              {t('portfolioEmptyHint')}
            </Typography>
            <Button
              variant="contained"
              startIcon={<AddIcon />}
              onClick={onCreateClick}
              size="large"
            >
              {t('portfolioCreate')}
            </Button>
          </CardContent>
        </Card>
      ) : (
        <Grid container spacing={2} sx={{ mb: 3 }}>
          {portfolios.map((p, i) => (
            <Fade in key={p.id} timeout={300 + i * 80}>
              <Grid size={{ xs: 12, md: 6 }}>
                <PortfolioCard portfolio={p} onManage={onManage} onDelete={onDelete} />
              </Grid>
            </Fade>
          ))}
        </Grid>
      )}
    </Box>
  );
}
