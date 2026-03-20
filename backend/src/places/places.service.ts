import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import axios from 'axios';

const MAPS_BASE = 'https://maps.googleapis.com/maps/api';

@Injectable()
export class PlacesService {
  private apiKey: string;

  constructor(private config: ConfigService) {
    this.apiKey = config.get<string>('GOOGLE_MAPS_BACKEND_API_KEY') ?? '';
  }

  async nearbySearch(lat: number, lng: number, keyword: string, radius = 5000) {
    const { data } = await axios.get(`${MAPS_BASE}/place/nearbysearch/json`, {
      params: {
        location: `${lat},${lng}`,
        radius,
        keyword,
        key: this.apiKey,
      },
    });
    return data;
  }

  async placeDetails(placeId: string) {
    const { data } = await axios.get(`${MAPS_BASE}/place/details/json`, {
      params: { place_id: placeId, key: this.apiKey },
    });
    return data;
  }

  async directions(
    originLat: number,
    originLng: number,
    destLat: number,
    destLng: number,
  ) {
    const { data } = await axios.get(`${MAPS_BASE}/directions/json`, {
      params: {
        origin: `${originLat},${originLng}`,
        destination: `${destLat},${destLng}`,
        mode: 'driving',
        key: this.apiKey,
      },
    });
    return data;
  }
}
