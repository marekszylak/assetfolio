import { Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PassportModule } from '@nestjs/passport';
import { AuthController } from './auth.controller';
import { AuthService } from './auth.service';
import { resolveAuthMode } from './auth-mode';
import { CognitoJwtStrategy } from './strategies/cognito-jwt.strategy';
import { UsersModule } from '../users/users.module';

@Module({
  imports: [
    PassportModule.register({ defaultStrategy: 'cognito-jwt' }),
    UsersModule,
  ],
  controllers: [AuthController],
  providers: [
    AuthService,
    {
      // The Cognito strategy needs pool settings; in local mode it is not registered at all
      provide: CognitoJwtStrategy,
      inject: [ConfigService, AuthService],
      useFactory: (config: ConfigService, authService: AuthService) =>
        resolveAuthMode() === 'local'
          ? null
          : new CognitoJwtStrategy(config, authService),
    },
  ],
  exports: [AuthService, PassportModule],
})
export class AuthModule {}
