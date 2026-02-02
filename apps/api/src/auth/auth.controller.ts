import { Controller, Get } from '@nestjs/common';
import { CurrentUser } from './decorators/current-user.decorator';
import type { JwtUser } from './decorators/current-user.decorator';

@Controller('auth')
export class AuthController {
  /**
   * Returns user data from JWT token (Cognito).
   * Protected endpoint – requires Authorization: Bearer <id_token> header.
   */
  @Get('me')
  me(@CurrentUser() user: JwtUser): JwtUser {
    return user;
  }
}
