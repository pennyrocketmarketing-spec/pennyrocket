export function Legal({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <article className="mx-auto max-w-3xl px-5 py-16">
      <p className="text-xs font-bold tracking-[0.16em] text-[#1450E0]">PENNYROCKET</p>
      <h1 className="mt-3 text-4xl font-extrabold tracking-tight text-navy">{title}</h1>
      <p className="mt-2 text-sm text-mute">Last updated 2 December 2026. Replace the operator details before you rely on this in production.</p>
      <div className="mt-8 space-y-4 text-sm leading-7 text-[#24315C]">{children}</div>
    </article>
  );
}
