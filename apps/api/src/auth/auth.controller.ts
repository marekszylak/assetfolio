import { Controller, Delete, Get } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { CurrentUser } from './decorators/current-user.decorator';
import type { JwtUser } from './decorators/current-user.decorator';
import { UsersService } from '../users/users.service';

@ApiTags('Auth')
@ApiBearerAuth()
@Controller('auth')
export class AuthController {
  constructor(private readonly usersService: UsersService) {}

  /**
   * Returns user data from JWT token (Cognito).
   * Protected endpoint – requires Authorization: Bearer <id_token> header.
   */
  @Get('me')
  @ApiOperation({ summary: 'Get current authenticated user from JWT' })
  me(@CurrentUser() user: JwtUser): JwtUser {
    return user;
  }

  /**
   * Delete the current user's account and all associated data.
   */
  @Delete('account')
  @ApiOperation({ summary: 'Delete current user account and all data' })
  async deleteAccount(@CurrentUser('userId') userId: string) {
    await this.usersService.remove(userId);
    return { deleted: true };
  }
}
