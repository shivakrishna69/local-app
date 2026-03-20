import { Body, Controller, Get, Param, Patch, Post, UseGuards } from '@nestjs/common';
import { OrdersService } from './orders.service';
import { WorkersService } from '../workers/workers.service';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { User, OrderStatus } from '@prisma/client';

@Controller('api/v1/orders')
@UseGuards(JwtAuthGuard)
export class OrdersController {
  constructor(
    private ordersService: OrdersService,
    private workersService: WorkersService,
  ) {}

  @Post()
  async create(
    @CurrentUser() user: User,
    @Body()
    body: {
      categoryId: string;
      address: string;
      lat: number;
      lng: number;
      description?: string;
    },
  ) {
    const data = await this.ordersService.create(user.id, body);
    return { success: true, data };
  }

  @Get('my')
  async getMyOrders(@CurrentUser() user: User) {
    const data = await this.ordersService.getMyOrders(user.id);
    return { success: true, data };
  }

  @Get(':id')
  async findOne(@Param('id') id: string) {
    const data = await this.ordersService.findById(id);
    return { success: true, data };
  }

  @Patch(':id/accept')
  async accept(@CurrentUser() user: User, @Param('id') id: string) {
    const worker = await this.workersService.getByUserId(user.id);
    if (!worker) return { success: false, error: 'WORKER_NOT_FOUND' };
    const data = await this.ordersService.accept(id, worker.id);
    return { success: true, data };
  }

  @Patch(':id/status')
  async updateStatus(
    @Param('id') id: string,
    @Body() body: { status: OrderStatus; note?: string },
  ) {
    const data = await this.ordersService.updateStatus(id, body.status, body.note);
    return { success: true, data };
  }
}
