export function CardGridSkeleton({ count = 8 }: { count?: number }) {
  return (
    <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
      {Array.from({ length: count }, (_, index) => (
        <div key={index} className="card overflow-hidden">
          <div className="h-48 animate-pulse bg-slate-100" />
          <div className="space-y-3 p-5">
            <div className="h-3 w-16 animate-pulse rounded bg-slate-100" />
            <div className="h-5 w-40 animate-pulse rounded bg-slate-100" />
            <div className="h-3 w-full animate-pulse rounded bg-slate-100" />
            <div className="h-6 w-32 animate-pulse rounded bg-slate-100" />
          </div>
        </div>
      ))}
    </div>
  );
}

export function PageSkeleton() {
  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
      <div className="h-8 w-56 animate-pulse rounded-lg bg-slate-200/70" />
      <div className="mt-3 h-4 w-80 animate-pulse rounded bg-slate-200/70" />
      <div className="mt-8">
        <CardGridSkeleton count={8} />
      </div>
    </div>
  );
}
