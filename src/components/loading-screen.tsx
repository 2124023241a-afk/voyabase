export function LoadingScreen() {
  return (
    <div className="min-h-screen bg-background">
      <div className="mx-auto w-full max-w-7xl px-4 py-8">
        <div className="h-7 w-44 animate-pulse rounded-md bg-muted" />
        <div className="mt-4 h-4 w-72 animate-pulse rounded-md bg-muted" />
        <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {Array.from({ length: 4 }).map((_, index) => (
            <div
              key={index}
              className="h-28 animate-pulse rounded-lg border border-border bg-card shadow-card"
            />
          ))}
        </div>
        <div className="mt-8 h-72 animate-pulse rounded-lg border border-border bg-card shadow-card" />
      </div>
    </div>
  );
}
