import { Module } from '@nestjs/common';
import { PassportModule } from '@nestjs/passport';
import { AuthController } from './auth.controller';
import { AuthService } from './auth.service';
import { CognitoJwtStrategy } from './strategies/cognito-jwt.strategy';
import { UsersModule } from '../users/users.module';

@Module({
  imports: [
    PassportModule.register({ defaultStrategy: 'cognito-jwt' }),
    UsersModule,
  ],
  controllers: [AuthController],
  providers: [AuthService, CognitoJwtStrategy],
  exports: [AuthService, PassportModule],
})
export class AuthModule {}
