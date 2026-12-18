export default function Loading() {
  return (
    <div className="min-h-dvh bg-[#050507] text-white px-4 py-8">
      <div className="mx-auto max-w-6xl space-y-6 animate-pulse">
        <div className="h-12 rounded-2xl bg-[#0B0B0F] border border-white/[0.06]" />
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <div className="lg:col-span-6 h-56 rounded-3xl bg-[#0B0B0F] border border-white/[0.06]" />
          <div className="lg:col-span-6 h-56 rounded-3xl bg-[#0B0B0F] border border-white/[0.06]" />
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3.5">
          {Array.from({ length: 8 }).map((_, idx) => (
            <div
              key={idx}
              className="h-48 rounded-2xl bg-[#0B0B0F] border border-white/[0.06]"
            />
          ))}
        </div>
      </div>
    </div>
  );
}
