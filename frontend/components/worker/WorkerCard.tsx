'use client';

interface WorkerCardProps {
  worker: {
    id: string;
    photoUrl?: string;
    user: { name: string };
    category: { name: string; icon: string };
    rating: number;
    totalJobs: number;
  };
  distanceKm: number;
  onBook: () => void;
}

export default function WorkerCard({ worker, distanceKm, onBook }: WorkerCardProps) {
  const stars = Math.round(worker.rating);

  return (
    <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-4 flex gap-3">
      {/* Avatar */}
      <div className="relative flex-shrink-0">
        <div className="w-14 h-14 rounded-2xl bg-gray-100 overflow-hidden">
          {worker.photoUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={worker.photoUrl}
              alt={worker.user.name}
              className="w-full h-full object-cover"
            />
          ) : (
            <div className="w-full h-full flex items-center justify-center text-2xl">
              {worker.category.icon}
            </div>
          )}
        </div>
        {/* Online badge */}
        <span className="absolute -bottom-1 -right-1 w-4 h-4 bg-green-400 rounded-full border-2 border-white" />
      </div>

      {/* Info */}
      <div className="flex-1 min-w-0">
        <div className="flex items-start justify-between gap-2">
          <div>
            <h3 className="font-semibold text-gray-900 truncate">
              {worker.user.name}
            </h3>
            <p className="text-sm text-gray-500">{worker.category.name}</p>
          </div>
          {/* Distance badge */}
          <span className="flex-shrink-0 text-xs font-semibold text-[#0F6E56] bg-teal-50 px-2 py-1 rounded-full">
            {distanceKm} km
          </span>
        </div>

        <div className="flex items-center gap-3 mt-2">
          {/* Rating */}
          <div className="flex items-center gap-1">
            <span className="text-[#EF9F27] text-sm">
              {'★'.repeat(stars)}{'☆'.repeat(5 - stars)}
            </span>
            <span className="text-xs text-gray-500">
              {worker.rating > 0 ? worker.rating.toFixed(1) : 'New'}
            </span>
          </div>
          <span className="text-xs text-gray-400">
            {worker.totalJobs} jobs done
          </span>
        </div>
      </div>

      {/* Book button */}
      <button
        onClick={onBook}
        className="self-center flex-shrink-0 bg-[#0F6E56] text-white text-sm font-semibold px-4 py-2 rounded-xl active:scale-95 transition-all"
      >
        Book
      </button>
    </div>
  );
}
