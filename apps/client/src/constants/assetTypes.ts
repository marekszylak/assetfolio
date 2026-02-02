import type { AssetType } from '@/store/apiSlice';

export const ASSET_TYPES: { value: AssetType; label: string }[] = [
  { value: 'STOCK', label: 'Stocks' },
  { value: 'CRYPTO', label: 'Crypto' },
  { value: 'CASH', label: 'Cash' },
  { value: 'METAL', label: 'Metal (gold, silver, copper, etc.)' },
];
