import {
  Injectable,
  BadRequestException,
  TooManyRequestsException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PrismaService } from '../prisma/prisma.service';
import { RedisService } from '../redis/redis.service';
import twilio from 'twilio';

const OTP_TTL_SECONDS = 5 * 60; // 5 minutes
const OTP_RATE_LIMIT = 3; // max per hour
const OTP_RATE_WINDOW = 60 * 60; // 1 hour in seconds

@Injectable()
export class OtpService {
  private twilioClient: twilio.Twilio;

  constructor(
    private config: ConfigService,
    private prisma: PrismaService,
    private redis: RedisService,
  ) {
    this.twilioClient = twilio(
      config.get<string>('TWILIO_ACCOUNT_SID'),
      config.get<string>('TWILIO_AUTH_TOKEN'),
    );
  }

  async sendOtp(phone: string): Promise<void> {
    await this.checkRateLimit(phone);

    const otp = this.generateOtp();
    const expiresAt = new Date(Date.now() + OTP_TTL_SECONDS * 1000);

    // Invalidate previous unused OTPs for this phone
    await this.prisma.otpLog.updateMany({
      where: { phone, used: false },
      data: { used: true },
    });

    await this.prisma.otpLog.create({
      data: { phone, otp, expiresAt },
    });

    // Cache OTP in Redis for fast lookup
    await this.redis.set(`otp:${phone}`, otp, OTP_TTL_SECONDS);

    await this.twilioClient.messages.create({
      body: `Your LokalKaam OTP is ${otp}. Valid for 5 minutes. Do not share this with anyone.`,
      from: this.config.get<string>('TWILIO_PHONE_NUMBER'),
      to: phone,
    });
  }

  async verifyOtp(phone: string, otp: string): Promise<boolean> {
    const cached = await this.redis.get(`otp:${phone}`);
    if (cached === otp) {
      await this.redis.del(`otp:${phone}`);
      await this.prisma.otpLog.updateMany({
        where: { phone, otp, used: false },
        data: { used: true },
      });
      return true;
    }

    // Fallback to DB
    const record = await this.prisma.otpLog.findFirst({
      where: {
        phone,
        otp,
        used: false,
        expiresAt: { gt: new Date() },
      },
      orderBy: { createdAt: 'desc' },
    });

    if (!record) return false;

    await this.prisma.otpLog.update({
      where: { id: record.id },
      data: { used: true },
    });

    return true;
  }

  private generateOtp(): string {
    return Math.floor(100000 + Math.random() * 900000).toString();
  }

  private async checkRateLimit(phone: string): Promise<void> {
    const key = `otp_rate:${phone}`;
    const count = await this.redis.incr(key);
    if (count === 1) {
      await this.redis.expire(key, OTP_RATE_WINDOW);
    }
    if (count > OTP_RATE_LIMIT) {
      throw new TooManyRequestsException(
        'Too many OTP requests. Please try again after 1 hour.',
      );
    }
  }
}
