"use client";

export default function ErrorPage({ reset }: { error: Error; reset: () => void }) {
  return (
    <main className="grid min-h-screen place-items-center px-6">
      <div className="max-w-md text-center">
        <h1 className="text-3xl font-extrabold text-navy">Something went wrong</h1>
        <p className="mt-2 text-sm text-mute">The page failed to render. You can try it again.</p>
        <button type="button" className="btn-primary mt-5" onClick={() => reset()}>Try again</button>
      </div>
    </main>
  );
}
