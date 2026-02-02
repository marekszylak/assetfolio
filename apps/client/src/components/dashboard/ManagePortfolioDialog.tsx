'use client';

import {
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Button,
  Typography,
} from '@mui/material';
import { AssetForm, DEFAULT_ASSET_FORM, type AssetFormState } from './AssetForm';
import { AssetTable } from './AssetTable';
import type { Portfolio, AssetType } from '@/store/apiSlice';

interface ManagePortfolioDialogProps {
  portfolio: Portfolio | null;
  onClose: () => void;
  onAddAsset: (params: {
    portfolioId: string;
    type: AssetType;
    symbol: string;
    amount: number;
    currency?: string;
    description?: string;
  }) => Promise<void>;
  onDeleteAsset: (portfolioId: string, assetId: string) => void;
  assetForm: AssetFormState;
  onAssetFormChange: (form: AssetFormState) => void;
  isAdding?: boolean;
}

export function ManagePortfolioDialog({
  portfolio,
  onClose,
  onAddAsset,
  onDeleteAsset,
  assetForm,
  onAssetFormChange,
  isAdding,
}: ManagePortfolioDialogProps) {
  if (!portfolio) return null;

  const handleAddAsset = async () => {
    const amount = parseFloat(assetForm.amount);
    if (!assetForm.symbol.trim() || isNaN(amount) || amount <= 0) return;

    await onAddAsset({
      portfolioId: portfolio.id,
      type: assetForm.type,
      symbol: assetForm.symbol.toUpperCase(),
      amount,
      currency: assetForm.currency || undefined,
      description: assetForm.description.trim() || undefined,
    });
    onAssetFormChange(DEFAULT_ASSET_FORM);
  };

  return (
    <Dialog open={!!portfolio} onClose={onClose} maxWidth="md" fullWidth>
      <DialogTitle>{portfolio.name} – assets</DialogTitle>
      <DialogContent>
        <Typography variant="subtitle2" sx={{ mt: 1, mb: 2 }}>
          Add asset
        </Typography>
        <AssetForm
          form={assetForm}
          onChange={onAssetFormChange}
          onSubmit={handleAddAsset}
          disabled={isAdding}
        />
        <AssetTable
          assets={portfolio.assets}
          onDelete={onDeleteAsset}
          portfolioId={portfolio.id}
        />
      </DialogContent>
      <DialogActions>
        <Button onClick={onClose}>Close</Button>
      </DialogActions>
    </Dialog>
  );
}
