import type { AssetType } from '@/store/apiSlice';
import type { TranslationKey } from '@/i18n/en';

export const ASSET_TYPES: { value: AssetType; label: string; labelKey: TranslationKey }[] = [
  { value: 'STOCK', label: 'Stocks', labelKey: 'assetStock' },
  { value: 'CRYPTO', label: 'Crypto', labelKey: 'assetCrypto' },
  { value: 'CASH', label: 'Cash', labelKey: 'assetCash' },
  { value: 'METAL', label: 'Metals', labelKey: 'assetMetal' },
];
