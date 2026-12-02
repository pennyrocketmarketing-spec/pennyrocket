import Link from "next/link";

export default function NotFound() {
  return (
    <main className="grid min-h-screen place-items-center bg-mist px-6">
      <div className="max-w-md text-center">
        <p className="text-sm font-bold tracking-[0.16em] text-blue">PENNYROCKET</p>
        <h1 className="mt-3 text-4xl font-extrabold tracking-tight text-navy">That page is not on the line.</h1>
        <p className="mt-3 text-mute">The address may have changed. The receptionist is still answering on the homepage.</p>
        <Link href="/" className="btn-primary mt-6">
          Back to PennyRocket
        </Link>
      </div>
    </main>
  );
}
