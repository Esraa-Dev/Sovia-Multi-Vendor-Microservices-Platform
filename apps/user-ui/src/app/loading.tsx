export default function Loading() {
  return (
    <div
      role="status"
      aria-label="Loading page"
      className="page-container space-y-8 py-8"
    >
      <div className="animate-pulse space-y-3">
        <div className="h-4 w-32 rounded bg-border" />
        <div className="h-8 w-56 rounded bg-border" />
        <div className="h-4 w-72 max-w-full rounded bg-surface" />
      </div>

      <div className="h-64 animate-pulse rounded-xl border border-border bg-surface sm:h-80" />

      <div className="grid grid-cols-2 gap-4 sm:gap-5 lg:grid-cols-4">
        {Array.from({ length: 8 }).map((_, index) => (
          <div
            key={index}
            className="animate-pulse rounded-xl border border-border bg-background p-3"
          >
            <div className="aspect-square rounded-lg bg-surface" />
            <div className="mt-4 h-3 w-1/3 rounded bg-border" />
            <div className="mt-3 h-4 w-3/4 rounded bg-border" />
            <div className="mt-3 h-4 w-1/2 rounded bg-border" />
            <div className="mt-4 h-10 rounded-lg bg-surface" />
          </div>
        ))}
      </div>

      <span className="sr-only">
        Loading content...
      </span>
    </div>
  );
}