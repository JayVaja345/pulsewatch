
export default function Loading() {
  return (
    <div className="min-h-screen px-6 py-8 md:px-10">
      <div className="mx-auto max-w-[1440px] animate-pulse space-y-8">
        <div className="h-8 w-40 rounded bg-muted" />

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
          {Array.from({ length: 4 }).map((_, index) => (
            <div key={index} className="h-32 rounded-lg bg-card" />
          ))}
        </div>

        <div className="h-80 rounded-lg bg-card" />
        <div className="h-72 rounded-lg bg-card" />
      </div>
    </div>
  );
}
