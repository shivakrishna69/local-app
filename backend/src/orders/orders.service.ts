import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { WorkersService } from '../workers/workers.service';
import { NotificationsService } from '../notifications/notifications.service';
import { OrderStatus } from '@prisma/client';

const DISPATCH_RADII = [1, 5, 10];

@Injectable()
export class OrdersService {
  constructor(
    private prisma: PrismaService,
    private workersService: WorkersService,
    private notifications: NotificationsService,
  ) {}

  async create(
    customerId: string,
    data: {
      categoryId: string;
      address: string;
      lat: number;
      lng: number;
      description?: string;
    },
  ) {
    const category = await this.prisma.category.findUnique({
      where: { id: data.categoryId },
    });
    if (!category) throw new NotFoundException('Category not found');

    const order = await this.prisma.order.create({
      data: { customerId, ...data },
      include: { category: true },
    });

    // Dispatch — find nearest worker and notify
    await this.dispatch(order.id, category.slug, data.lat, data.lng);

    return order;
  }

  async dispatch(
    orderId: string,
    categorySlug: string,
    lat: number,
    lng: number,
  ): Promise<void> {
    for (const radius of DISPATCH_RADII) {
      const nearby = await this.workersService.findNearby(
        lat,
        lng,
        categorySlug,
        radius,
      );

      if (nearby.length === 0) continue;

      // Update order with first candidate
      const firstWorker = nearby[0].worker;
      await this.prisma.order.update({
        where: { id: orderId },
        data: { workerId: firstWorker.id, status: OrderStatus.REQUESTED },
      });

      // Send push notification to worker
      const workerUser = await this.prisma.user.findUnique({
        where: { id: firstWorker.userId },
        select: { fcmTokens: true },
      });

      if (workerUser?.fcmTokens.length) {
        await this.notifications.sendToTokens(workerUser.fcmTokens, {
          title: 'New Job Request!',
          body: `You have a new ${categorySlug} job nearby. Accept within 60 seconds.`,
          data: { orderId, type: 'NEW_ORDER' },
        });
      }
      return;
    }
  }

  async findById(orderId: string) {
    const order = await this.prisma.order.findUnique({
      where: { id: orderId },
      include: {
        customer: { select: { name: true, phone: true } },
        worker: {
          include: { user: { select: { name: true, phone: true } } },
        },
        category: true,
        events: { orderBy: { createdAt: 'asc' } },
      },
    });
    if (!order) throw new NotFoundException('Order not found');
    return order;
  }

  async accept(orderId: string, workerId: string) {
    const order = await this.prisma.order.findUnique({ where: { id: orderId } });
    if (!order || order.workerId !== workerId) {
      throw new NotFoundException('Order not found or not assigned to you');
    }

    return this.prisma.order.update({
      where: { id: orderId },
      data: {
        status: OrderStatus.ACCEPTED,
        events: { create: { status: OrderStatus.ACCEPTED } },
      },
    });
  }

  async updateStatus(
    orderId: string,
    status: OrderStatus,
    note?: string,
  ) {
    return this.prisma.order.update({
      where: { id: orderId },
      data: {
        status,
        events: { create: { status, note } },
      },
    });
  }

  async getMyOrders(userId: string) {
    return this.prisma.order.findMany({
      where: {
        OR: [
          { customerId: userId },
          { worker: { userId } },
        ],
      },
      include: { category: true, worker: { include: { user: { select: { name: true } } } } },
      orderBy: { createdAt: 'desc' },
    });
  }
}
