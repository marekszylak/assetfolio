import en from '@/i18n/en';
import type { TranslationKey } from '@/i18n/en';
import { escapeHtml } from '@/lib/escapeHtml';
import { buildTooltipHtml, type ChartDatum } from '../chartConstants';

const t = (key: TranslationKey) => en[key];
const formatDate = (d: string | Date) => String(d).slice(0, 10);

function datum(overrides: Partial<ChartDatum> = {}): ChartDatum {
  return {
    label: 'AAPL',
    value: 500,
    type: 'STOCK',
    symbol: 'AAPL',
    amount: 2.5,
    price: 200,
    entries: [
      {
        portfolioId: 'p1',
        assetId: 'a1',
        portfolioName: 'Main',
        amount: 2.5,
        date: '2025-01-15',
        description: 'Long term',
        portfolioPercent: 50,
      },
    ],
    ...overrides,
  };
}

describe('escapeHtml', () => {
  it('escapes all HTML-significant characters', () => {
    expect(escapeHtml(`<img src=x onerror="alert('x')">&`)).toBe(
      '&lt;img src=x onerror=&quot;alert(&#39;x&#39;)&quot;&gt;&amp;',
    );
  });

  it('handles null and undefined', () => {
    expect(escapeHtml(null)).toBe('');
    expect(escapeHtml(undefined)).toBe('');
  });
});

describe('buildTooltipHtml', () => {
  it('renders the key figures of a datum', () => {
    const html = buildTooltipHtml(datum(), 1000, t, formatDate, '$');

    expect(html).toContain('<strong>AAPL</strong>');
    expect(html).toContain('Amount: 2.5');
    expect(html).toContain('Value: 500.00 $');
    expect(html).toContain('% Total: 50.0%');
    expect(html).toContain('Description: Long term');
  });

  it('does not inject markup from user-provided portfolio names or descriptions', () => {
    const malicious = datum({
      entries: [
        {
          ...datum().entries[0],
          portfolioName: '<img src=x onerror=alert(1)>',
          description: '<script>alert(2)</script>',
        },
      ],
    });

    const container = document.createElement('div');
    container.innerHTML = buildTooltipHtml(malicious, 1000, t, formatDate, '$');

    expect(container.querySelector('img')).toBeNull();
    expect(container.querySelector('script')).toBeNull();
    expect(container.textContent).toContain('<img src=x onerror=alert(1)>');
  });
});
