import { Amplify } from 'aws-amplify';
import { IS_LOCAL_AUTH } from './authMode';

const region = process.env.NEXT_PUBLIC_AWS_COGNITO_REGION;
const userPoolId = process.env.NEXT_PUBLIC_AWS_COGNITO_USER_POOL_ID;
const userPoolClientId = process.env.NEXT_PUBLIC_AWS_COGNITO_CLIENT_ID;
const domain = process.env.NEXT_PUBLIC_AWS_COGNITO_DOMAIN;

const isConfigured = !!(region && userPoolId && userPoolClientId);

if (IS_LOCAL_AUTH) {
  // Local development: Cognito / Amplify are not used at all (see lib/authMode.ts)
} else if (!isConfigured) {
  if (typeof window !== 'undefined') {
    console.error('Missing Cognito config. Set AWS_COGNITO_* environment variables.');
  }
} else {
  const loginWith: {
    email: boolean;
    oauth?: {
      domain: string;
      scopes: string[];
      responseType: 'code';
      redirectSignIn: string[];
      redirectSignOut: string[];
    };
  } = { email: true };

  if (domain) {
    const baseUrl =
      typeof window !== 'undefined'
        ? window.location.origin
        : process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000';
    loginWith.oauth = {
      domain: domain,
      scopes: ['email', 'profile', 'openid'],
      responseType: 'code',
      redirectSignIn: [`${baseUrl}/login`],
      redirectSignOut: [`${baseUrl}/login`],
    };
  }

  Amplify.configure(
    {
      Auth: {
        Cognito: {
          userPoolId,
          userPoolClientId,
          loginWith,
        },
      },
    },
    { ssr: true }
  );
}

export { isConfigured };
