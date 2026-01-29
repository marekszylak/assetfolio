'use client';
import { AppRouterCacheProvider } from '@mui/material-nextjs/v14-appRouter'; // Dodaj to
import { ThemeProvider, createTheme } from '@mui/material/styles';
import CssBaseline from '@mui/material/CssBaseline';
import StoreProvider from '@/store/StoreProvider';
// import type { Metadata } from "next";

// export const metadata: Metadata = {
//   title: "AssetFolio",
//   description: "Created by pan Kara",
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
    <html lang="en">
      <body>
        <StoreProvider>
          {/* To jest klucz do naprawy błędu Hydracji - żeby stylować komponenty w Next.js */}
          <AppRouterCacheProvider>
            <ThemeProvider theme={theme}>
              <CssBaseline />
              {children}
            </ThemeProvider>
          </AppRouterCacheProvider>
        </StoreProvider>
      </body>
    </html>
  );
}