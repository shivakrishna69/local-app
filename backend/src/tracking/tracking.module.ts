import { Module } from '@nestjs/common';
import { TrackingGateway } from './tracking.gateway';
import { WorkersModule } from '../workers/workers.module';

@Module({
  imports: [WorkersModule],
  providers: [TrackingGateway],
  exports: [TrackingGateway],
})
export class TrackingModule {}
