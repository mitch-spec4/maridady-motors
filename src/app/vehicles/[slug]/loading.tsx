/** Shown while a vehicle page streams in; mirrors the gallery and price panel so nothing jumps. */
export default function Loading() {
  return (
    <div role="status" aria-label="Loading vehicle" className="animate-pulse">
      <div className="container-luxe pt-32 sm:pt-36 lg:pt-40">
        <div className="h-3 w-48 rounded bg-white/[0.06]" />
      </div>
      <div className="container-luxe grid gap-12 py-10 lg:grid-cols-[1.45fr_1fr] lg:gap-14">
        <div>
          <div className="aspect-[4/3] rounded-[1.25rem] bg-white/[0.05]" />
          <div className="mt-3 grid grid-cols-5 gap-3">
            {Array.from({ length: 5 }, (_, i) => (
              <div key={i} className="aspect-[4/3] rounded-lg bg-white/[0.04]" />
            ))}
          </div>
        </div>
        <div>
          <div className="flex gap-2">
            <div className="h-6 w-24 rounded-full bg-white/[0.06]" />
            <div className="h-6 w-20 rounded-full bg-white/[0.06]" />
          </div>
          <div className="mt-8 h-3 w-28 rounded bg-white/[0.06]" />
          <div className="mt-4 h-14 w-3/4 rounded bg-white/[0.08]" />
          <div className="mt-10 h-10 w-1/2 rounded bg-white/[0.08]" />
          <div className="mt-8 grid grid-cols-3 gap-4">
            {Array.from({ length: 3 }, (_, i) => (
              <div key={i} className="h-16 rounded-xl bg-white/[0.05]" />
            ))}
          </div>
          <div className="mt-8 grid gap-3 sm:grid-cols-2">
            <div className="h-13 rounded-full bg-white/[0.08]" />
            <div className="h-13 rounded-full bg-white/[0.05]" />
          </div>
        </div>
      </div>
      <span className="sr-only">Loading vehicle details…</span>
    </div>
  );
}
