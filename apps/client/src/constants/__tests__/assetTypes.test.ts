import { ASSET_TYPES } from '../assetTypes';

describe('ASSET_TYPES', () => {
  it('should have 4 asset types', () => {
    expect(ASSET_TYPES).toHaveLength(4);
  });

  it('should include METAL for precious metals', () => {
    const metal = ASSET_TYPES.find((t) => t.value === 'METAL');
    expect(metal).toBeDefined();
    expect(metal?.label).toContain('Metal');
  });

  it('should include STOCK, CRYPTO, CASH', () => {
    const values = ASSET_TYPES.map((t) => t.value);
    expect(values).toContain('STOCK');
    expect(values).toContain('CRYPTO');
    expect(values).toContain('CASH');
  });
});
