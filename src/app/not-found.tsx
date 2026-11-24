import type { Metadata } from "next";
import Link from "next/link";

// Own title and description: without them the 404 inherits the home page's, so the tab, a screen reader's page
// announcement and a shared dead link all claim to be the comparator (WCAG 2.4.2 Page Titled).
// Next.js adds its own noindex robots tag to the 404, so none is set here.
export const metadata: Metadata = {
  title: "Siden findes ikke",
  description: "Adressen findes ikke på Kommunespænd. Sammenlign to kommuner fra forsiden, eller find kommunens egen side.",
};

export default function NotFound() {
  return (
    <main id="main" className="mx-auto max-w-6xl px-4 pt-10 sm:px-6">
      <div className="max-w-2xl">
        <h1 className="text-xl font-semibold tracking-tight sm:text-2xl">Siden findes ikke</h1>
        <p className="mt-3 text-base text-muted">
          Adressen er forkert, eller siden er flyttet. Kommunesider har adressen /kommune/ og kommunens navn uden æ, ø og å, fx
          /kommune/koebenhavn.
        </p>
        <ul className="mt-6 space-y-1">
          <li>
            <Link href="/" className="inline-flex min-h-11 items-center font-semibold text-ink underline">
              Sammenlign to kommuner
            </Link>
          </li>
          <li>
            <Link href="/#alle-kommuner" className="inline-flex min-h-11 items-center text-ink underline">
              Find en kommune på listen over alle 98
            </Link>
          </li>
          <li>
            <Link href="/metode" className="inline-flex min-h-11 items-center text-ink underline">
              Metode og kilder
            </Link>
          </li>
        </ul>
      </div>
    </main>
  );
}
