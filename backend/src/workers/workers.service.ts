import { Injectable, ConflictException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { RedisService } from '../redis/redis.service';

const LOCATION_CACHE_KEY = (workerId: string) => `worker:loc:${workerId}`;
const LOCATION_PERSIST_INTERVAL = 5 * 60; // 5 minutes in seconds

@Injectable()
export class WorkersService {
  constructor(
    private prisma: PrismaService,
    private redis: RedisService,
  ) {}

  async register(
    userId: string,
    data: { categoryId: string; bio?: string; photoUrl?: string },
  ) {
    const existing = await this.prisma.worker.findUnique({ where: { userId } });
    if (existing) throw new ConflictException('Worker profile already exists');

    return this.prisma.worker.create({
      data: { userId, ...data },
      include: { category: true, user: true },
    });
  }

  async setAvailability(workerId: string, isOnline: boolean) {
    const worker = await this.prisma.worker.update({
      where: { id: workerId },
      data: { isOnline },
    });
    if (!isOnline) {
      await this.redis.del(LOCATION_CACHE_KEY(workerId));
    }
    return worker;
  }

  async updateLocation(
    workerId: string,
    lat: number,
    lng: number,
  ): Promise<void> {
    const payload = JSON.stringify({ lat, lng, updatedAt: Date.now() });
    await this.redis.set(LOCATION_CACHE_KEY(workerId), payload, LOCATION_PERSIST_INTERVAL);
  }

  async getCachedLocation(
    workerId: string,
  ): Promise<{ lat: number; lng: number } | null> {
    const raw = await this.redis.get(LOCATION_CACHE_KEY(workerId));
    return raw ? JSON.parse(raw) : null;
  }

  /**
   * Find nearby workers using PostGIS ST_DWithin.
   * Returns workers within radiusKm, ordered by distance.
   */
  async findNearby(
    lat: number,
    lng: number,
    categorySlug: string,
    radiusKm: number,
  ): Promise<{ worker: any; distanceKm: number }[]> {
    const category = await this.prisma.category.findUnique({
      where: { slug: categorySlug },
    });
    if (!category) return [];

    // Raw SQL using PostGIS
    const radiusMeters = radiusKm * 1000;
    const results: Array<{ id: string; distance_m: number }> =
      await this.prisma.$queryRaw`
        SELECT w.id,
               ST_Distance(
                 w.location::geography,
                 ST_SetSRID(ST_MakePoint(${lng}, ${lat}), 4326)::geography
               ) AS distance_m
        FROM "Worker" w
        WHERE w."categoryId" = ${category.id}
          AND w."isOnline" = true
          AND w."isSubscribed" = true
          AND w.location IS NOT NULL
          AND ST_DWithin(
            w.location::geography,
            ST_SetSRID(ST_MakePoint(${lng}, ${lat}), 4326)::geography,
            ${radiusMeters}
          )
        ORDER BY distance_m ASC
        LIMIT 20
      `;

    const workerIds = results.map((r) => r.id);
    const workers = await this.prisma.worker.findMany({
      where: { id: { in: workerIds } },
      include: { user: { select: { name: true, phone: true } }, category: true },
    });

    return results.map((r) => ({
      worker: workers.find((w) => w.id === r.id)!,
      distanceKm: Math.round((r.distance_m / 1000) * 10) / 10,
    }));
  }

  async getByUserId(userId: string) {
    return this.prisma.worker.findUnique({
      where: { userId },
      include: { category: true, user: { select: { name: true, phone: true } } },
    });
  }
}
