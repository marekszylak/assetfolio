'use client';

import {
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Paper,
  IconButton,
  Typography,
  Fade,
  Box,
} from '@mui/material';
import { visuallyHidden } from '@/lib/a11y';
import DeleteIcon from '@mui/icons-material/Delete';
import EditIcon from '@mui/icons-material/Edit';
import { useTranslation } from '@/hooks/useTranslation';
import { useSettings } from '@/contexts/SettingsContext';
import type { Asset } from '@/store/apiSlice';
import { TYPE_LABEL_KEYS } from './assetTypeStyles';

interface AssetTableProps {
  assets: Asset[];
  onDelete: (portfolioId: string, assetId: string) => void;
  onEdit: (asset: Asset) => void;
  portfolioId: string;
}

export function AssetTable({ assets, onDelete, onEdit, portfolioId }: AssetTableProps) {
  const { t } = useTranslation();
  const { formatDate } = useSettings();

  return (
    <TableContainer component={Paper} sx={{ mt: 3, boxShadow: 'none', border: '1px solid', borderColor: 'divider' }}>
      <Table size="small" aria-label={t('portfolioAssetsTableLabel')}>
        <TableHead>
          <TableRow sx={{ bgcolor: 'action.hover' }}>
            <TableCell><strong>{t('tableSymbol')}</strong></TableCell>
            <TableCell><strong>{t('tableAmount')}</strong></TableCell>
            <TableCell><strong>{t('tableType')}</strong></TableCell>
            <TableCell><strong>{t('tableDate')}</strong></TableCell>
            <TableCell><strong>{t('tableDescription')}</strong></TableCell>
            <TableCell align="right">
              <Box component="span" sx={visuallyHidden}>{t('actionsColumn')}</Box>
            </TableCell>
          </TableRow>
        </TableHead>
        <TableBody>
          {assets.map((a, i) => (
            <Fade in key={a.id} timeout={200 + i * 50}>
              <TableRow
                sx={{
                  '&:hover': { bgcolor: 'action.hover' },
                  transition: 'background-color 0.15s ease',
                }}
              >
                <TableCell sx={{ fontWeight: 600 }}>{a.symbol}</TableCell>
                <TableCell>{a.amount}</TableCell>
                <TableCell>{t(TYPE_LABEL_KEYS[a.type])}</TableCell>
                <TableCell>{formatDate(a.purchaseDate)}</TableCell>
                <TableCell sx={{ color: a.description ? 'text.primary' : 'text.secondary' }}>
                  {a.description || '—'}
                </TableCell>
                <TableCell align="right" sx={{ whiteSpace: 'nowrap' }}>
                  <IconButton
                    size="small"
                    onClick={() => onEdit(a)}
                    aria-label={`${t('actionEdit')}: ${a.symbol}`}
                    sx={{ '&:hover': { bgcolor: 'primary.light', color: 'white' }, mr: 0.5 }}
                  >
                    <EditIcon fontSize="small" />
                  </IconButton>
                  <IconButton
                    size="small"
                    color="error"
                    onClick={() => onDelete(portfolioId, a.id)}
                    aria-label={`${t('actionDelete')}: ${a.symbol}`}
                    sx={{ '&:hover': { bgcolor: 'error.light', color: 'white' } }}
                  >
                    <DeleteIcon fontSize="small" />
                  </IconButton>
                </TableCell>
              </TableRow>
            </Fade>
          ))}
        </TableBody>
      </Table>
      {assets.length === 0 && (
        <Typography variant="body2" color="text.secondary" sx={{ py: 3, textAlign: 'center' }}>
          {t('tableNoAssets')}
        </Typography>
      )}
    </TableContainer>
  );
}
