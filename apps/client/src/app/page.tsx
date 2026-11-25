'use client';

import { useState, useMemo, useCallback } from 'react';
import { useDashboard } from '@/hooks/useDashboard';
import {
  AllocationChart,
  DashboardAppBar,
  DashboardAssetsTable,
  CreatePortfolioDialog,
  ManagePortfolioDialog,
  PortfolioFilter,
  PortfolioList,
} from '@/components/dashboard';
import { ConfirmDialog } from '@/components/ConfirmDialog';
import { Box, Container, Button, Fade } from '@mui/material';
import AddIcon from '@mui/icons-material/Add';
import { useTranslation } from '@/hooks/useTranslation';
import { useSettings, type PanelId } from '@/contexts/SettingsContext';
import type { Asset } from '@/store/apiSlice';
import { PageLoader } from '@/components/PageLoader';
import { MAIN_CONTENT_ID } from '@/components/a11y/SkipLink';

export default function DashboardPage() {
  const { t } = useTranslation();
  const { panelOrder } = useSettings();
  const {
    portfolios,
    isLoading,
    error,
    isCreating,
    isAdding,
    createOpen,
    setCreateOpen,
    selectedPortfolio,
    selectPortfolio,
    assetForm,
    setAssetForm,
    handleCreatePortfolio,
    handleDeletePortfolio,
    handleAddAsset,
    handleUpdateAsset,
    handleEditAsset,
    handleDeleteAsset,
    handleCloseManage,
    editingAsset,
    confirmState,
    handleCloseConfirm,
  } = useDashboard();

  const [visibleIds, setVisibleIds] = useState<string[] | null>(null);

  const filteredPortfolios = useMemo(() => {
    if (visibleIds === null) return portfolios;
    return portfolios.filter((p) => visibleIds.includes(p.id));
  }, [portfolios, visibleIds]);

  const handleEditFromTable = useCallback(
    (portfolioId: string, asset: Asset) => {
      const portfolio = portfolios.find((p) => p.id === portfolioId);
      if (portfolio) {
        selectPortfolio(portfolio);
        handleEditAsset(asset);
      }
    },
    [portfolios, selectPortfolio, handleEditAsset],
  );

  if (isLoading) {
    return (
      <>
        <title>{t('pageTitleDashboard')}</title>
        <DashboardAppBar />
        <main id={MAIN_CONTENT_ID} tabIndex={-1}>
          <PageLoader />
        </main>
      </>
    );
  }

  const hasAssets = filteredPortfolios.some((p) => p.assets.length > 0);

  return (
    <>
      <title>{t('pageTitleDashboard')}</title>
      <DashboardAppBar />

      <Container
        component="main"
        id={MAIN_CONTENT_ID}
        tabIndex={-1}
        maxWidth="lg"
        sx={{ mt: 4, mb: 6, outline: 'none' }}
      >
        <Box display="flex" justifyContent="center" alignItems="center" gap={2} mb={3} flexWrap="wrap">
          {portfolios.length > 0 && (
            <PortfolioFilter
              portfolios={portfolios}
              value={filteredPortfolios}
              onChange={(newVal) => {
                if (newVal.length === portfolios.length) {
                  setVisibleIds(null);
                } else {
                  setVisibleIds(newVal.map((p) => p.id));
                }
              }}
            />
          )}
          <Button
            variant="contained"
            startIcon={<AddIcon />}
            onClick={() => setCreateOpen(true)}
            disabled={isCreating}
            size="large"
          >
            {t('newPortfolio')}
          </Button>
        </Box>

        {panelOrder.map((panelId: PanelId) => {
          switch (panelId) {
            case 'chart':
              return hasAssets ? (
                <Fade in timeout={500} key="chart">
                  <Box>
                    <AllocationChart portfolios={filteredPortfolios} onEditAsset={handleEditFromTable} />
                  </Box>
                </Fade>
              ) : null;
            case 'table':
              return hasAssets ? (
                <Fade in timeout={700} key="table">
                  <Box>
                    <DashboardAssetsTable
                      portfolios={filteredPortfolios}
                      onEditAsset={handleEditFromTable}
                      onDeleteAsset={handleDeleteAsset}
                    />
                  </Box>
                </Fade>
              ) : null;
            case 'portfolios':
              return (
                <PortfolioList
                  key="portfolios"
                  portfolios={portfolios}
                  error={error}
                  onCreateClick={() => setCreateOpen(true)}
                  onManage={selectPortfolio}
                  onDelete={handleDeletePortfolio}
                />
              );
            default:
              return null;
          }
        })}
      </Container>

      <CreatePortfolioDialog
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        onCreate={handleCreatePortfolio}
      />

      <ManagePortfolioDialog
        portfolio={selectedPortfolio}
        onClose={handleCloseManage}
        onAddAsset={handleAddAsset}
        onUpdateAsset={handleUpdateAsset}
        onDeleteAsset={handleDeleteAsset}
        onEditAsset={handleEditAsset}
        editingAsset={editingAsset}
        assetForm={assetForm}
        onAssetFormChange={setAssetForm}
        isAdding={isAdding}
      />

      <ConfirmDialog
        open={confirmState.open}
        title={t(confirmState.titleKey)}
        message={t(confirmState.messageKey)}
        confirmLabel={t('confirm')}
        cancelLabel={t('cancel')}
        onConfirm={confirmState.onConfirm}
        onCancel={handleCloseConfirm}
      />
    </>
  );
}
