'use client';

interface Category {
  id: string;
  name: string;
  slug: string;
  icon: string;
}

interface CategoryGridProps {
  categories: Category[];
  onSelect: (slug: string) => void;
}

export default function CategoryGrid({ categories, onSelect }: CategoryGridProps) {
  if (!categories.length) {
    return (
      <div className="grid grid-cols-4 gap-3">
        {Array.from({ length: 8 }).map((_, i) => (
          <div key={i} className="h-20 rounded-2xl bg-gray-100 animate-pulse" />
        ))}
      </div>
    );
  }

  return (
    <div className="grid grid-cols-4 gap-3">
      {categories.map((cat) => (
        <button
          key={cat.id}
          onClick={() => onSelect(cat.slug)}
          className="flex flex-col items-center justify-center gap-1 p-3 rounded-2xl bg-gray-50 hover:bg-teal-50 active:scale-95 transition-all"
        >
          <span className="text-2xl">{cat.icon}</span>
          <span className="text-[11px] text-gray-700 text-center leading-tight font-medium">
            {cat.name.split('/')[0].trim()}
          </span>
        </button>
      ))}
    </div>
  );
}
