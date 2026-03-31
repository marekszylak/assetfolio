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
import { useTranslation } from '@/hooks/useTranslation';
import type { Portfolio, Asset, AssetType } from '@/store/apiSlice';

interface ManagePortfolioDialogProps {
  portfolio: Portfolio | null;
  onClose: () => void;
  onAddAsset: (params: {
    portfolioId: string;
    type: AssetType;
    symbol: string;
    amount: number;
    purchaseDate?: string;
    description?: string;
  }) => Promise<void>;
  onUpdateAsset: (params: {
    portfolioId: string;
    assetId: string;
    type: AssetType;
    symbol: string;
    amount: number;
    purchaseDate?: string;
    description?: string;
  }) => Promise<void>;
  onDeleteAsset: (portfolioId: string, assetId: string) => void;
  onEditAsset: (asset: Asset) => void;
  editingAsset: Asset | null;
  assetForm: AssetFormState;
  onAssetFormChange: (form: AssetFormState) => void;
  isAdding?: boolean;
}

export function ManagePortfolioDialog({
  portfolio,
  onClose,
  onAddAsset,
  onUpdateAsset,
  onDeleteAsset,
  onEditAsset,
  editingAsset,
  assetForm,
  onAssetFormChange,
  isAdding,
}: ManagePortfolioDialogProps) {
  const { t } = useTranslation();

  if (!portfolio) return null;

  const handleSubmit = async () => {
    const amount = parseFloat(assetForm.amount);
    if (!assetForm.symbol.trim() || isNaN(amount) || amount <= 0) return;

    const payload = {
      portfolioId: portfolio.id,
      type: assetForm.type,
      symbol: assetForm.symbol.toUpperCase(),
      amount,
      purchaseDate: assetForm.purchaseDate || undefined,
      description: assetForm.description.trim() || undefined,
    };

    if (editingAsset) {
      await onUpdateAsset({ ...payload, assetId: editingAsset.id });
    } else {
      await onAddAsset(payload);
    }
    onAssetFormChange(DEFAULT_ASSET_FORM);
  };

  return (
    <Dialog open={!!portfolio} onClose={onClose} maxWidth="md" fullWidth>
      <DialogTitle sx={{ color: 'text.primary' }}>{portfolio.name} – {t('manageAssets')}</DialogTitle>
      <DialogContent>
        <Typography variant="subtitle2" sx={{ mt: 1, mb: 2, color: 'text.secondary' }}>
          {editingAsset ? t('editAssetTitle') : t('addAssetTitle')}
        </Typography>
        <AssetForm
          form={assetForm}
          onChange={onAssetFormChange}
          onSubmit={handleSubmit}
          disabled={isAdding}
          isEditing={!!editingAsset}
        />
        <AssetTable
          assets={portfolio.assets}
          onDelete={onDeleteAsset}
          onEdit={onEditAsset}
          portfolioId={portfolio.id}
        />
      </DialogContent>
      <DialogActions>
        <Button onClick={onClose}>{t('close')}</Button>
      </DialogActions>
    </Dialog>
  );
}
