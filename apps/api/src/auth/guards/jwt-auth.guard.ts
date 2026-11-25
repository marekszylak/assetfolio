import {
  ExecutionContext,
  Injectable,
  Logger,
  UnauthorizedException,
} from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';
import { Reflector } from '@nestjs/core';
import type { Request } from 'express';
import { IS_PUBLIC_KEY } from '../decorators/public.decorator';
import type { JwtUser } from '../decorators/current-user.decorator';
import { AuthService } from '../auth.service';
import {
  LOCAL_AUTH_TOKEN,
  LOCAL_DEMO_USER,
  resolveAuthMode,
  type AuthMode,
} from '../auth-mode';

@Injectable()
export class JwtAuthGuard extends AuthGuard('cognito-jwt') {
  private readonly logger = new Logger(JwtAuthGuard.name);
  private readonly mode: AuthMode = resolveAuthMode();

  constructor(
    private readonly reflector: Reflector,
    private readonly authService: AuthService,
  ) {
    super();
    if (this.mode === 'local') {
      this.logger.warn(
        `AUTH_MODE=local – Cognito is bypassed, all requests act as ${LOCAL_DEMO_USER.email}. Development only!`,
      );
    }
  }

  canActivate(context: ExecutionContext) {
    const isPublic = this.reflector.getAllAndOverride<boolean>(IS_PUBLIC_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);
    if (isPublic) {
      return true;
    }
    if (this.mode === 'local') {
      return this.authenticateLocal(context);
    }
    return super.canActivate(context);
  }

  handleRequest<TUser>(err: Error | null, user: TUser): TUser {
    if (err || !user) {
      throw err ?? new UnauthorizedException('Invalid or missing token');
    }
    return user;
  }

  /** Local mode still requires the (well-known) bearer token so 401 handling behaves as in production. */
  private async authenticateLocal(context: ExecutionContext): Promise<boolean> {
    const request = context
      .switchToHttp()
      .getRequest<Request & { user?: JwtUser }>();
    if (request.headers.authorization !== `Bearer ${LOCAL_AUTH_TOKEN}`) {
      throw new UnauthorizedException('Invalid or missing token');
    }
    const user = await this.authService.syncUser(
      LOCAL_DEMO_USER.sub,
      LOCAL_DEMO_USER.email,
    );
    request.user = {
      sub: LOCAL_DEMO_USER.sub,
      email: LOCAL_DEMO_USER.email,
      userId: user.id,
    };
    return true;
  }
}
