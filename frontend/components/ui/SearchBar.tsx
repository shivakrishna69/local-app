'use client';

import { useState } from 'react';

interface SearchBarProps {
  onSearch: (query: string) => void;
  onFocus?: () => void;
  placeholder?: string;
}

export default function SearchBar({ onSearch, onFocus, placeholder }: SearchBarProps) {
  const [value, setValue] = useState('');

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (value.trim()) onSearch(value.trim());
  }

  return (
    <form onSubmit={handleSubmit} className="relative">
      <div className="flex items-center bg-white rounded-2xl shadow-lg px-4 h-12">
        <span className="text-gray-400 mr-2">🔍</span>
        <input
          type="text"
          value={value}
          onChange={(e) => setValue(e.target.value)}
          onFocus={onFocus}
          placeholder={placeholder ?? 'Search services...'}
          className="flex-1 text-sm text-gray-800 placeholder-gray-400 outline-none bg-transparent"
        />
        {value && (
          <button
            type="button"
            onClick={() => setValue('')}
            className="text-gray-400 text-lg"
          >
            ×
          </button>
        )}
      </div>
    </form>
  );
}
