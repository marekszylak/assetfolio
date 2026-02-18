'use client';
import { Authenticator } from '@aws-amplify/ui-react';
import '@aws-amplify/ui-react/styles.css';
import { Box, Container, Typography, CircularProgress, Paper } from '@mui/material';
import { useRouter } from 'next/navigation';
import { useEffect } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { useTranslation } from '@/hooks/useTranslation';

function RedirectAfterLogin() {
  const router = useRouter();
  const { refresh } = useAuth();
  const { t } = useTranslation();

  useEffect(() => {
    refresh().then(() => router.replace('/'));
  }, [router, refresh]);

  return (
    <Box sx={{ py: 4, textAlign: 'center' }}>
      <CircularProgress />
      <Typography sx={{ mt: 2 }} color="text.secondary">{t('loginRedirecting')}</Typography>
    </Box>
  );
}

export default function LoginPage() {
  const router = useRouter();
  const { user } = useAuth();
  const { t } = useTranslation();

  useEffect(() => {
    if (user) router.replace('/');
  }, [user, router]);

  return (
    <Box
      sx={{
        minHeight: '100vh',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        background: 'linear-gradient(135deg, #3f51b5 0%, #5c6bc0 50%, #7986cb 100%)',
      }}
    >
      <Container maxWidth="sm">
        <Paper sx={{ p: { xs: 3, sm: 5 }, textAlign: 'center' }}>
          <Typography variant="h4" gutterBottom color="primary" fontWeight={700}>
            {t('loginWelcome')}
          </Typography>
          <Typography variant="body2" color="text.secondary" sx={{ mb: 3 }}>
            {process.env.NEXT_PUBLIC_AWS_COGNITO_DOMAIN
              ? t('loginSubtitleGoogle')
              : t('loginSubtitle')}
          </Typography>
          <Authenticator
            socialProviders={
              process.env.NEXT_PUBLIC_AWS_COGNITO_DOMAIN ? ['google'] : []
            }
            loginMechanisms={['email']}
            signUpAttributes={['email']}
          >
            <RedirectAfterLogin />
          </Authenticator>
        </Paper>
      </Container>
    </Box>
  );
}
