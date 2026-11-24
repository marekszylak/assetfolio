'use client';

import { usePathname, useRouter } from 'next/navigation';
import { useEffect } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { PageLoader } from '@/components/PageLoader';

const PUBLIC_PATHS = ['/login'];

export function AuthGuard({ children }: { children: React.ReactNode }) {
  const { user, isLoading } = useAuth();
  const router = useRouter();
  const pathname = usePathname();
  const isPublic = PUBLIC_PATHS.some((p) => pathname.startsWith(p));

  useEffect(() => {
    if (isLoading) return;
    if (!isPublic && !user) {
      router.replace('/login');
    }
  }, [user, isLoading, isPublic, router]);

  if (isLoading || (!isPublic && !user)) {
    return <PageLoader minHeight="100vh" />;
  }

  return <>{children}</>;
}
