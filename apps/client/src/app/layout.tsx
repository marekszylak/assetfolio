'use client';
import '@/lib/auth-config';
import { AppRouterCacheProvider } from '@mui/material-nextjs/v14-appRouter';
import StoreProvider from '@/store/StoreProvider';
import { AuthProvider } from '@/contexts/AuthContext';
import { SettingsProvider } from '@/contexts/SettingsContext';
import { NotificationProvider } from '@/contexts/NotificationContext';
import { AuthGuard } from '@/components/AuthGuard';
import { AppThemeProvider } from '@/components/AppThemeProvider';
import { HtmlLang } from '@/components/a11y/HtmlLang';
import { SkipLink } from '@/components/a11y/SkipLink';

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <title>AssetFolio</title>
        <meta name="description" content="Track stocks, crypto, cash and precious metals across portfolios." />
      </head>
      <body>
        <StoreProvider>
          <AuthProvider>
            <SettingsProvider>
              <HtmlLang />
              <NotificationProvider>
                <AppRouterCacheProvider>
                  <AppThemeProvider>
                    <SkipLink />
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
