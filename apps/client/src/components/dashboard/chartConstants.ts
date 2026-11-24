import * as d3 from 'd3';
import type { AssetType } from '@/store/apiSlice';
import type { TranslationKey } from '@/i18n/en';
import { escapeHtml } from '@/lib/escapeHtml';
import { formatAmount, percentOf } from '@/lib/portfolioValuation';
import { ASSET_TYPES, TYPE_GRADIENTS, TYPE_LABEL_KEYS } from './assetTypeStyles';

export * from './assetTypeStyles';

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

/** Accessible name for a single slice / bar, e.g. "AAPL: 500.00 $, 50.0% of total". */
export function datumAriaLabel(
  d: ChartDatum,
  total: number,
  currencySymbol: string,
  t: (key: TranslationKey) => string,
): string {
  return `${d.symbol} (${t(TYPE_LABEL_KEYS[d.type])}): ${d.value.toFixed(2)} ${currencySymbol}, ${percentOf(d.value, total).toFixed(1)}% ${t('chartOfTotal')}`;
}

/** Enter / Space on a focused chart element behaves like a click (WCAG 2.1.1). */
export function isActivationKey(event: KeyboardEvent): boolean {
  return event.key === 'Enter' || event.key === ' ';
}

/** Places the tooltip above a focused (keyboard) element instead of the mouse cursor. */
export function positionTooltipAtElement(
  tooltipNode: HTMLDivElement | null,
  tooltip: { style: (name: string, value: string) => unknown },
  element: Element,
): void {
  const rect = element.getBoundingClientRect();
  positionTooltip(tooltipNode, tooltip, { clientX: rect.left + rect.width / 2, clientY: rect.top + rect.height / 2 });
}

export function positionTooltip(
  tooltipNode: HTMLDivElement | null,
  tooltip: { style: (name: string, value: string) => unknown },
  event: Pick<MouseEvent, 'clientX' | 'clientY'>,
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
