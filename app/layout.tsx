import type { Metadata } from "next";
import { Plus_Jakarta_Sans } from "next/font/google";
import "./globals.css";

const jakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800"],
  variable: "--font-jakarta",
});

const site = process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000";

export const metadata: Metadata = {
  metadataBase: new URL(site),
  title: {
    default: "PennyRocket — AI receptionist for UK businesses",
    template: "%s · PennyRocket",
  },
  description:
    "PennyRocket answers your business calls, books appointments, and emails you a summary. Set up in under a minute. Built for UK small and medium businesses. First month free.",
  applicationName: "PennyRocket",
  keywords: [
    "AI receptionist",
    "UK small business",
    "call answering",
    "appointment booking",
    "virtual receptionist",
    "PennyRocket",
  ],
  openGraph: {
    type: "website",
    locale: "en_GB",
    siteName: "PennyRocket",
    title: "PennyRocket — AI receptionist for UK businesses",
    description:
      "Never miss a customer, even when you're closed. Natural voices, appointment booking, and call summaries for UK SMBs.",
    url: "/",
  },
  twitter: {
    card: "summary_large_image",
    title: "PennyRocket — AI receptionist for UK businesses",
    description: "Answers every call, books the diary, and sends you the summary.",
  },
  robots: { index: true, follow: true },
  alternates: { canonical: "/" },
};

const jsonLd = {
  "@context": "https://schema.org",
  "@type": "SoftwareApplication",
  name: "PennyRocket",
  applicationCategory: "BusinessApplication",
  operatingSystem: "Web",
  areaServed: "GB",
  offers: [
    { "@type": "Offer", name: "Lite", price: "39", priceCurrency: "GBP" },
    { "@type": "Offer", name: "Plus", price: "69", priceCurrency: "GBP" },
    { "@type": "Offer", name: "Unlimited", price: "99", priceCurrency: "GBP" },
  ],
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en-GB">
      <body className={`${jakarta.variable} font-sans antialiased`}>
        <a
          href="#main"
          className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-[80] focus:rounded-full focus:bg-white focus:px-4 focus:py-2"
        >
          Skip to content
        </a>
        {children}
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      </body>
    </html>
  );
}
