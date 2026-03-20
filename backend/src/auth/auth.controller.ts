import { Body, Controller, Post, UseGuards } from '@nestjs/common';
import { AuthService } from './auth.service';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { User, Role } from '@prisma/client';

class SendOtpDto {
  phone: string;
}

class VerifyOtpDto {
  phone: string;
  otp: string;
}

class RegisterDto {
  name: string;
  roles?: Role[];
}

@Controller('api/v1/auth')
export class AuthController {
  constructor(private authService: AuthService) {}

  @Post('send-otp')
  async sendOtp(@Body() body: SendOtpDto) {
    await this.authService.sendOtp(body.phone);
    return { success: true, message: 'OTP sent successfully' };
  }

  @Post('verify-otp')
  async verifyOtp(@Body() body: VerifyOtpDto) {
    const result = await this.authService.verifyOtp(body.phone, body.otp);
    return { success: true, data: result };
  }

  @Post('register')
  @UseGuards(JwtAuthGuard)
  async register(@CurrentUser() user: User, @Body() body: RegisterDto) {
    await this.authService.register(user.id, body);
    return { success: true, message: 'Profile updated' };
  }
}
