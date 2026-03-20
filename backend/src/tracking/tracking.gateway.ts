import {
  ConnectedSocket,
  MessageBody,
  OnGatewayConnection,
  OnGatewayDisconnect,
  SubscribeMessage,
  WebSocketGateway,
  WebSocketServer,
} from '@nestjs/websockets';
import { Server, Socket } from 'socket.io';
import { WorkersService } from '../workers/workers.service';

@WebSocketGateway({
  cors: { origin: '*' },
  namespace: '/',
})
export class TrackingGateway implements OnGatewayConnection, OnGatewayDisconnect {
  @WebSocketServer()
  server: Server;

  constructor(private workersService: WorkersService) {}

  handleConnection(client: Socket) {
    console.log(`Socket connected: ${client.id}`);
  }

  handleDisconnect(client: Socket) {
    console.log(`Socket disconnected: ${client.id}`);
  }

  @SubscribeMessage('worker:go-online')
  async handleGoOnline(
    @ConnectedSocket() client: Socket,
    @MessageBody() data: { workerId: string },
  ) {
    await this.workersService.setAvailability(data.workerId, true);
    client.join(`worker:${data.workerId}`);
    return { event: 'worker:online', data: { status: 'online' } };
  }

  @SubscribeMessage('worker:go-offline')
  async handleGoOffline(
    @ConnectedSocket() client: Socket,
    @MessageBody() data: { workerId: string },
  ) {
    await this.workersService.setAvailability(data.workerId, false);
    client.leave(`worker:${data.workerId}`);
    return { event: 'worker:offline', data: { status: 'offline' } };
  }

  @SubscribeMessage('worker:location-update')
  async handleLocationUpdate(
    @ConnectedSocket() _client: Socket,
    @MessageBody() data: { workerId: string; lat: number; lng: number; orderId?: string },
  ) {
    await this.workersService.updateLocation(data.workerId, data.lat, data.lng);

    // Broadcast to customer tracking the order
    if (data.orderId) {
      this.server.to(`order:${data.orderId}`).emit('order:worker-location', {
        lat: data.lat,
        lng: data.lng,
        workerId: data.workerId,
      });
    }
  }

  @SubscribeMessage('order:track')
  handleTrackOrder(
    @ConnectedSocket() client: Socket,
    @MessageBody() data: { orderId: string },
  ) {
    client.join(`order:${data.orderId}`);
  }

  // Called internally by OrdersService after dispatch
  emitNewOrderToWorker(workerId: string, orderPayload: object) {
    this.server.to(`worker:${workerId}`).emit('order:new-request', orderPayload);
  }

  emitOrderStatusUpdate(orderId: string, status: string) {
    this.server.to(`order:${orderId}`).emit('order:status-update', { orderId, status });
  }
}
