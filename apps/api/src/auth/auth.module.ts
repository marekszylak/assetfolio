import { Module } from '@nestjs/common';
import { PassportModule } from '@nestjs/passport';
import { AuthController } from './auth.controller';
import { CognitoJwtStrategy } from './strategies/cognito-jwt.strategy';

@Module({
  imports: [PassportModule.register({ defaultStrategy: 'cognito-jwt' })],
  controllers: [AuthController],
  providers: [CognitoJwtStrategy],
  exports: [PassportModule],
})
export class AuthModule {}
