import { Body, Controller, Post, UseGuards } from '@nestjs/common';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { UsersService } from '../users/users.service';
import { User } from '@prisma/client';

@Controller('api/v1/notifications')
@UseGuards(JwtAuthGuard)
export class NotificationsController {
  constructor(private usersService: UsersService) {}

  @Post('register-token')
  async registerToken(
    @CurrentUser() user: User,
    @Body() body: { token: string },
  ) {
    await this.usersService.saveFcmToken(user.id, body.token);
    return { success: true, message: 'FCM token registered' };
  }
}
