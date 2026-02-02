import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class AuthService {
  constructor(private prisma: PrismaService) {}

  /**
   * Upsert user from Cognito data.
   * Returns User from DB (id needed for portfolios).
   */
  async syncUser(cognitoSub: string, email: string) {
    return this.prisma.user.upsert({
      where: { cognitoSub },
      create: { cognitoSub, email },
      update: { email, updatedAt: new Date() },
    });
  }

  async findByCognitoSub(cognitoSub: string) {
    return this.prisma.user.findUnique({
      where: { cognitoSub },
    });
  }
}
