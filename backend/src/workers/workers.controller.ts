import {
  Body,
  Controller,
  Get,
  Patch,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import { WorkersService } from './workers.service';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { User } from '@prisma/client';

const RADII = [1, 5, 10];

@Controller('api/v1/workers')
export class WorkersController {
  constructor(private workersService: WorkersService) {}

  @Post('register')
  @UseGuards(JwtAuthGuard)
  async register(
    @CurrentUser() user: User,
    @Body() body: { categoryId: string; bio?: string; photoUrl?: string },
  ) {
    // Resolve worker by userId from Worker table
    const data = await this.workersService.register(user.id, body);
    return { success: true, data };
  }

  @Patch('availability')
  @UseGuards(JwtAuthGuard)
  async setAvailability(
    @CurrentUser() user: User,
    @Body() body: { isOnline: boolean },
  ) {
    const worker = await this.workersService.getByUserId(user.id);
    if (!worker) return { success: false, error: 'WORKER_NOT_FOUND' };
    const data = await this.workersService.setAvailability(worker.id, body.isOnline);
    return { success: true, data };
  }

  @Patch('location')
  @UseGuards(JwtAuthGuard)
  async updateLocation(
    @CurrentUser() user: User,
    @Body() body: { lat: number; lng: number },
  ) {
    const worker = await this.workersService.getByUserId(user.id);
    if (!worker) return { success: false, error: 'WORKER_NOT_FOUND' };
    await this.workersService.updateLocation(worker.id, body.lat, body.lng);
    return { success: true, message: 'Location updated' };
  }

  @Get('nearby')
  async getNearby(
    @Query('lat') lat: string,
    @Query('lng') lng: string,
    @Query('category') category: string,
  ) {
    const latNum = parseFloat(lat);
    const lngNum = parseFloat(lng);

    for (const radius of RADII) {
      const results = await this.workersService.findNearby(
        latNum,
        lngNum,
        category,
        radius,
      );

      if (results.length > 0) {
        return {
          success: true,
          data: { workers: results, radiusKm: radius },
        };
      }
    }

    return {
      success: true,
      data: {
        workers: [],
        radiusKm: null,
        message:
          'No workers available in your area right now. We are expanding to your area soon.',
      },
    };
  }
}
