export function ProductCardSkeleton() {
  return (
    <div className="bg-white border border-[#E8E8E8] p-2.5" aria-hidden="true">
      <div className="wo-skeleton aspect-[3/4] w-full" />
      <div className="mt-3 space-y-2">
        <div className="wo-skeleton h-2.5 w-1/3 rounded" />
        <div className="wo-skeleton h-3 w-4/5 rounded" />
        <div className="wo-skeleton h-3 w-2/5 rounded" />
      </div>
    </div>
  );
}

export function ProductGridSkeleton({ count = 8 }) {
  return (
    <div className="grid grid-cols-2 md:grid-cols-4 gap-4" aria-hidden="true">
      {Array.from({ length: count }).map((_, i) => (
        <ProductCardSkeleton key={i} />
      ))}
    </div>
  );
}

export function ProductDetailSkeleton() {
  return (
    <div className="max-w-6xl mx-auto px-4 py-12" aria-hidden="true">
      <div className="grid md:grid-cols-2 gap-10">
        <div className="wo-skeleton aspect-[3/4] w-full rounded-xl" />
        <div className="space-y-4 pt-2">
          <div className="wo-skeleton h-5 w-24 rounded" />
          <div className="wo-skeleton h-10 w-3/4 rounded" />
          <div className="wo-skeleton h-6 w-32 rounded" />
          <div className="wo-skeleton h-3 w-full rounded" />
          <div className="wo-skeleton h-3 w-5/6 rounded" />
          <div className="wo-skeleton h-3 w-2/3 rounded" />
          <div className="flex gap-2 pt-4">
            {Array.from({ length: 4 }).map((_, i) => (
              <div key={i} className="wo-skeleton h-11 w-11 rounded-md" />
            ))}
          </div>
          <div className="wo-skeleton h-12 w-full rounded-md mt-4" />
          <div className="wo-skeleton h-12 w-full rounded-md" />
        </div>
      </div>
    </div>
  );
}

export function PageSkeleton() {
  return (
    <div className="max-w-6xl mx-auto px-4 py-12" aria-hidden="true">
      <div className="wo-skeleton h-10 w-56 rounded mb-8" />
      <ProductGridSkeleton count={8} />
    </div>
  );
}

export function BlogSkeleton({ count = 6 }) {
  return (
    <div className="grid md:grid-cols-3 gap-6" aria-hidden="true">
      {Array.from({ length: count }).map((_, i) => (
        <div key={i} className="bg-white border border-[#E8E8E8] rounded-xl overflow-hidden">
          <div className="wo-skeleton aspect-[16/10] w-full" />
          <div className="p-4 space-y-2">
            <div className="wo-skeleton h-3 w-1/3 rounded" />
            <div className="wo-skeleton h-4 w-5/6 rounded" />
            <div className="wo-skeleton h-3 w-full rounded" />
          </div>
        </div>
      ))}
    </div>
  );
}
