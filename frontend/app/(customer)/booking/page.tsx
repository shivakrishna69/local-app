'use client';

import { useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { createOrder } from '@/lib/api';

export default function BookingPage() {
  const router = useRouter();
  const params = useSearchParams();

  const lat = parseFloat(params.get('lat') ?? '17.385');
  const lng = parseFloat(params.get('lng') ?? '78.4867');

  const [address, setAddress] = useState('');
  const [description, setDescription] = useState('');
  const [categoryId] = useState(params.get('categoryId') ?? '');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  async function handleBook(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError('');
    try {
      const res = await createOrder({ categoryId, address, lat, lng, description });
      const orderId = res.data.data.id;
      router.push(`/tracking?orderId=${orderId}`);
    } catch (err: any) {
      setError(err.response?.data?.message ?? 'Booking failed');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen bg-white flex flex-col">
      {/* Header */}
      <div className="px-4 py-4 flex items-center gap-3 border-b border-gray-100">
        <button onClick={() => router.back()} className="text-xl text-gray-500">←</button>
        <h1 className="text-lg font-semibold text-gray-900">Confirm Booking</h1>
      </div>

      <form onSubmit={handleBook} className="flex-1 px-4 py-6 space-y-6">
        {/* Address */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            📍 Service Address
          </label>
          <textarea
            value={address}
            onChange={(e) => setAddress(e.target.value)}
            placeholder="Enter your full address (house no., street, landmark...)"
            rows={3}
            className="w-full border-2 border-gray-200 rounded-xl px-4 py-3 text-sm outline-none focus:border-[#0F6E56] transition-colors resize-none"
            required
          />
        </div>

        {/* Description */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            📝 Problem Description <span className="text-gray-400">(optional)</span>
          </label>
          <textarea
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Describe the work you need done..."
            rows={3}
            className="w-full border-2 border-gray-200 rounded-xl px-4 py-3 text-sm outline-none focus:border-[#0F6E56] transition-colors resize-none"
          />
        </div>

        {/* Info card */}
        <div className="bg-amber-50 border border-amber-200 rounded-xl p-4">
          <p className="text-sm text-amber-800 font-medium">⚡ How it works</p>
          <ul className="text-xs text-amber-700 mt-1 space-y-1">
            <li>• We find the nearest available worker</li>
            <li>• Worker has 60 seconds to accept</li>
            <li>• Track their arrival in real time</li>
            <li>• Pay after work is done</li>
          </ul>
        </div>

        {error && <p className="text-red-500 text-sm">{error}</p>}

        <button
          type="submit"
          disabled={loading || !address.trim()}
          className="w-full py-4 bg-[#0F6E56] text-white rounded-xl font-semibold text-lg disabled:opacity-50 active:scale-95 transition-all"
        >
          {loading ? 'Finding worker...' : 'Book Now'}
        </button>
      </form>
    </div>
  );
}
