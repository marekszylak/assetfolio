import { Injectable, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PassportStrategy } from '@nestjs/passport';
import { passportJwtSecret } from 'jwks-rsa';
import { ExtractJwt, Strategy, StrategyOptions } from 'passport-jwt';
import { AuthService } from '../auth.service';

/**
 * Payload from JWT issued by AWS Cognito (ID Token).
 * sub = Cognito User ID (UUID), email may be in payload or claims.
 */
export interface CognitoJwtPayload {
  sub: string;
  email?: string;
  'cognito:username'?: string;
  token_use?: string;
  iss: string;
  aud: string;
  exp: number;
  iat: number;
}

@Injectable()
export class CognitoJwtStrategy extends PassportStrategy(
  Strategy,
  'cognito-jwt',
) {
  constructor(
    config: ConfigService,
    private authService: AuthService,
  ) {
    const region = config.get<string>('AWS_COGNITO_REGION');
    const userPoolId = config.get<string>('AWS_COGNITO_USER_POOL_ID');
    const clientId = config.get<string>('AWS_COGNITO_CLIENT_ID');

    if (!region || !userPoolId || !clientId) {
      throw new Error(
        'AWS_COGNITO_REGION, AWS_COGNITO_USER_POOL_ID and AWS_COGNITO_CLIENT_ID must be set',
      );
    }

    const issuer = `https://cognito-idp.${region}.amazonaws.com/${userPoolId}`;
    const jwksUri = `${issuer}/.well-known/jwks.json`;

    const options: StrategyOptions = {
      jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
      ignoreExpiration: false,
      audience: clientId,
      issuer,
      algorithms: ['RS256'],
      secretOrKeyProvider: passportJwtSecret({
        cache: true,
        rateLimit: true,
        jwksRequestsPerMinute: 5,
        jwksUri,
      }),
    };

    super(options);
  }

  async validate(payload: CognitoJwtPayload): Promise<{
    sub: string;
    email?: string;
    userId: string;
  }> {
    if (payload.token_use && payload.token_use !== 'id') {
      throw new UnauthorizedException('Use ID token for authentication');
    }
    const email = payload.email ?? payload['cognito:username'] ?? '';
    const user = await this.authService.syncUser(payload.sub, email);
    return {
      sub: payload.sub,
      email,
      userId: user.id,
    };
  }
}
