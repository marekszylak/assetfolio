'use client';

import { useState } from 'react';
import {
  useGetPortfoliosQuery,
  useCreatePortfolioMutation,
  useDeletePortfolioMutation,
  useAddAssetMutation,
  useDeleteAssetMutation,
  type Portfolio,
} from '@/store/apiSlice';
import {
  DashboardAppBar,
  CreatePortfolioDialog,
  ManagePortfolioDialog,
  PortfolioList,
} from '@/components/dashboard';
import { DEFAULT_ASSET_FORM, type AssetFormState } from '@/components/dashboard/AssetForm';
import { Box, Container, Typography, Button, CircularProgress } from '@mui/material';
import AddIcon from '@mui/icons-material/Add';

export default function DashboardPage() {
  const { data: portfolios, isLoading, error } = useGetPortfoliosQuery();
  const [createPortfolio, { isLoading: isCreating }] = useCreatePortfolioMutation();
  const [deletePortfolio] = useDeletePortfolioMutation();
  const [addAsset, { isLoading: isAdding }] = useAddAssetMutation();
  const [deleteAsset] = useDeleteAssetMutation();

  const [createOpen, setCreateOpen] = useState(false);
  const [selectedPortfolio, setSelectedPortfolio] = useState<Portfolio | null>(null);
  const [assetForm, setAssetForm] = useState<AssetFormState>(DEFAULT_ASSET_FORM);

  const handleCreatePortfolio = async (name: string) => {
    await createPortfolio({ name });
  };

  const handleDeletePortfolio = async (id: string) => {
    if (!confirm('Delete this portfolio?')) return;
    await deletePortfolio(id);
    if (selectedPortfolio?.id === id) setSelectedPortfolio(null);
  };

  const handleAddAsset = async (
    params: Parameters<typeof addAsset>[0]
  ) => {
    await addAsset(params);
  };

  const handleDeleteAsset = async (portfolioId: string, assetId: string) => {
    if (!confirm('Delete this asset?')) return;
    await deleteAsset({ portfolioId, assetId });
  };

  const handleCloseManage = () => {
    setSelectedPortfolio(null);
    setAssetForm(DEFAULT_ASSET_FORM);
  };

  if (isLoading) {
    return (
      <Box display="flex" justifyContent="center" alignItems="center" minHeight="100vh">
        <CircularProgress />
      </Box>
    );
  }

  return (
    <>
      <DashboardAppBar />

      <Container maxWidth="lg" sx={{ mt: 4, mb: 4 }}>
        <Box display="flex" justifyContent="space-between" alignItems="center" mb={3}>
          <Typography variant="h4" sx={{ fontWeight: 'bold' }}>
            My portfolios
          </Typography>
          <Button
            variant="contained"
            startIcon={<AddIcon />}
            onClick={() => setCreateOpen(true)}
            disabled={isCreating}
          >
            New portfolio
          </Button>
        </Box>

        <PortfolioList
          portfolios={portfolios ?? []}
          error={error}
          onCreateClick={() => setCreateOpen(true)}
          onManage={setSelectedPortfolio}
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
        onDeleteAsset={handleDeleteAsset}
        assetForm={assetForm}
        onAssetFormChange={setAssetForm}
        isAdding={isAdding}
      />
    </>
  );
}
