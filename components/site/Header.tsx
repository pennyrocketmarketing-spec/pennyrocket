"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { ChevronDown, Menu, X } from "lucide-react";
import { BRAND, telHref } from "@/lib/brand";
import { Logo } from "./Logo";

const links = [
  { href: "/#overview", label: "Product" },
  { href: "/demo", label: "Live demo", badge: "New" },
  { href: "/#pricing", label: "Pricing" },
  { href: "/dashboard", label: "Dashboard" },
];

const menuLinks = [
  ...links,
  { href: "/#voices", label: "Voices" },
  { href: "/#how-it-works", label: "How it works" },
  { href: "/#reviews", label: "Reviews" },
  { href: "/#faq", label: "FAQ" },
];

export function Header() {
  const [open, setOpen] = useState(false);
  const [menu, setMenu] = useState(false);
  const [user, setUser] = useState<string | null>(null);

  useEffect(() => {
    fetch("/api/auth/me")
      .then((response) => response.json())
      .then((data: { user?: { name?: string } | null }) => setUser(data.user?.name || null))
      .catch(() => setUser(null));
  }, []);

  return (
    <header className="sticky top-0 z-40 border-b border-[#E7EEF9] bg-white/90 backdrop-blur-md">
      <div className="mx-auto flex h-[72px] max-w-6xl items-center gap-5 px-4 sm:px-6">
        <Link href="/" aria-label="PennyRocket home" className="shrink-0">
          <Logo />
        </Link>
        <nav className="hidden items-center gap-4 text-sm font-semibold text-[#24315C] xl:flex">
          {links.map((link) => (
            <Link key={link.href} href={link.href} className="inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap hover:text-[#1450E0]">
              {link.label}
              {link.badge ? (
                <span className="rounded-full bg-[#EDE7FF] px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wide text-[#6D4AFF]">
                  {link.badge}
                </span>
              ) : null}
            </Link>
          ))}
        </nav>
        <div className="ml-auto hidden items-center gap-4 whitespace-nowrap text-xs font-semibold text-[#5C6B8A] lg:flex">
          <a href={telHref(BRAND.sales)} className="hover:text-[#1450E0]">
            SALES: <span className="text-[#15224B]">{BRAND.sales}</span>
          </a>
          <a href={telHref(BRAND.support)} className="hidden hover:text-[#1450E0] 2xl:inline">
            SUPPORT: <span className="text-[#15224B]">{BRAND.support}</span>
          </a>
          <div className="relative">
            <button
              type="button"
              className="btn-primary !px-4 !py-2"
              aria-expanded={menu}
              onClick={() => setMenu((value) => !value)}
            >
              {user ? user.split(" ")[0] : "Log in"}
              <ChevronDown size={14} />
            </button>
            {menu ? (
              <div className="absolute right-0 mt-2 w-48 rounded-2xl bg-white p-2 text-sm shadow-card ring-1 ring-[#E4ECFF]">
                <Link href="/sign-in" className="block rounded-xl px-3 py-2 font-semibold hover:bg-pale" onClick={() => setMenu(false)}>
                  {user ? "Account" : "Sign in"}
                </Link>
                <Link href="/dashboard" className="block rounded-xl px-3 py-2 font-semibold hover:bg-pale" onClick={() => setMenu(false)}>
                  Dashboard
                </Link>
                <Link href="/setup" className="block rounded-xl px-3 py-2 font-semibold text-[#1450E0] hover:bg-pale" onClick={() => setMenu(false)}>
                  Try for free
                </Link>
              </div>
            ) : null}
          </div>
        </div>
        <button
          type="button"
          className="ml-auto grid h-10 w-10 place-items-center rounded-full border border-[#D5E2FA] lg:hidden"
          aria-label={open ? "Close menu" : "Open menu"}
          onClick={() => setOpen((value) => !value)}
        >
          {open ? <X size={18} /> : <Menu size={18} />}
        </button>
      </div>
      {open ? (
        <div className="border-t border-[#E7EEF9] bg-white px-4 py-4 lg:hidden">
          <div className="flex flex-col gap-1 text-sm font-semibold">
            {menuLinks.map((link) => (
              <Link key={link.href} href={link.href} className="rounded-xl px-3 py-2 hover:bg-pale" onClick={() => setOpen(false)}>
                {link.label}
              </Link>
            ))}
            <Link href="/dashboard" className="rounded-xl px-3 py-2 hover:bg-pale" onClick={() => setOpen(false)}>
              Dashboard
            </Link>
            <Link href="/sign-in" className="rounded-xl px-3 py-2 hover:bg-pale" onClick={() => setOpen(false)}>
              Sign in
            </Link>
            <Link href="/setup" className="btn-primary mt-2" onClick={() => setOpen(false)}>
              Try for free
            </Link>
          </div>
        </div>
      ) : null}
    </header>
  );
}
