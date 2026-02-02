import { Controller, Get } from '@nestjs/common';
import { CurrentUser } from './decorators/current-user.decorator';
import type { JwtUser } from './decorators/current-user.decorator';

@Controller('auth')
export class AuthController {
  /**
   * Zwraca dane użytkownika z tokena JWT (Cognito).
   * Endpoint chroniony – wymaga nagłówka Authorization: Bearer <id_token>.
   */
  @Get('me')
  me(@CurrentUser() user: JwtUser): JwtUser {
    return user;
  }
}
