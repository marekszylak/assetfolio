'use client';

import { Card, CardContent, CardActions, Box, Typography, Button, IconButton, Chip, Stack } from '@mui/material';
import DeleteIcon from '@mui/icons-material/Delete';
import FolderOpenIcon from '@mui/icons-material/FolderOpen';
import { useTranslation } from '@/hooks/useTranslation';
import type { Portfolio, AssetType } from '@/store/apiSlice';
import { TYPE_CHIP_COLORS, TYPE_LABEL_KEYS } from './assetTypeStyles';

interface PortfolioCardProps {
  portfolio: Portfolio;
  onManage: (portfolio: Portfolio) => void;
  onDelete: (id: string) => void;
}

export function PortfolioCard({ portfolio, onManage, onDelete }: PortfolioCardProps) {
  const { t } = useTranslation();

  // Count assets by type
  const typeCounts = portfolio.assets.reduce<Partial<Record<AssetType, number>>>((acc, a) => {
    acc[a.type] = (acc[a.type] ?? 0) + 1;
    return acc;
  }, {});

  return (
    <Card sx={{ cursor: 'pointer' }} onClick={() => onManage(portfolio)}>
      <CardContent sx={{ pb: 1 }}>
        <Box display="flex" justifyContent="space-between" alignItems="flex-start">
          <Box display="flex" alignItems="center" gap={1.5}>
            <FolderOpenIcon sx={{ color: 'primary.main', fontSize: 28 }} />
            <Box>
              <Typography variant="h6" component="h3" sx={{ lineHeight: 1.3 }}>{portfolio.name}</Typography>
              <Typography variant="body2" color="text.secondary">
                {portfolio.assets.length} {t('portfolioAssets')}
              </Typography>
            </Box>
          </Box>
          <CardActions sx={{ p: 0, gap: 0.5 }}>
            <Button size="small" variant="outlined" onClick={(e) => { e.stopPropagation(); onManage(portfolio); }}>
              {t('portfolioManage')}
            </Button>
            <IconButton
              size="small"
              color="error"
              onClick={(e) => { e.stopPropagation(); onDelete(portfolio.id); }}
              aria-label={`${t('deletePortfolioLabel')}: ${portfolio.name}`}
              sx={{ '&:hover': { bgcolor: 'error.light', color: 'white' } }}
            >
              <DeleteIcon fontSize="small" />
            </IconButton>
          </CardActions>
        </Box>
        {portfolio.assets.length > 0 && (
          <Stack direction="row" spacing={0.75} sx={{ mt: 1.5 }} flexWrap="wrap" useFlexGap>
            {(Object.entries(typeCounts) as [AssetType, number][]).map(([type, count]) => (
              <Chip
                key={type}
                // Type name in text, not only colour (WCAG 1.4.1); text uses theme colour for contrast (WCAG 1.4.3)
                label={`${t(TYPE_LABEL_KEYS[type])}: ${count}`}
                size="small"
                sx={{
                  bgcolor: TYPE_CHIP_COLORS[type] + '18',
                  color: 'text.primary',
                  fontWeight: 600,
                  fontSize: '0.75rem',
                  height: 24,
                  '& .MuiChip-label': { px: 1 },
                  borderLeft: `3px solid ${TYPE_CHIP_COLORS[type]}`,
                  borderRadius: 1,
                }}
              />
            ))}
          </Stack>
        )}
      </CardContent>
    </Card>
  );
}
