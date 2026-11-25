/**
 * Seeds an authenticated AWS Amplify (Cognito) session without talking to Cognito.
 *
 * Amplify v6 configured with `ssr: true` keeps tokens in cookies and only *decodes* them on the
 * client (signatures are verified by the API, which is stubbed in E2E). Writing well-formed,
 * non-expired JWTs into the expected cookie keys is therefore enough for `getCurrentUser()` and
 * `fetchAuthSession()` to treat the browser as signed in.
 */

export interface E2EUser {
  sub: string;
  email: string;
}

export const DEFAULT_USER: E2EUser = {
  sub: '11111111-2222-3333-4444-555555555555',
  email: 'e2e.user@example.com',
};

function base64Url(value: object): string {
  return btoa(JSON.stringify(value)).replace(/=+$/, '').replace(/\+/g, '-').replace(/\//g, '_');
}

export function fakeJwt(payload: Record<string, unknown>): string {
  return `${base64Url({ alg: 'RS256', kid: 'e2e', typ: 'JWT' })}.${base64Url(payload)}.e2e-signature`;
}

export function seedCognitoSession(user: E2EUser = DEFAULT_USER) {
  const clientId: string = Cypress.env('cognitoClientId');
  const issuer = `https://cognito-idp.${Cypress.env('cognitoRegion')}.amazonaws.com/${Cypress.env('cognitoUserPoolId')}`;
  const now = Math.floor(Date.now() / 1000);
  const username = user.sub;

  const common = { sub: user.sub, iss: issuer, iat: now, auth_time: now, exp: now + 3600 };
  const idToken = fakeJwt({
    ...common,
    aud: clientId,
    token_use: 'id',
    email: user.email,
    email_verified: true,
    'cognito:username': username,
  });
  const accessToken = fakeJwt({ ...common, client_id: clientId, token_use: 'access', username, scope: 'aws.cognito.signin.user.admin' });

  const prefix = `CognitoIdentityServiceProvider.${clientId}`;
  const cookies: Record<string, string> = {
    [`${prefix}.LastAuthUser`]: username,
    [`${prefix}.${username}.idToken`]: idToken,
    [`${prefix}.${username}.accessToken`]: accessToken,
    [`${prefix}.${username}.refreshToken`]: 'e2e-refresh-token',
    [`${prefix}.${username}.clockDrift`]: '0',
    [`${prefix}.${username}.signInDetails`]: JSON.stringify({ loginId: user.email, authFlowType: 'USER_SRP_AUTH' }),
  };

  Object.entries(cookies).forEach(([name, value]) => {
    cy.setCookie(name, encodeURIComponent(value), { path: '/', sameSite: 'lax' });
  });
}
