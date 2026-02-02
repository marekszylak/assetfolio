'use client';

import { Box, Typography, Card, CardContent, Button, Grid, Alert } from '@mui/material';
import AddIcon from '@mui/icons-material/Add';
import AccountBalanceWalletIcon from '@mui/icons-material/AccountBalanceWallet';
import { PortfolioCard } from './PortfolioCard';
import type { Portfolio } from '@/store/apiSlice';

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
  return (
    <Box>
      {Boolean(error) && (
        <Alert severity="error" sx={{ mb: 2 }}>
          API connection error
        </Alert>
      )}

      {!portfolios.length ? (
        <Card>
          <CardContent sx={{ textAlign: 'center', py: 6 }}>
            <AccountBalanceWalletIcon sx={{ fontSize: 64, color: 'grey.400', mb: 2 }} />
            <Typography variant="h6" color="text.secondary">
              You don&apos;t have any portfolios yet
            </Typography>
            <Typography variant="body2" color="text.secondary" sx={{ mt: 1 }}>
              Create your first portfolio and add assets (stocks, crypto, cash, metals)
            </Typography>
            <Button
              variant="contained"
              startIcon={<AddIcon />}
              onClick={onCreateClick}
              sx={{ mt: 3 }}
            >
              Create portfolio
            </Button>
          </CardContent>
        </Card>
      ) : (
        <Grid container spacing={3}>
          {portfolios.map((p) => (
            <Grid size={{ xs: 12 }} key={p.id}>
              <PortfolioCard portfolio={p} onManage={onManage} onDelete={onDelete} />
            </Grid>
          ))}
        </Grid>
      )}
    </Box>
  );
}
