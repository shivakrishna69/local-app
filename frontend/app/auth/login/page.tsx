'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { sendOtp, verifyOtp } from '@/lib/api';

type Step = 'phone' | 'otp';

export default function LoginPage() {
  const router = useRouter();
  const [step, setStep] = useState<Step>('phone');
  const [phone, setPhone] = useState('');
  const [otp, setOtp] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  async function handleSendOtp(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    const formatted = phone.startsWith('+91') ? phone : `+91${phone}`;
    setLoading(true);
    try {
      await sendOtp(formatted);
      setPhone(formatted);
      setStep('otp');
    } catch (err: any) {
      setError(err.response?.data?.message ?? 'Failed to send OTP');
    } finally {
      setLoading(false);
    }
  }

  async function handleVerifyOtp(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const res = await verifyOtp(phone, otp);
      const { token, isNewUser } = res.data.data;
      localStorage.setItem('lk_token', token);
      if (isNewUser) {
        router.push('/auth/register');
      } else {
        router.push('/home');
      }
    } catch (err: any) {
      setError(err.response?.data?.message ?? 'Invalid OTP');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen flex flex-col bg-white">
      {/* Header */}
      <div className="bg-[#0F6E56] px-6 pt-16 pb-12">
        <h1 className="text-3xl font-bold text-white">LokalKaam</h1>
        <p className="text-teal-100 mt-1 text-sm">
          Local services, delivered fast
        </p>
      </div>

      {/* Card */}
      <div className="flex-1 px-6 pt-8">
        {step === 'phone' ? (
          <form onSubmit={handleSendOtp} className="space-y-6">
            <div>
              <h2 className="text-2xl font-semibold text-gray-900">
                Enter your mobile number
              </h2>
              <p className="text-gray-500 text-sm mt-1">
                We&apos;ll send a 6-digit OTP to verify
              </p>
            </div>

            <div className="flex items-center border-2 border-gray-200 rounded-xl overflow-hidden focus-within:border-[#0F6E56] transition-colors">
              <span className="px-4 py-3 text-gray-600 font-medium bg-gray-50 border-r border-gray-200">
                +91
              </span>
              <input
                type="tel"
                value={phone.replace('+91', '')}
                onChange={(e) => setPhone(e.target.value.replace(/\D/g, '').slice(0, 10))}
                placeholder="98765 43210"
                className="flex-1 px-4 py-3 text-lg tracking-wider outline-none"
                maxLength={10}
                required
              />
            </div>

            {error && <p className="text-red-500 text-sm">{error}</p>}

            <button
              type="submit"
              disabled={loading || phone.replace('+91', '').length !== 10}
              className="w-full py-4 bg-[#0F6E56] text-white rounded-xl font-semibold text-lg disabled:opacity-50 active:scale-95 transition-all"
            >
              {loading ? 'Sending OTP...' : 'Get OTP'}
            </button>
          </form>
        ) : (
          <form onSubmit={handleVerifyOtp} className="space-y-6">
            <div>
              <h2 className="text-2xl font-semibold text-gray-900">
                Enter OTP
              </h2>
              <p className="text-gray-500 text-sm mt-1">
                Sent to {phone}
              </p>
            </div>

            <input
              type="number"
              value={otp}
              onChange={(e) => setOtp(e.target.value.slice(0, 6))}
              placeholder="• • • • • •"
              className="w-full border-2 border-gray-200 rounded-xl px-4 py-4 text-3xl tracking-[1rem] text-center outline-none focus:border-[#0F6E56] transition-colors"
              maxLength={6}
              required
            />

            {error && <p className="text-red-500 text-sm">{error}</p>}

            <button
              type="submit"
              disabled={loading || otp.length !== 6}
              className="w-full py-4 bg-[#0F6E56] text-white rounded-xl font-semibold text-lg disabled:opacity-50 active:scale-95 transition-all"
            >
              {loading ? 'Verifying...' : 'Verify & Continue'}
            </button>

            <button
              type="button"
              onClick={() => { setStep('phone'); setOtp(''); setError(''); }}
              className="w-full text-sm text-gray-500 underline"
            >
              Change number
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
