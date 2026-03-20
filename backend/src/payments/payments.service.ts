import { Injectable, BadRequestException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PrismaService } from '../prisma/prisma.service';
import Razorpay from 'razorpay';
import crypto from 'crypto';

// Subscription plans (amount in paise)
const PLANS = {
  basic: { amount: 10000, name: 'Basic — ₹100/month' },   // ₹100
  pro: { amount: 20000, name: 'Pro — ₹200/month' },        // ₹200
};

@Injectable()
export class PaymentsService {
  private razorpay: Razorpay;
  private webhookSecret: string;

  constructor(
    private config: ConfigService,
    private prisma: PrismaService,
  ) {
    this.razorpay = new Razorpay({
      key_id: config.get<string>('RAZORPAY_KEY_ID') ?? '',
      key_secret: config.get<string>('RAZORPAY_KEY_SECRET') ?? '',
    });
    this.webhookSecret = config.get<string>('RAZORPAY_WEBHOOK_SECRET') ?? '';
  }

  async createSubscription(workerId: string, plan: 'basic' | 'pro' = 'basic') {
    const selectedPlan = PLANS[plan];

    // Create a Razorpay subscription plan if needed, or use recurring order
    const subscription = await this.razorpay.subscriptions.create({
      plan_id: `plan_${plan}`, // You must create these plans in Razorpay dashboard
      total_count: 12, // 12 months
      quantity: 1,
      notes: { workerId },
    } as Parameters<typeof this.razorpay.subscriptions.create>[0]);

    await this.prisma.subscription.create({
      data: {
        workerId,
        razorpaySubId: subscription.id,
        status: 'created',
        startDate: new Date(),
        endDate: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
        amount: selectedPlan.amount / 100, // Store in rupees
      },
    });

    return { subscriptionId: subscription.id, amount: selectedPlan.amount };
  }

  async handleWebhook(payload: string, signature: string): Promise<void> {
    const expectedSignature = crypto
      .createHmac('sha256', this.webhookSecret)
      .update(payload)
      .digest('hex');

    if (expectedSignature !== signature) {
      throw new BadRequestException('Invalid webhook signature');
    }

    const event = JSON.parse(payload);

    if (event.event === 'subscription.activated') {
      const sub = event.payload.subscription.entity;
      await this.activateSubscription(sub.id);
    } else if (event.event === 'subscription.halted' || event.event === 'subscription.cancelled') {
      const sub = event.payload.subscription.entity;
      await this.deactivateSubscription(sub.id);
    }
  }

  private async activateSubscription(razorpaySubId: string): Promise<void> {
    const sub = await this.prisma.subscription.findUnique({
      where: { razorpaySubId },
    });
    if (!sub) return;

    const endDate = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000);
    await this.prisma.subscription.update({
      where: { razorpaySubId },
      data: { status: 'active', endDate },
    });
    await this.prisma.worker.update({
      where: { id: sub.workerId },
      data: { isSubscribed: true, subscriptionEnd: endDate },
    });
  }

  private async deactivateSubscription(razorpaySubId: string): Promise<void> {
    const sub = await this.prisma.subscription.findUnique({
      where: { razorpaySubId },
    });
    if (!sub) return;

    await this.prisma.subscription.update({
      where: { razorpaySubId },
      data: { status: 'inactive' },
    });
    await this.prisma.worker.update({
      where: { id: sub.workerId },
      data: { isSubscribed: false, isOnline: false },
    });
  }
}
