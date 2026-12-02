import type { Metadata } from "next";
import { Legal } from "@/components/site/Legal";

export const metadata: Metadata = { title: "Cookies", description: "Cookies used by PennyRocket." };

export default function CookiesPage() {
  return (
    <Legal title="Cookies">
      <p>PennyRocket uses one essential cookie, <code>pr_session</code>, to keep you signed in to the dashboard. It is HTTP-only, lasts 60 days, and is not used for advertising.</p>
      <p>The setup wizard also stores a draft in local storage in the browser under <code>pennyrocket-setup-draft</code> so a refresh does not wipe the form. That stays on your device.</p>
      <p>The dashboard remembers which receptionist you last viewed in local storage under <code>pr-receptionist</code>. There are no analytics or marketing cookies in this build. If you add any later, update this page and ask for consent first.</p>
    </Legal>
  );
}
