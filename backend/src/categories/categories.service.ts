import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

const SEED_CATEGORIES = [
  { name: 'Electrician', slug: 'electrician', icon: '⚡' },
  { name: 'Plumber', slug: 'plumber', icon: '🔧' },
  { name: 'Carpenter', slug: 'carpenter', icon: '🪚' },
  { name: 'Painter', slug: 'painter', icon: '🖌️' },
  { name: 'Welder', slug: 'welder', icon: '🔥' },
  { name: 'Barber / Hair stylist', slug: 'barber', icon: '✂️' },
  { name: 'Beautician', slug: 'beautician', icon: '💄' },
  { name: 'Tailor', slug: 'tailor', icon: '🧵' },
  { name: 'AC Repair technician', slug: 'ac-repair', icon: '❄️' },
  { name: 'Mobile repair technician', slug: 'mobile-repair', icon: '📱' },
  { name: 'TV / Electronics repair', slug: 'electronics-repair', icon: '📺' },
  { name: 'Kirana delivery', slug: 'kirana-delivery', icon: '🛒' },
  { name: 'Tiffin / Food delivery', slug: 'food-delivery', icon: '🍱' },
  { name: 'Hardware shop', slug: 'hardware-shop', icon: '🔩' },
  { name: 'DJ / Sound system', slug: 'dj', icon: '🎵' },
  { name: 'Tent house / Event decoration', slug: 'events', icon: '🎪' },
  { name: 'Architect / Civil engineer', slug: 'architect', icon: '🏗️' },
  { name: 'Mason (Raj Mistri)', slug: 'mason', icon: '🧱' },
  { name: 'Farmer / Farm worker', slug: 'farm-worker', icon: '🌾' },
  { name: 'Café / Restaurant staff', slug: 'cafe-staff', icon: '☕' },
  { name: 'Receptionist / Office staff', slug: 'office-staff', icon: '🖥️' },
  { name: 'Security guard', slug: 'security', icon: '🔒' },
  { name: 'Driving (local trips / goods)', slug: 'driver', icon: '🚗' },
  { name: 'Pest control', slug: 'pest-control', icon: '🐛' },
  { name: 'Cleaning service', slug: 'cleaning', icon: '🧹' },
];

@Injectable()
export class CategoriesService {
  constructor(private prisma: PrismaService) {}

  async findAll() {
    return this.prisma.category.findMany({
      where: { isActive: true },
      orderBy: { name: 'asc' },
    });
  }

  async create(data: { name: string; slug: string; icon?: string }) {
    return this.prisma.category.create({ data });
  }

  async update(id: string, data: { name?: string; icon?: string; isActive?: boolean }) {
    return this.prisma.category.update({ where: { id }, data });
  }

  async seed() {
    for (const cat of SEED_CATEGORIES) {
      await this.prisma.category.upsert({
        where: { slug: cat.slug },
        update: {},
        create: cat,
      });
    }
  }
}
