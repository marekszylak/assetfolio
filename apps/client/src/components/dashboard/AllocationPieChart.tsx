'use client';

import { useEffect, useRef, useMemo } from 'react';
import * as d3 from 'd3';
import { Box, Typography, Paper, useTheme } from '@mui/material';
import type { Portfolio, AssetType } from '@/store/apiSlice';
import { useGetBatchQuotesMutation, useGetExchangeRateQuery } from '@/store/apiSlice';
import { useSettings } from '@/contexts/SettingsContext';
import { useTranslation } from '@/hooks/useTranslation';
import type { TranslationKey } from '@/i18n/en';

const TYPE_COLORS: Record<AssetType, string> = {
  STOCK: '#3f51b5',
  CRYPTO: '#ff9800',
  CASH: '#4caf50',
  METAL: '#ffd700',
};

const TYPE_LABEL_KEYS: Record<AssetType, TranslationKey> = {
  STOCK: 'assetStock',
  CRYPTO: 'assetCrypto',
  CASH: 'assetCash',
  METAL: 'assetMetal',
};

const CURRENCY_SYMBOLS: Record<string, string> = {
  USD: '$',
  EUR: '\u20AC',
  PLN: 'z\u0142',
};

interface ChartDatum {
  label: string;
  value: number;
  type: AssetType;
  symbol: string;
  amount: number;
  price: number;
}

interface AllocationPieChartProps {
  portfolios: Portfolio[];
}

export function AllocationPieChart({ portfolios }: AllocationPieChartProps) {
  const svgRef = useRef<SVGSVGElement>(null);
  const tooltipRef = useRef<HTMLDivElement>(null);
  const theme = useTheme();
  const { t, tPlural } = useTranslation();
  const { currency } = useSettings();
  const [fetchQuotes, { data: quotes }] = useGetBatchQuotesMutation();
  const { data: rateData } = useGetExchangeRateQuery(
    { from: 'USD', to: currency },
    { skip: currency === 'USD' },
  );

  const exchangeRate = currency === 'USD' ? 1 : (rateData?.rate ?? 1);
  const currencySymbol = CURRENCY_SYMBOLS[currency] ?? currency;

  const allAssets = useMemo(() => {
    const assets: { type: AssetType; symbol: string; amount: number }[] = [];
    for (const p of portfolios) {
      for (const a of p.assets) {
        assets.push({ type: a.type, symbol: a.symbol.toUpperCase(), amount: Number(a.amount) });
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
    const agg = new Map<string, ChartDatum>();
    for (const a of allAssets) {
      const key = `${a.type}:${a.symbol}`;
      const quote = quotes[key];
      const price = (quote?.price ?? 0) * exchangeRate;
      const existing = agg.get(key);
      if (existing) {
        existing.amount += a.amount;
        existing.value += a.amount * price;
      } else {
        agg.set(key, {
          label: a.symbol,
          value: a.amount * price,
          type: a.type,
          symbol: a.symbol,
          amount: a.amount,
          price,
        });
      }
    }
    return Array.from(agg.values()).filter((d) => d.value > 0);
  }, [allAssets, quotes, exchangeRate]);

  useEffect(() => {
    if (!svgRef.current || chartData.length === 0) return;

    const width = 400;
    const height = 400;
    const radius = Math.min(width, height) / 2 - 10;

    const svg = d3
      .select(svgRef.current)
      .attr('viewBox', `0 0 ${width} ${height}`)
      .attr('width', '100%')
      .attr('height', '100%');

    svg.selectAll('*').remove();

    const g = svg.append('g').attr('transform', `translate(${width / 2},${height / 2})`);

    const pie = d3.pie<ChartDatum>().value((d) => d.value).sort(null);

    const arc = d3.arc<d3.PieArcDatum<ChartDatum>>().innerRadius(70).outerRadius(radius);
    const arcHover = d3.arc<d3.PieArcDatum<ChartDatum>>().innerRadius(70).outerRadius(radius + 10);

    const tooltip = d3.select(tooltipRef.current);

    const slices = g
      .selectAll('path')
      .data(pie(chartData))
      .enter()
      .append('path')
      .attr('d', arc)
      .attr('fill', (d) => {
        const base = TYPE_COLORS[d.data.type];
        const idx = chartData.filter((c) => c.type === d.data.type).indexOf(d.data);
        return d3.color(base)!.brighter(idx * 0.3).toString();
      })
      .attr('stroke', theme.palette.background.paper)
      .attr('stroke-width', 2)
      .style('cursor', 'pointer');

    slices
      .on('mouseover', function (_event, d) {
        d3.select(this).transition().duration(150).attr('d', arcHover as any);
        tooltip
          .style('opacity', 1)
          .html(
            `<strong>${d.data.symbol}</strong> (${t(TYPE_LABEL_KEYS[d.data.type])})<br/>` +
              `${t('tableAmount')}: ${d.data.amount.toFixed(4)}<br/>` +
              `${currencySymbol}${d.data.price.toFixed(2)}<br/>` +
              `${currencySymbol}${d.data.value.toFixed(2)}`,
          );
      })
      .on('mousemove', function (event) {
        const [x, y] = d3.pointer(event, svgRef.current);
        tooltip.style('left', `${x + 20}px`).style('top', `${y - 10}px`);
      })
      .on('mouseout', function () {
        d3.select(this).transition().duration(150).attr('d', arc as any);
        tooltip.style('opacity', 0);
      });

    const total = chartData.reduce((sum, d) => sum + d.value, 0);
    g.append('text')
      .attr('text-anchor', 'middle')
      .attr('dy', '-0.2em')
      .style('font-size', '13px')
      .style('fill', theme.palette.text.secondary)
      .text(t('chartTotal'));
    g.append('text')
      .attr('text-anchor', 'middle')
      .attr('dy', '1.2em')
      .style('font-size', '18px')
      .style('font-weight', 'bold')
      .style('fill', theme.palette.text.secondary)
      .text(`${currencySymbol}${total.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`);
  }, [chartData, t, currencySymbol, theme]);

  if (allAssets.length === 0) return null;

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

  const isDark = theme.palette.mode === 'dark';

  return (
    <Paper
      sx={{
        p: 3,
        mb: 3,
        position: 'relative',
        overflow: 'hidden',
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
      <Typography variant="h6" gutterBottom>
        {t('assetAllocation')}
      </Typography>
      <Box display="flex" flexWrap="wrap" alignItems="center" justifyContent="center" gap={4}>
        <Box position="relative" sx={{ width: 300, height: 300 }}>
          <svg ref={svgRef} />
          <Box
            ref={tooltipRef}
            sx={{
              position: 'absolute',
              pointerEvents: 'none',
              opacity: 0,
              bgcolor: 'rgba(0,0,0,0.85)',
              color: '#fff',
              p: 1.5,
              borderRadius: 2,
              fontSize: '0.8rem',
              lineHeight: 1.6,
              whiteSpace: 'nowrap',
              zIndex: 10,
            }}
          />
        </Box>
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
                {item.label}: {currencySymbol}
                {item.total.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                {' '}({item.count} {tPlural(item.count, 'chartAssetOne', 'chartAssetFew', 'chartAssetMany')})
              </Typography>
            </Box>
          ))}
        </Box>
      </Box>
    </Paper>
  );
}
