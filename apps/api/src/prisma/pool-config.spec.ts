import { buildPoolConfig, stripSslQueryParams } from './pool-config';

const RDS_URL =
  'postgresql://app:secret@db.abc123.eu-central-1.rds.amazonaws.com:5432/app?schema=public&sslmode=require';
const LOCAL_URL = 'postgresql://app:secret@localhost:5432/app?schema=public';

describe('buildPoolConfig', () => {
  const withCa = {
    caPath: '/ca.pem',
    fileExists: (p: string) => p === '/ca.pem',
    readFile: () => '-----BEGIN CERTIFICATE-----',
  };

  it('leaves non-RDS connections untouched', () => {
    expect(buildPoolConfig(LOCAL_URL, withCa)).toEqual({
      connectionString: LOCAL_URL,
    });
  });

  it('verifies the RDS certificate against the CA bundle', () => {
    const config = buildPoolConfig(RDS_URL, withCa);

    expect(config.ssl).toEqual({
      ca: '-----BEGIN CERTIFICATE-----',
      rejectUnauthorized: true,
    });
    expect(config.connectionString).not.toContain('sslmode');
    expect(config.connectionString).toContain('schema=public');
  });

  it('fails fast when the CA bundle is missing instead of silently skipping verification', () => {
    expect(() =>
      buildPoolConfig(RDS_URL, {
        caPath: '/missing.pem',
        fileExists: () => false,
      }),
    ).toThrow(/RDS CA bundle not found/);
  });

  it('supports an explicit emergency opt-out', () => {
    const config = buildPoolConfig(RDS_URL, {
      fileExists: () => false,
      rejectUnauthorized: 'false',
    });
    expect(config.ssl).toEqual({ ca: undefined, rejectUnauthorized: false });
  });
});

describe('stripSslQueryParams', () => {
  it('returns invalid URLs unchanged', () => {
    expect(stripSslQueryParams('not a url')).toBe('not a url');
  });
});
