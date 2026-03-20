'use client';

import { useEffect, useRef, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { getNearbyWorkers } from '@/lib/api';
import { loadGoogleMaps } from '@/lib/maps';
import WorkerCard from '@/components/worker/WorkerCard';

interface WorkerResult {
  worker: {
    id: string;
    photoUrl?: string;
    user: { name: string };
    category: { name: string; icon: string };
    rating: number;
    totalJobs: number;
  };
  distanceKm: number;
}

export default function SearchPage() {
  const router = useRouter();
  const params = useSearchParams();
  const mapRef = useRef<HTMLDivElement>(null);

  const category = params.get('category') ?? '';
  const lat = parseFloat(params.get('lat') ?? '17.385');
  const lng = parseFloat(params.get('lng') ?? '78.4867');

  const [results, setResults] = useState<WorkerResult[]>([]);
  const [loading, setLoading] = useState(true);
  const [radiusKm, setRadiusKm] = useState<number | null>(null);
  const [message, setMessage] = useState('');

  useEffect(() => {
    async function init() {
      await loadGoogleMaps();

      if (mapRef.current) {
        const map = new window.google.maps.Map(mapRef.current, {
          center: { lat, lng },
          zoom: 14,
          disableDefaultUI: true,
          gestureHandling: 'greedy',
        });

        // User location marker
        new window.google.maps.Marker({
          position: { lat, lng },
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
  }, [lat, lng]);

  useEffect(() => {
    setLoading(true);
    getNearbyWorkers(lat, lng, category)
      .then((res) => {
        const { workers, radiusKm: r, message: msg } = res.data.data;
        setResults(workers ?? []);
        setRadiusKm(r);
        setMessage(msg ?? '');
      })
      .catch(console.error)
      .finally(() => setLoading(false));
  }, [lat, lng, category]);

  return (
    <div className="relative h-screen w-full overflow-hidden">
      {/* Map — top half */}
      <div ref={mapRef} className="absolute inset-0" style={{ height: '45%' }} />

      {/* Results bottom sheet */}
      <div
        className="absolute left-0 right-0 bottom-0 bg-white rounded-t-3xl shadow-xl overflow-y-auto"
        style={{ top: '40%' }}
      >
        <div className="sticky top-0 bg-white px-4 pt-4 pb-3 border-b border-gray-100 z-10">
          <div className="w-12 h-1 bg-gray-200 rounded-full mx-auto mb-3" />
          <div className="flex items-center gap-3">
            <button
              onClick={() => router.back()}
              className="text-gray-500 text-xl"
            >
              ←
            </button>
            <div>
              <h2 className="font-semibold text-gray-900 capitalize">{category.replace(/-/g, ' ')}</h2>
              {radiusKm && (
                <p className="text-xs text-gray-500">
                  Showing workers within {radiusKm}km
                </p>
              )}
            </div>
          </div>
        </div>

        <div className="px-4 py-4">
          {loading ? (
            <div className="space-y-3">
              {[1, 2, 3].map((i) => (
                <div key={i} className="h-24 bg-gray-100 rounded-2xl animate-pulse" />
              ))}
            </div>
          ) : results.length > 0 ? (
            <div className="space-y-3">
              {results.map((r) => (
                <WorkerCard
                  key={r.worker.id}
                  worker={r.worker}
                  distanceKm={r.distanceKm}
                  onBook={() =>
                    router.push(
                      `/booking?workerId=${r.worker.id}&lat=${lat}&lng=${lng}`,
                    )
                  }
                />
              ))}
            </div>
          ) : (
            <div className="text-center py-12">
              <div className="text-5xl mb-4">😔</div>
              <p className="text-gray-600 font-medium">
                {message || 'No workers found nearby'}
              </p>
              <p className="text-sm text-gray-400 mt-2">
                Try a different category or check back later
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
