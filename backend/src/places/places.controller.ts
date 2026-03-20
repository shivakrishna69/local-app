import { Controller, Get, Param, Query } from '@nestjs/common';
import { PlacesService } from './places.service';

@Controller('api/v1/places')
export class PlacesController {
  constructor(private placesService: PlacesService) {}

  @Get('nearby')
  async nearby(
    @Query('lat') lat: string,
    @Query('lng') lng: string,
    @Query('keyword') keyword: string,
    @Query('radius') radius?: string,
  ) {
    const data = await this.placesService.nearbySearch(
      parseFloat(lat),
      parseFloat(lng),
      keyword,
      radius ? parseInt(radius) : 5000,
    );
    return { success: true, data };
  }

  @Get('details/:placeId')
  async details(@Param('placeId') placeId: string) {
    const data = await this.placesService.placeDetails(placeId);
    return { success: true, data };
  }

  @Get('directions')
  async directions(
    @Query('originLat') oLat: string,
    @Query('originLng') oLng: string,
    @Query('destLat') dLat: string,
    @Query('destLng') dLng: string,
  ) {
    const data = await this.placesService.directions(
      parseFloat(oLat),
      parseFloat(oLng),
      parseFloat(dLat),
      parseFloat(dLng),
    );
    return { success: true, data };
  }
}
