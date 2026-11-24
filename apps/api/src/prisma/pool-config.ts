import { existsSync, readFileSync } from 'fs';
import type { PoolConfig } from 'pg';

/** Amazon RDS CA bundle baked into the API image (see apps/api/Dockerfile). */
export const DEFAULT_RDS_CA_PATH = '/etc/ssl/certs/rds-global-bundle.pem';

const SSL_QUERY_PARAMS = [
  'sslmode',
  'ssl',
  'sslcert',
  'sslkey',
  'sslrootcert',
  'sslaccept',
  'uselibpqcompat',
];

export interface PoolSslOptions {
  /** Path to a PEM bundle used to verify the server certificate (DB_SSL_CA_PATH). */
  caPath?: string;
  /**
   * Emergency switch (DB_SSL_REJECT_UNAUTHORIZED=false) that keeps TLS but skips
   * certificate verification. Never enable permanently – it allows MITM attacks.
   */
  rejectUnauthorized?: string;
  readFile?: (path: string) => string;
  fileExists?: (path: string) => boolean;
}

/** Drops libpq-style ssl query params so node-pg uses the explicit `ssl` object below. */
export function stripSslQueryParams(urlString: string): string {
  try {
    const url = new URL(urlString);
    SSL_QUERY_PARAMS.forEach((key) => url.searchParams.delete(key));
    return url.toString();
  } catch {
    return urlString;
  }
}

export function isAwsRds(connectionString: string): boolean {
  return /\.rds\.amazonaws\.com\b/i.test(connectionString);
}

/**
 * node-pg pool configuration. For Amazon RDS the connection is always encrypted and the
 * server certificate is verified against the RDS CA bundle (protects against MITM).
 */
export function buildPoolConfig(
  connectionString: string,
  {
    caPath = DEFAULT_RDS_CA_PATH,
    rejectUnauthorized,
    readFile = (p) => readFileSync(p, 'utf8'),
    fileExists = existsSync,
  }: PoolSslOptions = {},
): PoolConfig {
  if (!isAwsRds(connectionString)) {
    return { connectionString };
  }

  const verify = rejectUnauthorized?.toLowerCase() !== 'false';
  const ca = fileExists(caPath) ? readFile(caPath) : undefined;

  if (verify && !ca) {
    throw new Error(
      `RDS CA bundle not found at "${caPath}". Download https://truststore.pki.rds.amazonaws.com/global/global-bundle.pem ` +
        'and set DB_SSL_CA_PATH, or (temporarily) DB_SSL_REJECT_UNAUTHORIZED=false.',
    );
  }

  return {
    connectionString: stripSslQueryParams(connectionString),
    ssl: { ca, rejectUnauthorized: verify },
  };
}
