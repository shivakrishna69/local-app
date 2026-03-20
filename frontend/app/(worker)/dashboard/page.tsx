'use client';

import { useEffect, useRef, useState } from 'react';
import { setWorkerAvailability, updateWorkerLocation } from '@/lib/api';
import { watchPosition, clearWatch } from '@/lib/maps';
import { getSocket } from '@/lib/socket';

export default function WorkerDashboardPage() {
  const [isOnline, setIsOnline] = useState(false);
  const [loading, setLoading] = useState(false);
  const [incomingJob, setIncomingJob] = useState<any>(null);
  const [timeLeft, setTimeLeft] = useState(60);
  const watchIdRef = useRef<number | null>(null);
  const timerRef = useRef<NodeJS.Timeout | null>(null);

  async function toggleOnline() {
    setLoading(true);
    try {
      await setWorkerAvailability(!isOnline);
      setIsOnline((prev) => {
        const next = !prev;
        if (next) {
          // Start GPS tracking
          watchIdRef.current = watchPosition(async (lat, lng) => {
            await updateWorkerLocation(lat, lng);
          });
        } else {
          if (watchIdRef.current != null) clearWatch(watchIdRef.current);
        }
        return next;
      });
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    const socket = getSocket();

    socket.on('order:new-request', (job) => {
      setIncomingJob(job);
      setTimeLeft(60);
    });

    return () => {
      socket.off('order:new-request');
      if (watchIdRef.current != null) clearWatch(watchIdRef.current);
    };
  }, []);

  // Countdown timer
  useEffect(() => {
    if (!incomingJob) return;
    timerRef.current = setInterval(() => {
      setTimeLeft((t) => {
        if (t <= 1) {
          clearInterval(timerRef.current!);
          setIncomingJob(null);
          return 0;
        }
        return t - 1;
      });
    }, 1000);
    return () => clearInterval(timerRef.current!);
  }, [incomingJob]);

  async function acceptJob() {
    if (!incomingJob) return;
    clearInterval(timerRef.current!);
    try {
      const res = await fetch(`/api/v1/orders/${incomingJob.orderId}/accept`, {
        method: 'PATCH',
        headers: {
          Authorization: `Bearer ${localStorage.getItem('lk_token')}`,
        },
      });
      if (res.ok) {
        window.location.href = `/worker/jobs/${incomingJob.orderId}`;
      }
    } catch (e) {
      console.error(e);
    }
    setIncomingJob(null);
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-[#0F6E56] px-6 pt-12 pb-8">
        <h1 className="text-2xl font-bold text-white">My Dashboard</h1>
        <p className="text-teal-100 text-sm mt-1">
          {isOnline ? '🟢 You are online & receiving jobs' : '⚫ You are offline'}
        </p>
      </div>

      <div className="px-4 py-6 space-y-4">
        {/* Online toggle */}
        <div className="bg-white rounded-2xl p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="font-semibold text-gray-900">
                {isOnline ? 'Go Offline' : 'Go Online'}
              </h2>
              <p className="text-sm text-gray-500 mt-0.5">
                {isOnline
                  ? 'You\'re visible to customers'
                  : 'Toggle to start receiving jobs'}
              </p>
            </div>
            <button
              onClick={toggleOnline}
              disabled={loading}
              className={`relative w-16 h-8 rounded-full transition-colors duration-200 ${
                isOnline ? 'bg-[#0F6E56]' : 'bg-gray-300'
              }`}
            >
              <span
                className={`absolute top-1 w-6 h-6 bg-white rounded-full shadow transition-transform duration-200 ${
                  isOnline ? 'translate-x-9' : 'translate-x-1'
                }`}
              />
            </button>
          </div>
        </div>

        {/* Stats cards */}
        <div className="grid grid-cols-2 gap-3">
          {[
            { label: 'Jobs Today', value: '0', icon: '✅' },
            { label: 'Earnings Today', value: '₹0', icon: '💰' },
          ].map((stat) => (
            <div key={stat.label} className="bg-white rounded-2xl p-4 shadow-sm text-center">
              <div className="text-2xl mb-1">{stat.icon}</div>
              <div className="text-xl font-bold text-gray-900">{stat.value}</div>
              <div className="text-xs text-gray-500">{stat.label}</div>
            </div>
          ))}
        </div>

        {/* Subscription reminder */}
        <div className="bg-amber-50 border border-amber-200 rounded-2xl p-4">
          <p className="text-sm font-semibold text-amber-800">
            💳 Subscription required to receive jobs
          </p>
          <a
            href="/worker/subscription"
            className="mt-2 inline-block text-sm text-[#0F6E56] font-semibold underline"
          >
            Activate subscription →
          </a>
        </div>
      </div>

      {/* Incoming job modal */}
      {incomingJob && (
        <div className="fixed inset-0 bg-black/60 z-50 flex items-end">
          <div className="bg-white w-full rounded-t-3xl px-6 py-8 animate-slide-up">
            <div className="text-center mb-6">
              <div className="text-5xl mb-2">🔔</div>
              <h2 className="text-xl font-bold text-gray-900">New Job Request!</h2>
              <p className="text-gray-500 text-sm mt-1">{incomingJob.category} nearby</p>
            </div>

            {/* Countdown */}
            <div className="flex items-center justify-center mb-6">
              <div
                className={`w-20 h-20 rounded-full border-4 flex items-center justify-center text-2xl font-bold ${
                  timeLeft <= 10
                    ? 'border-red-400 text-red-500'
                    : 'border-[#0F6E56] text-[#0F6E56]'
                }`}
              >
                {timeLeft}s
              </div>
            </div>

            <div className="space-y-3">
              <button
                onClick={acceptJob}
                className="w-full py-4 bg-[#0F6E56] text-white rounded-xl font-semibold text-lg active:scale-95 transition-all"
              >
                Accept Job ✓
              </button>
              <button
                onClick={() => setIncomingJob(null)}
                className="w-full py-3 text-gray-500 text-sm"
              >
                Decline
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
