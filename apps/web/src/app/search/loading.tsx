export default function SearchLoading() {
  return (
    <main className="mx-auto max-w-5xl px-5 py-16 sm:px-8" id="main-content">
      <div aria-live="polite" className="space-y-4" role="status">
        <p className="text-sm font-medium text-[var(--muted)]">Loading search…</p>
        <div className="h-10 w-64 animate-pulse rounded-lg bg-[var(--tint)]" />
        <div className="h-24 w-full animate-pulse rounded-xl bg-[var(--tint)]" />
      </div>
    </main>
  );
}
