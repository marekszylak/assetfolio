'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  TableSortLabel,
  Paper,
  IconButton,
  Fade,
  Tooltip,
  Box,
  Typography,
  Popover,
  List,
  ListItemButton,
  ListItemIcon,
  ListItemText,
  Checkbox,
} from '@mui/material';
import DeleteIcon from '@mui/icons-material/Delete';
import EditIcon from '@mui/icons-material/Edit';
import SettingsIcon from '@mui/icons-material/Settings';
import { useTranslation } from '@/hooks/useTranslation';
import { useGetBatchQuotesMutation, useGetExchangeRateQuery } from '@/store/apiSlice';
import { useSettings } from '@/contexts/SettingsContext';
import type { Portfolio, Asset, AssetType } from '@/store/apiSlice';
import type { TranslationKey } from '@/i18n/en';
import { TYPE_LABEL_KEYS, CURRENCY_SYMBOLS } from './chartConstants';

interface FlatRow {
  asset: Asset;
  portfolioId: string;
  portfolioName: string;
  amount: number;
  price: number;
  value: number;
  portfolioPercent: number;
  totalPercent: number;
}

type SortKey = 'symbol' | 'type' | 'portfolio' | 'date' | 'amount' | 'price' | 'value' | 'portfolioPercent' | 'totalPercent' | 'description';

const STORAGE_KEY_COLS = 'assetfolio_table_columns';

const ALL_COLUMNS: { key: SortKey; label: TranslationKey; align?: 'right' }[] = [
  { key: 'symbol', label: 'tableAsset' },
  { key: 'type', label: 'tableType' },
  { key: 'portfolio', label: 'tablePortfolio' },
  { key: 'date', label: 'tableDate' },
  { key: 'amount', label: 'tableAmount', align: 'right' },
  { key: 'price', label: 'tablePrice', align: 'right' },
  { key: 'value', label: 'tableValue', align: 'right' },
  { key: 'portfolioPercent', label: 'tablePortfolioPercent', align: 'right' },
  { key: 'totalPercent', label: 'tableTotalPercent', align: 'right' },
  { key: 'description', label: 'tableDescription' },
];

const DEFAULT_VISIBLE: SortKey[] = ['symbol', 'type', 'portfolio', 'date', 'amount', 'price', 'value', 'portfolioPercent', 'totalPercent'];

function loadVisibleColumns(): SortKey[] {
  if (typeof window === 'undefined') return DEFAULT_VISIBLE;
  try {
    const raw = localStorage.getItem(STORAGE_KEY_COLS);
    if (raw) {
      const parsed = JSON.parse(raw) as string[];
      const valid = parsed.filter((k) => ALL_COLUMNS.some((c) => c.key === k)) as SortKey[];
      return valid.length > 0 ? valid : DEFAULT_VISIBLE;
    }
  } catch {}
  return DEFAULT_VISIBLE;
}

interface DashboardAssetsTableProps {
  portfolios: Portfolio[];
  onEditAsset: (portfolioId: string, asset: Asset) => void;
  onDeleteAsset: (portfolioId: string, assetId: string) => void;
}

export function DashboardAssetsTable({ portfolios, onEditAsset, onDeleteAsset }: DashboardAssetsTableProps) {
  const { t } = useTranslation();
  const { currency, formatDate } = useSettings();
  const [fetchQuotes, { data: quotes }] = useGetBatchQuotesMutation();
  const { data: rateData } = useGetExchangeRateQuery(
    { from: 'USD', to: currency },
    { skip: currency === 'USD' },
  );

  const exchangeRate = currency === 'USD' ? 1 : (rateData?.rate ?? 1);
  const currencySymbol = CURRENCY_SYMBOLS[currency] ?? currency;

  const [sortKey, setSortKey] = useState<SortKey>('value');
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('desc');
  const [visibleCols, setVisibleCols] = useState<SortKey[]>(loadVisibleColumns);
  const [colAnchor, setColAnchor] = useState<HTMLElement | null>(null);

  const toggleColumn = useCallback((key: SortKey) => {
    setVisibleCols((prev) => {
      const next = prev.includes(key) ? prev.filter((k) => k !== key) : [...prev, key];
      if (next.length === 0) return prev;
      try { localStorage.setItem(STORAGE_KEY_COLS, JSON.stringify(next)); } catch {}
      return next;
    });
  }, []);

  const allAssets = useMemo(() => {
    const assets: { type: AssetType; symbol: string }[] = [];
    for (const p of portfolios) {
      for (const a of p.assets) {
        assets.push({ type: a.type, symbol: a.symbol.toUpperCase() });
      }
    }
    return assets;
  }, [portfolios]);

  useEffect(() => {
    if (allAssets.length === 0) return;
    const unique = Array.from(
      new Map(allAssets.map((a) => [`${a.type}:${a.symbol}`, a])).values(),
    );
    fetchQuotes({ assets: unique });
  }, [allAssets, fetchQuotes]);

  const rows: FlatRow[] = useMemo(() => {
    if (!quotes) return [];

    const portfolioTotals = new Map<string, number>();
    let grandTotal = 0;

    for (const p of portfolios) {
      let pTotal = 0;
      for (const a of p.assets) {
        const key = `${a.type}:${a.symbol.toUpperCase()}`;
        const price = (quotes[key]?.price ?? 0) * exchangeRate;
        pTotal += Number(a.amount) * price;
      }
      portfolioTotals.set(p.id, pTotal);
      grandTotal += pTotal;
    }

    const result: FlatRow[] = [];
    for (const p of portfolios) {
      const pTotal = portfolioTotals.get(p.id) ?? 0;
      for (const a of p.assets) {
        const key = `${a.type}:${a.symbol.toUpperCase()}`;
        const price = (quotes[key]?.price ?? 0) * exchangeRate;
        const amount = Number(a.amount);
        const value = amount * price;
        result.push({
          asset: a,
          portfolioId: p.id,
          portfolioName: p.name,
          amount,
          price,
          value,
          portfolioPercent: pTotal > 0 ? (value / pTotal) * 100 : 0,
          totalPercent: grandTotal > 0 ? (value / grandTotal) * 100 : 0,
        });
      }
    }
    return result;
  }, [portfolios, quotes, exchangeRate]);

  const sortedRows = useMemo(() => {
    const sorted = [...rows];
    const dir = sortDir === 'asc' ? 1 : -1;
    sorted.sort((a, b) => {
      let primary: number;
      switch (sortKey) {
        case 'symbol': primary = dir * a.asset.symbol.localeCompare(b.asset.symbol); break;
        case 'type': primary = dir * a.asset.type.localeCompare(b.asset.type); break;
        case 'portfolio': primary = dir * a.portfolioName.localeCompare(b.portfolioName); break;
        case 'date': primary = dir * a.asset.purchaseDate.localeCompare(b.asset.purchaseDate); break;
        case 'amount': primary = dir * (a.amount - b.amount); break;
        case 'price': primary = dir * (a.price - b.price); break;
        case 'value': primary = dir * (a.value - b.value); break;
        case 'portfolioPercent': primary = dir * (a.portfolioPercent - b.portfolioPercent); break;
        case 'totalPercent': primary = dir * (a.totalPercent - b.totalPercent); break;
        case 'description': primary = dir * (a.asset.description ?? '').localeCompare(b.asset.description ?? ''); break;
        default: primary = 0;
      }
      if (primary !== 0) return primary;
      return b.value - a.value;
    });
    return sorted;
  }, [rows, sortKey, sortDir]);

  const handleSort = (key: SortKey) => {
    if (sortKey === key) {
      setSortDir((d) => (d === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortKey(key);
      setSortDir(key === 'value' ? 'desc' : 'asc');
    }
  };

  if (rows.length === 0) return null;

  const columns = ALL_COLUMNS.filter((c) => visibleCols.includes(c.key));

  const stickyFirstCol = {
    position: 'sticky' as const,
    left: 0,
    zIndex: 2,
    bgcolor: 'background.paper',
  };

  const renderTooltip = (row: FlatRow) => (
    <Box sx={{ p: 0.5 }}>
      <Typography variant="subtitle2" sx={{ fontWeight: 700, mb: 0.5 }}>{row.asset.symbol}</Typography>
      <Typography variant="caption" display="block">{t('tableType')}: {t(TYPE_LABEL_KEYS[row.asset.type])}</Typography>
      <Typography variant="caption" display="block">{t('tablePortfolio')}: {row.portfolioName}</Typography>
      <Typography variant="caption" display="block">{t('tableDate')}: {formatDate(row.asset.purchaseDate)}</Typography>
      <Typography variant="caption" display="block">{t('tableAmount')}: {row.amount.toFixed(4).replace(/\.?0+$/, '')}</Typography>
      <Typography variant="caption" display="block">{t('tablePrice')}: {row.price.toFixed(2)} {currencySymbol}</Typography>
      <Typography variant="caption" display="block">{t('tableValue')}: {row.value.toFixed(2)} {currencySymbol}</Typography>
      <Typography variant="caption" display="block">{t('tablePortfolioPercent')}: {row.portfolioPercent.toFixed(1)}%</Typography>
      <Typography variant="caption" display="block">{t('tableTotalPercent')}: {row.totalPercent.toFixed(1)}%</Typography>
      {row.asset.description && (
        <Typography variant="caption" display="block" sx={{ mt: 0.5, fontStyle: 'italic', opacity: 0.85 }}>
          {t('tableDescription')}: {row.asset.description}
        </Typography>
      )}
    </Box>
  );

  return (
    <TableContainer component={Paper} sx={{ mb: 3, boxShadow: 'none', border: '1px solid', borderColor: 'divider', overflowX: 'auto' }}>
      <Table size="small">
        <TableHead>
          <TableRow sx={{ bgcolor: 'action.hover' }}>
            {columns.map((col, idx) => (
              <TableCell
                key={col.key}
                align={col.align}
                sx={idx === 0 ? stickyFirstCol : undefined}
              >
                <TableSortLabel
                  active={sortKey === col.key}
                  direction={sortKey === col.key ? sortDir : 'asc'}
                  onClick={() => handleSort(col.key)}
                >
                  <strong>{t(col.label)}</strong>
                </TableSortLabel>
              </TableCell>
            ))}
            <TableCell align="right" sx={{ whiteSpace: 'nowrap' }}>
              <IconButton size="small" onClick={(e) => setColAnchor(e.currentTarget)}>
                <SettingsIcon fontSize="small" />
              </IconButton>
              <Popover
                open={Boolean(colAnchor)}
                anchorEl={colAnchor}
                onClose={() => setColAnchor(null)}
                anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
                transformOrigin={{ vertical: 'top', horizontal: 'right' }}
              >
                <List dense sx={{ minWidth: 200 }}>
                  {ALL_COLUMNS.map((col) => (
                    <ListItemButton key={col.key} onClick={() => toggleColumn(col.key)} dense>
                      <ListItemIcon sx={{ minWidth: 36 }}>
                        <Checkbox
                          edge="start"
                          checked={visibleCols.includes(col.key)}
                          size="small"
                          disableRipple
                        />
                      </ListItemIcon>
                      <ListItemText primary={t(col.label)} />
                    </ListItemButton>
                  ))}
                </List>
              </Popover>
            </TableCell>
          </TableRow>
        </TableHead>
        <TableBody>
          {sortedRows.map((row, i) => (
            <Fade in key={row.asset.id} timeout={200 + i * 30}>
              <Tooltip
                title={renderTooltip(row)}
                arrow
                enterDelay={400}
                followCursor
                placement="top"
                slotProps={{
                  popper: {
                    modifiers: [{ name: 'flip', options: { fallbackPlacements: ['bottom'] } }],
                  },
                }}
              >
                <TableRow
                  onClick={() => onEditAsset(row.portfolioId, row.asset)}
                  sx={{
                    '&:hover': { bgcolor: 'action.hover' },
                    transition: 'background-color 0.15s ease',
                    cursor: 'pointer',
                  }}
                >
                  {columns.map((col, ci) => {
                    const isFirst = ci === 0;
                    const cellSx = isFirst ? { fontWeight: 600, ...stickyFirstCol } : col.key === 'value' ? { fontWeight: 600 } : undefined;
                    let content: React.ReactNode;
                    switch (col.key) {
                      case 'symbol': content = row.asset.symbol; break;
                      case 'type': content = t(TYPE_LABEL_KEYS[row.asset.type]); break;
                      case 'portfolio': content = row.portfolioName; break;
                      case 'date': content = formatDate(row.asset.purchaseDate); break;
                      case 'amount': content = row.amount.toFixed(4).replace(/\.?0+$/, ''); break;
                      case 'price': content = `${row.price.toFixed(2)} ${currencySymbol}`; break;
                      case 'value': content = `${row.value.toFixed(2)} ${currencySymbol}`; break;
                      case 'portfolioPercent': content = `${row.portfolioPercent.toFixed(1)}%`; break;
                      case 'totalPercent': content = `${row.totalPercent.toFixed(1)}%`; break;
                      case 'description': content = row.asset.description || '—'; break;
                    }
                    return (
                      <TableCell key={col.key} align={col.align} sx={cellSx}>
                        {content}
                      </TableCell>
                    );
                  })}
                  <TableCell align="right" sx={{ whiteSpace: 'nowrap' }}>
                    <IconButton
                      size="small"
                      onClick={(e) => { e.stopPropagation(); onEditAsset(row.portfolioId, row.asset); }}
                      sx={{ '&:hover': { bgcolor: 'primary.light', color: 'white' }, mr: 0.5 }}
                    >
                      <EditIcon fontSize="small" />
                    </IconButton>
                    <IconButton
                      size="small"
                      color="error"
                      onClick={(e) => { e.stopPropagation(); onDeleteAsset(row.portfolioId, row.asset.id); }}
                      sx={{ '&:hover': { bgcolor: 'error.light', color: 'white' } }}
                    >
                      <DeleteIcon fontSize="small" />
                    </IconButton>
                  </TableCell>
                </TableRow>
              </Tooltip>
            </Fade>
          ))}
        </TableBody>
      </Table>
    </TableContainer>
  );
}
