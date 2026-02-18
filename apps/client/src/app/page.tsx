'use client';

import { useDashboard } from '@/hooks/useDashboard';
import {
  AllocationPieChart,
  DashboardAppBar,
  CreatePortfolioDialog,
  ManagePortfolioDialog,
  PortfolioList,
} from '@/components/dashboard';
import { ConfirmDialog } from '@/components/ConfirmDialog';
import { Box, Container, Typography, Button, CircularProgress, Fade } from '@mui/material';
import AddIcon from '@mui/icons-material/Add';
import { useTranslation } from '@/hooks/useTranslation';

export default function DashboardPage() {
  const { t } = useTranslation();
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

  if (isLoading) {
    return (
      <>
        <DashboardAppBar />
        <Box display="flex" justifyContent="center" alignItems="center" minHeight="80vh">
          <CircularProgress />
        </Box>
      </>
    );
  }

  const hasAssets = portfolios.some((p) => p.assets.length > 0);

  return (
    <>
      <DashboardAppBar />

      <Container maxWidth="lg" sx={{ mt: 4, mb: 6 }}>
        <Box display="flex" justifyContent="space-between" alignItems="center" mb={3}>
          <Typography variant="h4">
            {t('myPortfolios')}
          </Typography>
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

        {hasAssets && (
          <Fade in timeout={500}>
            <Box>
              <AllocationPieChart portfolios={portfolios} />
            </Box>
          </Fade>
        )}

        <PortfolioList
          portfolios={portfolios}
          error={error}
          onCreateClick={() => setCreateOpen(true)}
          onManage={selectPortfolio}
          onDelete={handleDeletePortfolio}
        />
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
