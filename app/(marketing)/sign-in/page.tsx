"use client";

import Link from "next/link";
import { useState } from "react";
import { useSearchParams } from "next/navigation";
import { Suspense } from "react";
import { Logo } from "@/components/site/Logo";

function SignInForm() {
  const params = useSearchParams();
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);
  const next = params.get("next") || "/dashboard";
  const safeNext = next.startsWith("/") && !next.startsWith("//") ? next : "/dashboard";

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    setPending(true);
    setError("");
    const response = await fetch("/api/auth/signin", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: form.get("name"),
        email: form.get("email"),
        password: form.get("password"),
      }),
    });
    const data = (await response.json()) as { error?: string };
    setPending(false);
    if (!response.ok) {
      setError(data.error || "Could not sign in.");
      return;
    }
    window.location.href = safeNext;
  }

  return (
    <div className="mx-auto max-w-md px-4 py-16">
      <Link href="/" aria-label="PennyRocket home"><Logo /></Link>
      <h1 className="mt-8 text-4xl font-extrabold tracking-tight text-navy">Sign in</h1>
      <p className="mt-2 text-sm leading-6 text-mute">
        Use the email from setup. If this workspace has a dashboard password, the owner enters it here. Customers enter the PIN shown at the end of the wizard. On an unlocked demo, name and email are enough.
      </p>
      <form onSubmit={onSubmit} className="mt-6 grid gap-3">
        <input className="field" name="name" placeholder="Your name" aria-label="Your name" />
        <input className="field" name="email" type="email" required placeholder="Email" aria-label="Email" />
        <input className="field" name="password" type="password" placeholder="Password or PIN, if this workspace uses one" aria-label="Password or PIN" />
        {error ? <p className="text-sm font-semibold text-[#B42318]">{error}</p> : null}
        <button className="btn-primary" disabled={pending}>{pending ? "Signing in…" : "Continue"}</button>
      </form>
      <p className="mt-4 text-sm text-mute">
        New here? <Link href="/setup" className="font-bold text-[#1450E0]">Start a free trial</Link>
      </p>
    </div>
  );
}

export default function SignInPage() {
  return (
    <Suspense fallback={<div className="p-10 text-center">Loading…</div>}>
      <SignInForm />
    </Suspense>
  );
}
