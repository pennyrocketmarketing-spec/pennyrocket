import Link from "next/link";
import { BRAND, telHref } from "@/lib/brand";
import { Logo } from "./Logo";

const columns = [
  {
    title: "Product",
    links: [
      ["Live demo", "/demo"],
      ["Voices", "/#voices"],
      ["Pricing", "/#pricing"],
      ["Set up", "/setup"],
      ["Dashboard", "/dashboard"],
    ],
  },
  {
    title: "Company",
    links: [
      ["Book a callback", "/contact"],
      ["Contact", "/contact"],
      ["Sign in", "/sign-in"],
      ["Reviews", "/#reviews"],
      ["FAQ", "/#faq"],
    ],
  },
  {
    title: "Legal",
    links: [
      ["Privacy", "/privacy"],
      ["Terms", "/terms"],
      ["Cookies", "/cookies"],
      ["GDPR", "/gdpr"],
    ],
  },
];

export function Footer() {
  return (
    <footer className="border-t border-[#E7EEF9] bg-[#F7F9FC]">
      <div className="mx-auto grid max-w-6xl gap-10 px-5 py-14 md:grid-cols-[1.3fr_1fr_1fr_1fr]">
        <div>
          <Logo />
          <p className="mt-4 max-w-xs text-sm leading-6 text-mute">
            The AI receptionist for UK small and medium businesses. Answers the call, books the time, and sends you the summary.
          </p>
          <div className="mt-4 space-y-1 text-sm font-semibold text-[#24315C]">
            <a className="block hover:text-[#1450E0]" href={telHref(BRAND.sales)}>
              Sales {BRAND.sales}
            </a>
            <a className="block hover:text-[#1450E0]" href={telHref(BRAND.support)}>
              Support {BRAND.support}
            </a>
            <a className="block hover:text-[#1450E0]" href={`mailto:${BRAND.email}`}>
              {BRAND.email}
            </a>
          </div>
        </div>
        {columns.map((column) => (
          <div key={column.title}>
            <h2 className="text-sm font-bold text-navy">{column.title}</h2>
            <ul className="mt-3 space-y-2 text-sm text-mute">
              {column.links.map(([label, href]) => (
                <li key={href + label}>
                  <Link href={href} className="hover:text-[#1450E0]">
                    {label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
      <div className="border-t border-[#E7EEF9] py-4 text-center text-xs text-mute">
        © {new Date().getFullYear()} PennyRocket. Prices exclude VAT. First month free, cancel any time.
      </div>
    </footer>
  );
}
