import { Body, Controller, Get, Patch, UseGuards } from '@nestjs/common';
import { UsersService } from './users.service';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { User } from '@prisma/client';

@Controller('api/v1/users')
@UseGuards(JwtAuthGuard)
export class UsersController {
  constructor(private usersService: UsersService) {}

  @Get('me')
  async getMe(@CurrentUser() user: User) {
    const data = await this.usersService.getMe(user.id);
    return { success: true, data };
  }

  @Patch('me')
  async updateMe(
    @CurrentUser() user: User,
    @Body() body: { name?: string; avatarUrl?: string },
  ) {
    const data = await this.usersService.updateMe(user.id, body);
    return { success: true, data };
  }
}
