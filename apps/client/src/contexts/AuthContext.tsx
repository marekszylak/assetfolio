'use client';

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from 'react';
import { getCurrentUser, signOut as amplifySignOut } from 'aws-amplify/auth';
import type { AuthUser } from 'aws-amplify/auth';
import { IS_LOCAL_AUTH, LOCAL_DEMO_EMAIL, localSession } from '@/lib/authMode';

interface AuthContextValue {
  user: AuthUser | null;
  isLoading: boolean;
  /** Local auth mode only: starts the demo session (no-op with Cognito). */
  signInLocal: () => void;
  signOut: () => Promise<void>;
  refresh: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

const LOCAL_USER: AuthUser = {
  username: 'local-demo-user',
  userId: 'local-demo-user',
  signInDetails: { loginId: LOCAL_DEMO_EMAIL },
};

/** Resolves the signed-in user from Cognito, or from the local demo session in local mode. */
async function loadUser(): Promise<AuthUser | null> {
  if (IS_LOCAL_AUTH) return localSession.isActive() ? LOCAL_USER : null;
  try {
    return await getCurrentUser();
  } catch {
    return null;
  }
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  const refresh = useCallback(async () => {
    setUser(await loadUser());
    setIsLoading(false);
  }, []);

  const signInLocal = useCallback(() => {
    if (!IS_LOCAL_AUTH) return;
    localSession.start();
    setUser(LOCAL_USER);
  }, []);

  const signOut = useCallback(async () => {
    if (IS_LOCAL_AUTH) localSession.end();
    else await amplifySignOut();
    setUser(null);
  }, []);

  // Initial session check; ignores the result if the provider unmounts first
  useEffect(() => {
    let cancelled = false;
    loadUser().then((u) => {
      if (cancelled) return;
      setUser(u);
      setIsLoading(false);
    });
    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <AuthContext.Provider value={{ user, isLoading, signInLocal, signOut, refresh }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
