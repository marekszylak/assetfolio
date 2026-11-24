/**
 * Authentication modes:
 *  - `cognito` (default) – ID tokens issued by AWS Cognito, verified against the pool's JWKS.
 *  - `local`             – development only: no AWS needed, every request with the local token
 *                          acts as a single demo user. Refused when NODE_ENV=production.
 */
export type AuthMode = 'cognito' | 'local';

/** Static bearer token the web client sends in local mode. Not a secret – local mode is dev only. */
export const LOCAL_AUTH_TOKEN = 'local-dev-token';

export const LOCAL_DEMO_USER = {
  sub: 'local-demo-user',
  email: 'demo@assetfolio.local',
} as const;

export function resolveAuthMode(
  env: NodeJS.ProcessEnv | Record<string, string | undefined> = process.env,
): AuthMode {
  const mode = (env.AUTH_MODE ?? 'cognito').toLowerCase();
  if (mode !== 'cognito' && mode !== 'local') {
    throw new Error(
      `Unsupported AUTH_MODE "${env.AUTH_MODE}" (use "cognito" or "local")`,
    );
  }
  if (mode === 'local' && env.NODE_ENV === 'production') {
    throw new Error('AUTH_MODE=local is not allowed when NODE_ENV=production');
  }
  return mode;
}
