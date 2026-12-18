"use client";

export default function Error({ error, reset }: { error: Error; reset: () => void }) {
  return (
    <div className="flex items-center justify-center min-h-[60vh]">
      <div className="surface-card p-8 text-center max-w-md">
        <div className="font-serif text-2xl mb-2">Something went wrong</div>
        <p className="text-muted text-sm mb-4">{error.message}</p>
        <button onClick={reset} className="px-4 py-2 rounded-lg bg-accent text-charcoal-ink text-sm font-medium">Try again</button>
      </div>
    </div>
  );
}
