import type { Metadata } from "next";
import Link from "next/link";
import { KommuneFinder } from "@/components/KommuneFinder";
import { BTN_PRIMARY } from "@/components/ui";

export const metadata: Metadata = {
  title: "Siden findes ikke",
  description: "Adressen findes ikke på Kommunespænd. Find en kommune eller sammenlign to kommuner.",
  robots: { index: false, follow: true },
};

export default function NotFound() {
  return (
    <main id="main" tabIndex={-1} className="focus:outline-none mx-auto max-w-6xl px-4 pt-6 sm:px-6 sm:pt-10">
      <div className="max-w-2xl">
        <h1 className="text-xl font-semibold tracking-tight sm:text-2xl">Siden findes ikke</h1>
        <p className="mt-3 text-base text-muted">
          Adressen er forkert, eller siden er flyttet. Kommunesider har adressen{" "}
          <code className="font-sans font-semibold whitespace-nowrap text-ink">/kommune/</code> og navnet med ae, oe og aa for æ, ø og å, fx{" "}
          <code className="font-sans font-semibold whitespace-nowrap text-ink">/kommune/koebenhavn</code>.
        </p>
        {/* The likeliest cause is a mistyped kommune address: finding the page by name comes first. */}
        <div className="mt-6 max-w-sm">
          <KommuneFinder />
        </div>
        <p className="mt-6">
          <Link href="/" className={BTN_PRIMARY}>
            Sammenlign to kommuner
          </Link>
        </p>
        <p className="mt-4">
          <Link href="/#alle-kommuner" className="inline-flex min-h-11 items-center text-ink underline">
            Se listen over alle 98 kommuner
          </Link>
        </p>
      </div>
    </main>
  );
}
