'use client';
import '@/lib/auth-config';
import { AppRouterCacheProvider } from '@mui/material-nextjs/v14-appRouter';
import { ThemeProvider, createTheme } from '@mui/material/styles';
import CssBaseline from '@mui/material/CssBaseline';
import StoreProvider from '@/store/StoreProvider';
import { AuthProvider } from '@/contexts/AuthContext';
import { AuthGuard } from '@/components/AuthGuard';
// import type { Metadata } from "next";

// export const metadata: Metadata = {
//   title: "AssetFolio",
//   description: "Created by Marek Szylak",
// };

const theme = createTheme({
  palette: {
    mode: 'light',
    primary: { main: '#1976d2' },
    secondary: { main: '#dc004e' },
  },
});


export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="pl">
      <body>
        <StoreProvider>
          <AuthProvider>
            <AppRouterCacheProvider>
              <ThemeProvider theme={theme}>
                <CssBaseline />
                <AuthGuard>{children}</AuthGuard>
              </ThemeProvider>
            </AppRouterCacheProvider>
          </AuthProvider>
        </StoreProvider>
      </body>
    </html>
  );
}