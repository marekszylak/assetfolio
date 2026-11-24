'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { Box, Typography, Paper, useTheme, IconButton } from '@mui/material';
import PieChartIcon from '@mui/icons-material/PieChart';
import BarChartIcon from '@mui/icons-material/BarChart';
import type { Portfolio, Asset, AssetType } from '@/store/apiSlice';
import { useGetBatchQuotesMutation, useGetExchangeRateQuery } from '@/store/apiSlice';
import { useSettings } from '@/contexts/SettingsContext';
import { useTranslation } from '@/hooks/useTranslation';
import { buildValuationRows, collectQuoteRequests } from '@/lib/portfolioValuation';
import { aggregateChartData } from '@/lib/chartData';
import { TYPE_COLORS, TYPE_LABEL_KEYS, CURRENCY_SYMBOLS, type ChartDatum } from './chartConstants';
import { PieChartView } from './PieChartView';
import { BarChartView } from './BarChartView';

type ChartMode = 'pie' | 'bar';

const CHART_VIEWS: Record<ChartMode, typeof PieChartView> = {
  pie: PieChartView,
  bar: BarChartView,
};

interface AllocationChartProps {
  portfolios: Portfolio[];
  onEditAsset?: (portfolioId: string, asset: Asset) => void;
}

export function AllocationChart({ portfolios, onEditAsset }: AllocationChartProps) {
  const theme = useTheme();
  const { t, tPlural } = useTranslation();
  const { currency, formatDate } = useSettings();
  const [fetchQuotes, { data: quotes }] = useGetBatchQuotesMutation();
  const { data: rateData } = useGetExchangeRateQuery(
    { from: 'USD', to: currency },
    { skip: currency === 'USD' },
  );
  const [chartMode, setChartModeState] = useState<ChartMode>(() => {
    if (typeof window === 'undefined') return 'pie';
    const saved = localStorage.getItem('assetfolio_chart_mode');
    return saved === 'bar' ? 'bar' : 'pie';
  });
  const setChartMode = (mode: ChartMode) => {
    setChartModeState(mode);
    localStorage.setItem('assetfolio_chart_mode', mode);
  };

  const exchangeRate = currency === 'USD' ? 1 : (rateData?.rate ?? 1);
  const currencySymbol = CURRENCY_SYMBOLS[currency] ?? currency;
  const isDark = theme.palette.mode === 'dark';

  const quoteRequests = useMemo(() => collectQuoteRequests(portfolios), [portfolios]);

  useEffect(() => {
    if (quoteRequests.length === 0) return;
    fetchQuotes({ assets: quoteRequests });
  }, [quoteRequests, fetchQuotes]);

  const chartData: ChartDatum[] = useMemo(() => {
    if (!quotes) return [];
    const assetsById = new Map(portfolios.flatMap((p) => p.assets.map((a) => [a.id, a] as const)));
    return aggregateChartData(buildValuationRows(portfolios, quotes, exchangeRate), assetsById);
  }, [portfolios, quotes, exchangeRate]);

  const handleChartClick = useCallback((datum: ChartDatum) => {
    if (!onEditAsset) return;
    const best = datum.entries.reduce((a, b) => (a.amount * datum.price > b.amount * datum.price ? a : b));
    const portfolio = portfolios.find((p) => p.id === best.portfolioId);
    const asset = portfolio?.assets.find((a) => a.id === best.assetId);
    if (portfolio && asset) onEditAsset(best.portfolioId, asset);
  }, [onEditAsset, portfolios]);

  const legendItems = useMemo(() => {
    const byType = new Map<AssetType, { total: number; count: number }>();
    for (const d of chartData) {
      const existing = byType.get(d.type);
      if (existing) { existing.total += d.value; existing.count++; }
      else byType.set(d.type, { total: d.value, count: 1 });
    }
    return Array.from(byType.entries()).map(([type, data]) => ({
      type,
      label: t(TYPE_LABEL_KEYS[type]),
      color: TYPE_COLORS[type],
      total: data.total,
      count: data.count,
    }));
  }, [chartData, t]);

  if (quoteRequests.length === 0) return null;

  return (
    <Paper
      component="section"
      aria-labelledby="allocation-heading"
      sx={{
        p: 3,
        mb: 3,
        position: 'relative',
        overflow: 'visible',
        '&::before': {
          content: '""',
          position: 'absolute',
          inset: 0,
          zIndex: 0,
          pointerEvents: 'none',
        },
        '& > *': { position: 'relative', zIndex: 1 },
      }}
    >
      <Box display="flex" alignItems="center" justifyContent="space-between" mb={1}>
        <Typography id="allocation-heading" variant="h6" component="h2">
          {t('assetAllocation')}
        </Typography>
        <Box role="group" aria-label={t('chartViewLabel')}>
          <IconButton
            size="small"
            onClick={() => setChartMode('pie')}
            aria-label={t('chartPie')}
            aria-pressed={chartMode === 'pie'}
            sx={{
              color: chartMode === 'pie' ? 'primary.main' : 'text.secondary',
              bgcolor: chartMode === 'pie' ? 'action.selected' : 'transparent',
              mr: 0.5,
            }}
          >
            <PieChartIcon />
          </IconButton>
          <IconButton
            size="small"
            onClick={() => setChartMode('bar')}
            aria-label={t('chartBar')}
            aria-pressed={chartMode === 'bar'}
            sx={{
              color: chartMode === 'bar' ? 'primary.main' : 'text.secondary',
              bgcolor: chartMode === 'bar' ? 'action.selected' : 'transparent',
            }}
          >
            <BarChartIcon />
          </IconButton>
        </Box>
      </Box>
      <Box display="flex" flexWrap="wrap" alignItems="center" justifyContent="center" gap={4}>
        {(() => {
          const ChartComponent = CHART_VIEWS[chartMode];
          return <ChartComponent data={chartData} currencySymbol={currencySymbol} isDark={isDark} formatDate={formatDate} onAssetClick={handleChartClick} />;
        })()}
        <Box component="ul" sx={{ listStyle: 'none', m: 0, p: 0 }}>
          {legendItems.map((item) => (
            <Box component="li" key={item.type} display="flex" alignItems="center" gap={1} mb={1.5}>
              <Box
                aria-hidden
                sx={{
                  width: 14,
                  height: 14,
                  borderRadius: '50%',
                  bgcolor: item.color,
                  flexShrink: 0,
                }}
              />
              <Typography variant="body2">
                {item.label}:{' '}
                {item.total.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} {currencySymbol}
                {' '}({item.count} {tPlural(item.count, 'chartAssetOne', 'chartAssetFew', 'chartAssetMany')})
              </Typography>
            </Box>
          ))}
        </Box>
      </Box>
    </Paper>
  );
}
