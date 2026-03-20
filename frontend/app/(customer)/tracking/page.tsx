'use client';

import { useEffect, useRef, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { getOrder } from '@/lib/api';
import { loadGoogleMaps } from '@/lib/maps';
import { getSocket } from '@/lib/socket';

const STATUS_LABELS: Record<string, string> = {
  REQUESTED: 'Finding a worker near you...',
  ACCEPTED: 'Worker accepted! On the way.',
  EN_ROUTE: 'Worker is heading to you',
  STARTED: 'Work in progress',
  COMPLETED: 'Job completed',
  CANCELLED: 'Booking cancelled',
  FAILED: 'Could not find a worker',
};

export default function TrackingPage() {
  const router = useRouter();
  const params = useSearchParams();
  const mapRef = useRef<HTMLDivElement>(null);
  const mapInstanceRef = useRef<google.maps.Map | null>(null);
  const workerMarkerRef = useRef<google.maps.Marker | null>(null);

  const orderId = params.get('orderId') ?? '';
  const [order, setOrder] = useState<any>(null);
  const [status, setStatus] = useState('REQUESTED');

  useEffect(() => {
    if (!orderId) return;

    getOrder(orderId).then((res) => {
      setOrder(res.data.data);
      setStatus(res.data.data.status);
    });

    const socket = getSocket();
    socket.emit('order:track', { orderId });

    socket.on('order:status-update', (data) => {
      if (data.orderId === orderId) setStatus(data.status);
    });

    socket.on('order:worker-location', (data) => {
      if (!mapInstanceRef.current) return;
      const pos = { lat: data.lat, lng: data.lng };
      if (workerMarkerRef.current) {
        workerMarkerRef.current.setPosition(pos);
      } else {
        workerMarkerRef.current = new window.google.maps.Marker({
          position: pos,
          map: mapInstanceRef.current,
          icon: {
            url: 'https://maps.google.com/mapfiles/ms/icons/blue-dot.png',
          },
          title: 'Worker',
        });
      }
      mapInstanceRef.current.panTo(pos);
    });

    return () => {
      socket.off('order:status-update');
      socket.off('order:worker-location');
    };
  }, [orderId]);

  useEffect(() => {
    if (!order) return;
    loadGoogleMaps().then(() => {
      if (!mapRef.current) return;
      const center = { lat: order.lat, lng: order.lng };
      mapInstanceRef.current = new window.google.maps.Map(mapRef.current, {
        center,
        zoom: 15,
        disableDefaultUI: true,
        gestureHandling: 'greedy',
      });

      new window.google.maps.Marker({
        position: center,
        map: mapInstanceRef.current,
        icon: {
          path: window.google.maps.SymbolPath.CIRCLE,
          scale: 10,
          fillColor: '#0F6E56',
          fillOpacity: 1,
          strokeColor: '#fff',
          strokeWeight: 2,
        },
        title: 'Your location',
      });
    });
  }, [order]);

  return (
    <div className="relative h-screen w-full overflow-hidden">
      <div ref={mapRef} className="map-full" />

      {/* Status card at bottom */}
      <div className="absolute left-0 right-0 bottom-0 bg-white rounded-t-3xl shadow-xl px-6 py-6">
        <div className="w-12 h-1 bg-gray-200 rounded-full mx-auto mb-4" />

        {/* Status */}
        <div className="flex items-center gap-3 mb-4">
          <div className="w-10 h-10 rounded-full bg-teal-50 flex items-center justify-center text-xl">
            {status === 'COMPLETED' ? '✅' : status === 'CANCELLED' || status === 'FAILED' ? '❌' : '⏳'}
          </div>
          <div>
            <p className="font-semibold text-gray-900">
              {STATUS_LABELS[status] ?? status}
            </p>
            {order?.worker && (
              <p className="text-sm text-gray-500">
                {order.worker.user?.name} · {order.category?.name}
              </p>
            )}
          </div>
        </div>

        {/* Pulsing indicator if active */}
        {!['COMPLETED', 'CANCELLED', 'FAILED'].includes(status) && (
          <div className="flex items-center gap-2 mb-4">
            <span className="relative flex h-3 w-3">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[#0F6E56] opacity-75" />
              <span className="relative inline-flex rounded-full h-3 w-3 bg-[#0F6E56]" />
            </span>
            <span className="text-sm text-gray-500">Live tracking active</span>
          </div>
        )}

        {['COMPLETED', 'CANCELLED', 'FAILED'].includes(status) && (
          <button
            onClick={() => router.push('/home')}
            className="w-full py-3 bg-[#0F6E56] text-white rounded-xl font-semibold active:scale-95 transition-all"
          >
            Back to Home
          </button>
        )}
      </div>
    </div>
  );
}
