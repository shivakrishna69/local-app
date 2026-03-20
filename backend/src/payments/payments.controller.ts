import { Body, Controller, Headers, Post, RawBodyRequest, Req, UseGuards } from '@nestjs/common';
import { Request } from 'express';
import { PaymentsService } from './payments.service';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { User } from '@prisma/client';
import { WorkersService } from '../workers/workers.service';

@Controller('api/v1/payments')
export class PaymentsController {
  constructor(
    private paymentsService: PaymentsService,
    private workersService: WorkersService,
  ) {}

  @Post('subscription/create')
  @UseGuards(JwtAuthGuard)
  async createSubscription(
    @CurrentUser() user: User,
    @Body() body: { plan?: 'basic' | 'pro' },
  ) {
    const worker = await this.workersService.getByUserId(user.id);
    if (!worker) return { success: false, error: 'WORKER_NOT_FOUND' };
    const data = await this.paymentsService.createSubscription(
      worker.id,
      body.plan ?? 'basic',
    );
    return { success: true, data };
  }

  @Post('webhook')
  async webhook(
    @Req() req: RawBodyRequest<Request>,
    @Headers('x-razorpay-signature') signature: string,
  ) {
    const payload = req.rawBody?.toString() ?? '';
    await this.paymentsService.handleWebhook(payload, signature);
    return { success: true };
  }
}
