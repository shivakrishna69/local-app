import { Body, Controller, Get, Param, Patch, Post, UseGuards } from '@nestjs/common';
import { CategoriesService } from './categories.service';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';

@Controller('api/v1/categories')
export class CategoriesController {
  constructor(private categoriesService: CategoriesService) {}

  @Get()
  async findAll() {
    const data = await this.categoriesService.findAll();
    return { success: true, data };
  }

  @Post()
  @UseGuards(JwtAuthGuard)
  async create(@Body() body: { name: string; slug: string; icon?: string }) {
    const data = await this.categoriesService.create(body);
    return { success: true, data };
  }

  @Patch(':id')
  @UseGuards(JwtAuthGuard)
  async update(
    @Param('id') id: string,
    @Body() body: { name?: string; icon?: string; isActive?: boolean },
  ) {
    const data = await this.categoriesService.update(id, body);
    return { success: true, data };
  }
}
