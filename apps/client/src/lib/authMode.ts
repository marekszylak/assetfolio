/**
 * `local` – development without AWS: no Amplify / Cognito, a single demo user and a static
 * bearer token accepted only by an API started with AUTH_MODE=local (refused in production).
 */
export const IS_LOCAL_AUTH = process.env.NEXT_PUBLIC_AUTH_MODE === 'local';

/** Must match LOCAL_AUTH_TOKEN in apps/api/src/auth/auth-mode.ts */
export const LOCAL_AUTH_TOKEN = 'local-dev-token';

export const LOCAL_DEMO_EMAIL = 'demo@assetfolio.local';

const SESSION_KEY = 'assetfolio_local_session';

export const localSession = {
  isActive(): boolean {
    try {
      return localStorage.getItem(SESSION_KEY) === '1';
    } catch {
      return false;
    }
  },
  start() {
    try {
      localStorage.setItem(SESSION_KEY, '1');
    } catch {
      /* storage unavailable */
    }
  },
  end() {
    try {
      localStorage.removeItem(SESSION_KEY);
    } catch {
      /* storage unavailable */
    }
  },
};
