'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { Box, Typography, Paper, useTheme, IconButton } from '@mui/material';
import PieChartIcon from '@mui/icons-material/PieChart';
import BarChartIcon from '@mui/icons-material/BarChart';
import type { Portfolio, Asset, AssetType } from '@/store/apiSlice';
import { useGetBatchQuotesMutation, useGetExchangeRateQuery } from '@/store/apiSlice';
import { useSettings } from '@/contexts/SettingsContext';
import { useTranslation } from '@/hooks/useTranslation';
import { TYPE_COLORS, TYPE_LABEL_KEYS, CURRENCY_SYMBOLS, type AssetEntry, type ChartDatum } from './chartConstants';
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

  const allAssets = useMemo(() => {
    const assets: { type: AssetType; symbol: string; amount: number; portfolioId: string; assetId: string; portfolioName: string; date: string; description?: string | null; asset: Asset }[] = [];
    for (const p of portfolios) {
      for (const a of p.assets) {
        assets.push({ type: a.type, symbol: a.symbol.toUpperCase(), amount: Number(a.amount), portfolioId: p.id, assetId: a.id, portfolioName: p.name, date: a.purchaseDate, description: a.description, asset: a });
      }
    }
    return assets;
  }, [portfolios]);

  useEffect(() => {
    if (allAssets.length === 0) return;
    const uniqueAssets = Array.from(
      new Map(allAssets.map((a) => [`${a.type}:${a.symbol}`, { type: a.type, symbol: a.symbol }])).values(),
    );
    fetchQuotes({ assets: uniqueAssets });
  }, [allAssets, fetchQuotes]);

  const chartData: ChartDatum[] = useMemo(() => {
    if (!quotes || allAssets.length === 0) return [];

    const portfolioTotals = new Map<string, number>();
    for (const a of allAssets) {
      const price = (quotes[`${a.type}:${a.symbol}`]?.price ?? 0) * exchangeRate;
      portfolioTotals.set(a.portfolioId, (portfolioTotals.get(a.portfolioId) ?? 0) + a.amount * price);
    }

    const agg = new Map<string, ChartDatum>();
    for (const a of allAssets) {
      const key = `${a.type}:${a.symbol}`;
      const price = (quotes[key]?.price ?? 0) * exchangeRate;
      const assetValue = a.amount * price;
      const pTotal = portfolioTotals.get(a.portfolioId) ?? 0;
      const entry: AssetEntry = {
        portfolioId: a.portfolioId,
        assetId: a.assetId,
        portfolioName: a.portfolioName,
        amount: a.amount,
        date: a.date,
        description: a.description,
        portfolioPercent: pTotal > 0 ? (assetValue / pTotal) * 100 : 0,
      };
      const existing = agg.get(key);
      if (existing) {
        existing.amount += a.amount;
        existing.value += assetValue;
        existing.entries.push(entry);
      } else {
        agg.set(key, {
          label: a.symbol,
          value: assetValue,
          type: a.type,
          symbol: a.symbol,
          amount: a.amount,
          price,
          entries: [entry],
        });
      }
    }
    return Array.from(agg.values()).filter((d) => d.value > 0);
  }, [allAssets, quotes, exchangeRate]);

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

  if (allAssets.length === 0) return null;

  return (
    <Paper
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
        <Typography variant="h6">
          {t('assetAllocation')}
        </Typography>
        <Box>
          <IconButton
            size="small"
            onClick={() => setChartMode('pie')}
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
        <Box>
          {legendItems.map((item) => (
            <Box key={item.type} display="flex" alignItems="center" gap={1} mb={1.5}>
              <Box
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
