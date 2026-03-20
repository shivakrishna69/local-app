'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { registerProfile } from '@/lib/api';

type Role = 'CUSTOMER' | 'WORKER' | 'JOB_SEEKER';

const ROLE_OPTIONS: { value: Role; label: string; desc: string; emoji: string }[] = [
  { value: 'CUSTOMER', label: 'Customer', desc: 'I need to hire services', emoji: '🏠' },
  { value: 'WORKER', label: 'Worker', desc: 'I offer services & want jobs', emoji: '🔧' },
  { value: 'JOB_SEEKER', label: 'Job Seeker', desc: 'I\'m looking for employment', emoji: '💼' },
];

export default function RegisterPage() {
  const router = useRouter();
  const [name, setName] = useState('');
  const [selectedRoles, setSelectedRoles] = useState<Role[]>(['CUSTOMER']);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  function toggleRole(role: Role) {
    setSelectedRoles((prev) =>
      prev.includes(role)
        ? prev.filter((r) => r !== role)
        : [...prev, role],
    );
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!name.trim()) return;
    setLoading(true);
    setError('');
    try {
      await registerProfile({ name: name.trim(), roles: selectedRoles });
      if (selectedRoles.includes('WORKER')) {
        router.push('/worker/dashboard');
      } else {
        router.push('/home');
      }
    } catch (err: any) {
      setError(err.response?.data?.message ?? 'Registration failed');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen flex flex-col bg-white px-6 py-12">
      <h1 className="text-2xl font-bold text-gray-900 mb-1">Create your profile</h1>
      <p className="text-gray-500 text-sm mb-8">Tell us a bit about yourself</p>

      <form onSubmit={handleSubmit} className="space-y-6 flex-1">
        {/* Name */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            Full Name
          </label>
          <input
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="e.g. Ravi Kumar"
            className="w-full border-2 border-gray-200 rounded-xl px-4 py-3 text-base outline-none focus:border-[#0F6E56] transition-colors"
            required
          />
        </div>

        {/* Role selection */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            I am a... <span className="text-gray-400">(select all that apply)</span>
          </label>
          <div className="space-y-3">
            {ROLE_OPTIONS.map((opt) => (
              <button
                key={opt.value}
                type="button"
                onClick={() => toggleRole(opt.value)}
                className={`w-full flex items-center gap-4 p-4 rounded-xl border-2 transition-all text-left ${
                  selectedRoles.includes(opt.value)
                    ? 'border-[#0F6E56] bg-teal-50'
                    : 'border-gray-200 bg-white'
                }`}
              >
                <span className="text-2xl">{opt.emoji}</span>
                <div>
                  <div className="font-semibold text-gray-900">{opt.label}</div>
                  <div className="text-sm text-gray-500">{opt.desc}</div>
                </div>
                {selectedRoles.includes(opt.value) && (
                  <span className="ml-auto text-[#0F6E56] font-bold">✓</span>
                )}
              </button>
            ))}
          </div>
        </div>

        {error && <p className="text-red-500 text-sm">{error}</p>}

        <button
          type="submit"
          disabled={loading || !name.trim() || selectedRoles.length === 0}
          className="w-full py-4 bg-[#0F6E56] text-white rounded-xl font-semibold text-lg disabled:opacity-50 active:scale-95 transition-all"
        >
          {loading ? 'Saving...' : 'Continue →'}
        </button>
      </form>
    </div>
  );
}
