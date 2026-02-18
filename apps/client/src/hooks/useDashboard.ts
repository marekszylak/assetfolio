'use client';

import { useState, useCallback } from 'react';
import {
  useGetPortfoliosQuery,
  useCreatePortfolioMutation,
  useDeletePortfolioMutation,
  useAddAssetMutation,
  useUpdateAssetMutation,
  useDeleteAssetMutation,
  type Portfolio,
  type Asset,
} from '@/store/apiSlice';
import { DEFAULT_ASSET_FORM, type AssetFormState } from '@/components/dashboard/AssetForm';
import { useNotification } from '@/contexts/NotificationContext';
import { useTranslation } from '@/hooks/useTranslation';

interface ConfirmState {
  open: boolean;
  titleKey: 'confirmDeletePortfolioTitle' | 'confirmDeleteAssetTitle';
  messageKey: 'confirmDeletePortfolioMessage' | 'confirmDeleteAssetMessage';
  onConfirm: () => void;
}

const CONFIRM_CLOSED: ConfirmState = {
  open: false,
  titleKey: 'confirmDeletePortfolioTitle',
  messageKey: 'confirmDeletePortfolioMessage',
  onConfirm: () => {},
};

export function useDashboard() {
  const { t } = useTranslation();
  const { showNotification } = useNotification();
  const { data: portfolios, isLoading, error } = useGetPortfoliosQuery();
  const [createPortfolio, { isLoading: isCreating }] = useCreatePortfolioMutation();
  const [deletePortfolio] = useDeletePortfolioMutation();
  const [addAsset, { isLoading: isAdding }] = useAddAssetMutation();
  const [updateAsset, { isLoading: isUpdating }] = useUpdateAssetMutation();
  const [deleteAsset] = useDeleteAssetMutation();

  const [createOpen, setCreateOpen] = useState(false);
  const [selectedPortfolioId, setSelectedPortfolioId] = useState<string | null>(null);
  const [assetForm, setAssetForm] = useState<AssetFormState>(DEFAULT_ASSET_FORM);
  const [editingAsset, setEditingAsset] = useState<Asset | null>(null);
  const [confirmState, setConfirmState] = useState<ConfirmState>(CONFIRM_CLOSED);

  const selectedPortfolio = selectedPortfolioId
    ? (portfolios ?? []).find((p) => p.id === selectedPortfolioId) ?? null
    : null;

  const handleCreatePortfolio = async (name: string) => {
    try {
      await createPortfolio({ name }).unwrap();
      showNotification(t('portfolioCreated'));
    } catch {
      showNotification(t('errorOccurred'), 'error');
    }
  };

  const handleDeletePortfolio = useCallback(
    (id: string) => {
      setConfirmState({
        open: true,
        titleKey: 'confirmDeletePortfolioTitle',
        messageKey: 'confirmDeletePortfolioMessage',
        onConfirm: async () => {
          setConfirmState(CONFIRM_CLOSED);
          try {
            await deletePortfolio(id).unwrap();
            if (selectedPortfolioId === id) setSelectedPortfolioId(null);
            showNotification(t('portfolioDeleted'));
          } catch {
            showNotification(t('errorOccurred'), 'error');
          }
        },
      });
    },
    [deletePortfolio, selectedPortfolioId, showNotification, t],
  );

  const handleAddAsset = async (params: Parameters<typeof addAsset>[0]) => {
    try {
      await addAsset(params).unwrap();
      setEditingAsset(null);
      showNotification(t('assetAdded'));
    } catch {
      showNotification(t('errorOccurred'), 'error');
    }
  };

  const handleEditAsset = useCallback((asset: Asset) => {
    setEditingAsset(asset);
    setAssetForm({
      type: asset.type,
      symbol: asset.symbol,
      amount: String(asset.amount),
      purchaseDate: asset.purchaseDate ? asset.purchaseDate.slice(0, 10) : '',
      description: asset.description ?? '',
    });
  }, []);

  const handleUpdateAsset = async (params: Parameters<typeof updateAsset>[0]) => {
    try {
      await updateAsset(params).unwrap();
      setEditingAsset(null);
      showNotification(t('assetUpdated'));
    } catch {
      showNotification(t('errorOccurred'), 'error');
    }
  };

  const handleDeleteAsset = useCallback(
    (portfolioId: string, assetId: string) => {
      setConfirmState({
        open: true,
        titleKey: 'confirmDeleteAssetTitle',
        messageKey: 'confirmDeleteAssetMessage',
        onConfirm: async () => {
          setConfirmState(CONFIRM_CLOSED);
          try {
            await deleteAsset({ portfolioId, assetId }).unwrap();
            showNotification(t('assetDeleted'));
          } catch {
            showNotification(t('errorOccurred'), 'error');
          }
        },
      });
    },
    [deleteAsset, showNotification, t],
  );

  const handleCloseConfirm = useCallback(() => {
    setConfirmState(CONFIRM_CLOSED);
  }, []);

  const handleCloseManage = () => {
    setSelectedPortfolioId(null);
    setAssetForm(DEFAULT_ASSET_FORM);
    setEditingAsset(null);
  };

  const selectPortfolio = useCallback((p: Portfolio) => {
    setSelectedPortfolioId(p.id);
  }, []);

  return {
    portfolios: portfolios ?? [],
    isLoading,
    error,
    isCreating,
    isAdding: isAdding || isUpdating,
    createOpen,
    setCreateOpen,
    selectedPortfolio,
    selectPortfolio,
    editingAsset,
    assetForm,
    setAssetForm,
    handleCreatePortfolio,
    handleDeletePortfolio,
    handleAddAsset,
    handleUpdateAsset,
    handleEditAsset,
    handleDeleteAsset,
    handleCloseManage,
    confirmState,
    handleCloseConfirm,
  };
}
