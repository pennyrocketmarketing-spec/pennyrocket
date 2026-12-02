"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { planCheckoutHref } from "@/lib/payments";
import type { PlanId } from "@/lib/types";

export function PlanCheckoutButton({
  plan,
  className,
  children,
}: {
  plan: PlanId;
  className?: string;
  children: React.ReactNode;
}) {
  const [email, setEmail] = useState("");
  useEffect(() => {
    fetch("/api/auth/me")
      .then((response) => response.json())
      .then((data: { user?: { email?: string } | null }) => setEmail(data.user?.email || ""))
      .catch(() => setEmail(""));
  }, []);
  const href = planCheckoutHref(plan, { email, reference: plan });
  if (href.startsWith("http")) {
    return (
      <a className={className} href={href}>
        {children}
      </a>
    );
  }
  return (
    <Link className={className} href={href}>
      {children}
    </Link>
  );
}
