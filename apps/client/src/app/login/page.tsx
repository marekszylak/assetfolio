'use client';
import { Authenticator } from '@aws-amplify/ui-react';
import '@aws-amplify/ui-react/styles.css';
import { Box, Container, Typography, CircularProgress } from '@mui/material';
import { useRouter } from 'next/navigation';
import { useEffect } from 'react';
import { useAuth } from '@/contexts/AuthContext';

function RedirectAfterLogin() {
  const router = useRouter();
  const { refresh } = useAuth();

  useEffect(() => {
    refresh().then(() => router.replace('/'));
  }, [router, refresh]);

  return (
    <Box sx={{ py: 4, textAlign: 'center' }}>
      <CircularProgress />
      <Typography sx={{ mt: 2 }}>Przekierowanie...</Typography>
    </Box>
  );
}

export default function LoginPage() {
  const router = useRouter();
  const { user } = useAuth();

  useEffect(() => {
    if (user) router.replace('/');
  }, [user, router]);

  return (
    <Container maxWidth="sm">
      <Box sx={{ mt: 8, display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
        <Typography variant="h4" gutterBottom>
          Witaj w AssetFolio
        </Typography>
        <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
          Zaloguj się przez email
          {process.env.NEXT_PUBLIC_AWS_COGNITO_DOMAIN && ' lub Google'}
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
      </Box>
    </Container>
  );
}