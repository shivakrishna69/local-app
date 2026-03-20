import { Injectable, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { PrismaService } from '../prisma/prisma.service';
import { OtpService } from './otp.service';
import { Role } from '@prisma/client';

@Injectable()
export class AuthService {
  constructor(
    private prisma: PrismaService,
    private jwtService: JwtService,
    private otpService: OtpService,
  ) {}

  async sendOtp(phone: string): Promise<void> {
    this.validateIndianPhone(phone);
    await this.otpService.sendOtp(phone);
  }

  async verifyOtp(
    phone: string,
    otp: string,
  ): Promise<{ token: string; isNewUser: boolean }> {
    this.validateIndianPhone(phone);

    const valid = await this.otpService.verifyOtp(phone, otp);
    if (!valid) {
      throw new UnauthorizedException('Invalid or expired OTP');
    }

    let user = await this.prisma.user.findUnique({ where: { phone } });
    const isNewUser = !user;

    if (!user) {
      user = await this.prisma.user.create({
        data: { phone, roles: [Role.CUSTOMER] },
      });
    }

    const token = this.jwtService.sign({ sub: user.id, phone: user.phone });
    return { token, isNewUser };
  }

  async register(
    userId: string,
    data: { name: string; roles?: Role[] },
  ): Promise<void> {
    await this.prisma.user.update({
      where: { id: userId },
      data: {
        name: data.name,
        roles: data.roles ?? [Role.CUSTOMER],
      },
    });
  }

  private validateIndianPhone(phone: string): void {
    const regex = /^\+91[6-9]\d{9}$/;
    if (!regex.test(phone)) {
      throw new UnauthorizedException(
        'Invalid phone number. Use format: +91XXXXXXXXXX',
      );
    }
  }
}
