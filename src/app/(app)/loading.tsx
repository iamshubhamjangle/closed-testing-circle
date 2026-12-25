/** Shown instantly while a signed-in page loads, so tab switches never blank the nav. */
export default function AppLoading() {
  return (
    <div className="space-y-6" role="status" aria-label="Loading" aria-busy>
      <div className="h-10 w-64 max-w-full animate-pulse rounded-xl bg-muted" />
      <div className="grid gap-3 md:grid-cols-2">
        {[0, 1].map((i) => (
          <div key={i} className="h-40 animate-pulse rounded-2xl bg-muted" />
        ))}
      </div>
    </div>
  );
}
