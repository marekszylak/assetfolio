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
} from '@mui/material';
import DeleteIcon from '@mui/icons-material/Delete';
import { ASSET_TYPES } from '@/constants/assetTypes';
import type { Asset } from '@/store/apiSlice';

interface AssetTableProps {
  assets: Asset[];
  onDelete: (portfolioId: string, assetId: string) => void;
  portfolioId: string;
}

export function AssetTable({ assets, onDelete, portfolioId }: AssetTableProps) {
  const getTypeLabel = (type: string) =>
    ASSET_TYPES.find((t) => t.value === type)?.label ?? type;

  return (
    <TableContainer component={Paper} sx={{ mt: 3 }}>
      <Table size="small">
        <TableHead>
          <TableRow sx={{ bgcolor: 'grey.100' }}>
            <TableCell>
              <strong>Type</strong>
            </TableCell>
            <TableCell>
              <strong>Symbol</strong>
            </TableCell>
            <TableCell>
              <strong>Amount</strong>
            </TableCell>
            <TableCell>
              <strong>Currency</strong>
            </TableCell>
            <TableCell>
              <strong>Description</strong>
            </TableCell>
            <TableCell align="right" />
          </TableRow>
        </TableHead>
        <TableBody>
          {assets.map((a) => (
            <TableRow key={a.id}>
              <TableCell>{getTypeLabel(a.type)}</TableCell>
              <TableCell>{a.symbol}</TableCell>
              <TableCell>{a.amount}</TableCell>
              <TableCell>{a.currency}</TableCell>
              <TableCell>{a.description || '—'}</TableCell>
              <TableCell align="right">
                <IconButton
                  size="small"
                  color="error"
                  onClick={() => onDelete(portfolioId, a.id)}
                >
                  <DeleteIcon fontSize="small" />
                </IconButton>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
      {assets.length === 0 && (
        <Typography variant="body2" color="text.secondary" sx={{ py: 2, textAlign: 'center' }}>
          No assets yet. Add your first one above.
        </Typography>
      )}
    </TableContainer>
  );
}
