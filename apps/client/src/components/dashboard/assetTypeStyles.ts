import type { AssetType } from '@/store/apiSlice';
import type { TranslationKey } from '@/i18n/en';

// Dependency-free visual constants. Kept apart from chartConstants (which pulls in d3)
// so non-chart components do not ship d3 in their bundle.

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
  EUR: '€',
  PLN: 'zł',
};

export const TYPE_CHIP_COLORS: Record<AssetType, string> = TYPE_COLORS;

export const ASSET_TYPES: AssetType[] = ['STOCK', 'CRYPTO', 'CASH', 'METAL'];
