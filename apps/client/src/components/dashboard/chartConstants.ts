import * as d3 from 'd3';
import type { AssetType } from '@/store/apiSlice';
import type { TranslationKey } from '@/i18n/en';
import { escapeHtml } from '@/lib/escapeHtml';
import { formatAmount, percentOf } from '@/lib/portfolioValuation';

export const TYPE_COLORS: Record<AssetType, string> = {
  STOCK: '#4682B4',
  CRYPTO: '#B87333',
  CASH: '#A8A9AD',
  METAL: '#D4AF37',
};

export const TYPE_GRADIENTS: Record<AssetType, { light: string; base: string; dark: string }> = {
  STOCK:  { light: '#7EB0D5', base: '#4682B4', dark: '#2C5580' },
  CRYPTO: { light: '#DA9157', base: '#B87333', dark: '#8C5528' },
  CASH:   { light: '#E8E8EC', base: '#A8A9AD', dark: '#717275' },
  METAL:  { light: '#F5D76E', base: '#D4AF37', dark: '#B8960B' },
};

export const TYPE_LABEL_KEYS: Record<AssetType, TranslationKey> = {
  STOCK: 'assetStock',
  CRYPTO: 'assetCrypto',
  CASH: 'assetCash',
  METAL: 'assetMetal',
};

export const CURRENCY_SYMBOLS: Record<string, string> = {
  USD: '$',
  EUR: '\u20AC',
  PLN: 'z\u0142',
};

export const TYPE_CHIP_COLORS: Record<AssetType, string> = {
  STOCK: '#4682B4',
  CRYPTO: '#B87333',
  CASH: '#A8A9AD',
  METAL: '#D4AF37',
};

export const ASSET_TYPES: AssetType[] = ['STOCK', 'CRYPTO', 'CASH', 'METAL'];

export interface AssetEntry {
  portfolioId: string;
  assetId: string;
  portfolioName: string;
  amount: number;
  date: string;
  description?: string | null;
  portfolioPercent: number;
}

export interface ChartDatum {
  label: string;
  value: number;
  type: AssetType;
  symbol: string;
  amount: number;
  price: number;
  entries: AssetEntry[];
}

export function buildTooltipHtml(
  d: ChartDatum,
  total: number,
  t: (key: TranslationKey) => string,
  formatDate: (date: string | Date) => string,
  currencySymbol: string,
): string {
  // Portfolio names, symbols and descriptions are user input – always escape before `.html()`.
  const pct = percentOf(d.value, total).toFixed(1);
  const portfolioNames = [...new Set(d.entries.map((e) => e.portfolioName))].join(', ');
  const dates = [...new Set(d.entries.map((e) => formatDate(e.date)))].join(', ');
  const descriptions = d.entries.map((e) => e.description).filter(Boolean) as string[];
  const uniqueDescs = [...new Set(descriptions)];
  const portfolioPercents = d.entries.length === 1
    ? d.entries[0].portfolioPercent.toFixed(1) + '%'
    : d.entries.map((e) => `${e.portfolioName}: ${e.portfolioPercent.toFixed(1)}%`).join(', ');
  const currency = escapeHtml(currencySymbol);

  let html =
    `<strong>${escapeHtml(d.symbol)}</strong><br/>` +
    `${t('tableType')}: ${t(TYPE_LABEL_KEYS[d.type])}<br/>` +
    `${t('tablePortfolio')}: ${escapeHtml(portfolioNames)}<br/>` +
    `${t('tableDate')}: ${escapeHtml(dates)}<br/>` +
    `${t('tableAmount')}: ${formatAmount(d.amount)}<br/>` +
    `${t('tablePrice')}: ${d.price.toFixed(2)} ${currency}<br/>` +
    `${t('tableValue')}: ${d.value.toFixed(2)} ${currency}<br/>` +
    `${t('tablePortfolioPercent')}: ${escapeHtml(portfolioPercents)}<br/>` +
    `${t('tableTotalPercent')}: ${pct}%`;
  if (uniqueDescs.length > 0) {
    html += `<br/><em style="opacity:0.85">${t('tableDescription')}: ${escapeHtml(uniqueDescs.join('; '))}</em>`;
  }
  return html;
}

export function buildMetalGradients(
  defs: d3.Selection<SVGDefsElement, unknown, null, undefined>,
  prefix: string,
  direction: 'diagonal' | 'horizontal' = 'diagonal',
): void {
  const [x2, y2] = direction === 'horizontal' ? ['100%', '0%'] : ['100%', '100%'];
  for (const type of ASSET_TYPES) {
    const gr = TYPE_GRADIENTS[type];
    for (let v = 0; v < 5; v++) {
      const brighten = v * 0.2;
      const grad = defs.append('linearGradient')
        .attr('id', `${prefix}-${type}-${v}`)
        .attr('x1', '0%').attr('y1', '0%')
        .attr('x2', x2).attr('y2', y2);
      grad.append('stop').attr('offset', '0%')
        .attr('stop-color', d3.color(gr.light)!.brighter(brighten).toString());
      grad.append('stop').attr('offset', '45%')
        .attr('stop-color', d3.color(gr.base)!.brighter(brighten).toString());
      grad.append('stop').attr('offset', '55%')
        .attr('stop-color', d3.color(gr.light)!.brighter(brighten + 0.15).toString());
      grad.append('stop').attr('offset', '100%')
        .attr('stop-color', d3.color(gr.dark)!.brighter(brighten).toString());
    }
  }
}

export const TOOLTIP_SX = (isDark: boolean) => ({
  position: 'fixed' as const,
  pointerEvents: 'none' as const,
  opacity: 0,
  bgcolor: isDark ? '#1a1a1a' : '#424242',
  border: isDark ? '1px solid rgba(255,255,255,0.12)' : '1px solid rgba(0,0,0,0.12)',
  boxShadow: '0 4px 16px rgba(0,0,0,0.3)',
  color: '#fff',
  p: 1.5,
  borderRadius: 2,
  fontSize: '0.8rem',
  lineHeight: 1.6,
  whiteSpace: 'nowrap' as const,
  zIndex: 1500,
  transition: 'opacity 0.15s ease',
});

export function positionTooltip(
  tooltipNode: HTMLDivElement | null,
  tooltip: { style: (name: string, value: string) => unknown },
  event: MouseEvent,
): void {
  if (!tooltipNode) return;
  const rect = tooltipNode.getBoundingClientRect();
  const cx = event.clientX;
  const cy = event.clientY;
  const spaceAbove = cy;
  const spaceBelow = window.innerHeight - cy;
  const left = cx - rect.width / 2;
  const top = spaceBelow > spaceAbove ? cy + 14 : cy - rect.height - 14;
  tooltip.style('left', `${left}px`);
  tooltip.style('top', `${top}px`);
}
