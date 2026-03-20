import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class UsersService {
  constructor(private prisma: PrismaService) {}

  async getMe(userId: string) {
    return this.prisma.user.findUnique({
      where: { id: userId },
      include: { worker: { include: { category: true } } },
    });
  }

  async updateMe(userId: string, data: { name?: string; avatarUrl?: string }) {
    return this.prisma.user.update({ where: { id: userId }, data });
  }

  async saveFcmToken(userId: string, token: string) {
    const user = await this.prisma.user.findUnique({ where: { id: userId } });
    if (!user) return;
    const tokens = Array.from(new Set([...(user.fcmTokens ?? []), token]));
    await this.prisma.user.update({
      where: { id: userId },
      data: { fcmTokens: tokens },
    });
  }
}
