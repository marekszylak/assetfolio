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
} from '@mui/material';
import DeleteIcon from '@mui/icons-material/Delete';
import EditIcon from '@mui/icons-material/Edit';
import { useTranslation } from '@/hooks/useTranslation';
import type { Asset, AssetType } from '@/store/apiSlice';
import type { TranslationKey } from '@/i18n/en';

const TYPE_LABEL_KEYS: Record<AssetType, TranslationKey> = {
  STOCK: 'assetStock',
  CRYPTO: 'assetCrypto',
  CASH: 'assetCash',
  METAL: 'assetMetal',
};

interface AssetTableProps {
  assets: Asset[];
  onDelete: (portfolioId: string, assetId: string) => void;
  onEdit: (asset: Asset) => void;
  portfolioId: string;
}

export function AssetTable({ assets, onDelete, onEdit, portfolioId }: AssetTableProps) {
  const { t } = useTranslation();

  return (
    <TableContainer component={Paper} sx={{ mt: 3, boxShadow: 'none', border: '1px solid', borderColor: 'divider' }}>
      <Table size="small">
        <TableHead>
          <TableRow sx={{ bgcolor: 'grey.50' }}>
            <TableCell><strong>{t('tableSymbol')}</strong></TableCell>
            <TableCell><strong>{t('tableAmount')}</strong></TableCell>
            <TableCell><strong>{t('tableType')}</strong></TableCell>
            <TableCell><strong>{t('tableDate')}</strong></TableCell>
            <TableCell><strong>{t('tableDescription')}</strong></TableCell>
            <TableCell align="right" />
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
                <TableCell>{new Date(a.purchaseDate).toLocaleDateString()}</TableCell>
                <TableCell sx={{ color: a.description ? 'text.primary' : 'text.disabled' }}>
                  {a.description || '—'}
                </TableCell>
                <TableCell align="right" sx={{ whiteSpace: 'nowrap' }}>
                  <IconButton
                    size="small"
                    onClick={() => onEdit(a)}
                    sx={{ '&:hover': { bgcolor: 'primary.light', color: 'white' }, mr: 0.5 }}
                  >
                    <EditIcon fontSize="small" />
                  </IconButton>
                  <IconButton
                    size="small"
                    color="error"
                    onClick={() => onDelete(portfolioId, a.id)}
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
