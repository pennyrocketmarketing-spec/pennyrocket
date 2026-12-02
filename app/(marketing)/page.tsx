import type { Metadata } from "next";
import { HomePage } from "@/components/site/HomePage";

export const metadata: Metadata = {
  title: "PennyRocket — AI receptionist for UK businesses",
  description:
    "Never miss a customer, even when you're closed. PennyRocket answers calls, books appointments, and emails a summary. First month free for UK small and medium businesses.",
  alternates: { canonical: "/" },
};

export default function Page() {
  return <HomePage />;
}
