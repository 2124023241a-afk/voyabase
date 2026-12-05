export function LoadingScreen() {
  return (
    <div className="min-h-screen bg-background">
      <div className="h-16 border-b border-border/80 bg-background/80" />
      <div className="mx-auto w-full max-w-[1440px] px-4 py-8 lg:px-6">
        <div className="h-3 w-20 animate-pulse rounded bg-muted" />
        <div className="mt-3 h-9 w-52 animate-pulse rounded-md bg-muted" />
        <div className="mt-2 h-4 w-72 animate-pulse rounded-md bg-muted" />
        <div className="mt-7 h-64 animate-pulse rounded-lg border border-border bg-card shadow-panel" />
        <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {Array.from({ length: 4 }).map((_, index) => (
            <div
              key={index}
              className="h-24 animate-pulse rounded-lg border border-border bg-card shadow-card"
            />
          ))}
        </div>
      </div>
    </div>
  );
}
