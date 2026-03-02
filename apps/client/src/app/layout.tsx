'use client';
import '@/lib/auth-config';
import { AppRouterCacheProvider } from '@mui/material-nextjs/v14-appRouter';
import StoreProvider from '@/store/StoreProvider';
import { AuthProvider } from '@/contexts/AuthContext';
import { SettingsProvider } from '@/contexts/SettingsContext';
import { NotificationProvider } from '@/contexts/NotificationContext';
import { AuthGuard } from '@/components/AuthGuard';
import { AppThemeProvider } from '@/components/AppThemeProvider';

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body>
        <StoreProvider>
          <AuthProvider>
            <SettingsProvider>
              <NotificationProvider>
                <AppRouterCacheProvider>
                  <AppThemeProvider>
                    <AuthGuard>{children}</AuthGuard>
                  </AppThemeProvider>
                </AppRouterCacheProvider>
              </NotificationProvider>
            </SettingsProvider>
          </AuthProvider>
        </StoreProvider>
      </body>
    </html>
  );
}
