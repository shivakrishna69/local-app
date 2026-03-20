'use client';

import { useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { loadGoogleMaps, getCurrentPosition } from '@/lib/maps';
import { getCategories } from '@/lib/api';
import CategoryGrid from '@/components/ui/CategoryGrid';
import SearchBar from '@/components/ui/SearchBar';

export default function HomePage() {
  const mapRef = useRef<HTMLDivElement>(null);
  const mapInstanceRef = useRef<google.maps.Map | null>(null);
  const router = useRouter();

  const [userLocation, setUserLocation] = useState<{ lat: number; lng: number } | null>(null);
  const [categories, setCategories] = useState<{ id: string; name: string; slug: string; icon: string }[]>([]);
  const [showCategories, setShowCategories] = useState(false);

  useEffect(() => {
    async function init() {
      await loadGoogleMaps();

      const pos = await getCurrentPosition().catch(() => ({
        coords: { latitude: 17.385, longitude: 78.4867 }, // Default: Hyderabad
      }));

      const center = { lat: pos.coords.latitude, lng: pos.coords.longitude };
      setUserLocation(center);

      if (mapRef.current) {
        const map = new window.google.maps.Map(mapRef.current, {
          center,
          zoom: 15,
          disableDefaultUI: true,
          gestureHandling: 'greedy',
          styles: [
            { featureType: 'poi', elementType: 'labels', stylers: [{ visibility: 'off' }] },
          ],
        });
        mapInstanceRef.current = map;

        // Blue dot for user location
        new window.google.maps.Marker({
          position: center,
          map,
          icon: {
            path: window.google.maps.SymbolPath.CIRCLE,
            scale: 10,
            fillColor: '#0F6E56',
            fillOpacity: 1,
            strokeColor: '#fff',
            strokeWeight: 2,
          },
        });
      }
    }

    init();
  }, []);

  useEffect(() => {
    getCategories()
      .then((res) => setCategories(res.data.data))
      .catch(console.error);
  }, []);

  function handleSearch(query: string) {
    if (!userLocation) return;
    const slug = query.toLowerCase().replace(/\s+/g, '-');
    router.push(
      `/search?category=${slug}&lat=${userLocation.lat}&lng=${userLocation.lng}`,
    );
  }

  return (
    <div className="relative h-screen w-full overflow-hidden">
      {/* Full-screen map */}
      <div ref={mapRef} className="map-full" />

      {/* Floating top bar */}
      <div className="absolute top-0 left-0 right-0 z-10 px-4 pt-safe-top pt-4">
        <div className="flex items-center gap-3">
          <div className="flex-1">
            <SearchBar
              onSearch={handleSearch}
              onFocus={() => setShowCategories(true)}
              placeholder="Search electrician, plumber, barber..."
            />
          </div>
          <button
            onClick={() => router.push('/auth/login')}
            className="h-11 w-11 rounded-full bg-white shadow-md flex items-center justify-center text-lg"
          >
            👤
          </button>
        </div>
      </div>

      {/* Category grid — slides up on search focus */}
      {showCategories && (
        <div className="bottom-sheet px-4 py-6 max-h-[60vh] overflow-y-auto">
          <div className="w-12 h-1 bg-gray-200 rounded-full mx-auto mb-4" />
          <h2 className="text-lg font-semibold text-gray-900 mb-4">
            What do you need?
          </h2>
          <CategoryGrid
            categories={categories}
            onSelect={(slug) => {
              setShowCategories(false);
              handleSearch(slug);
            }}
          />
        </div>
      )}

      {/* Tap anywhere on map to close sheet */}
      {showCategories && (
        <div
          className="fixed inset-0 z-40"
          onClick={() => setShowCategories(false)}
        />
      )}
    </div>
  );
}
