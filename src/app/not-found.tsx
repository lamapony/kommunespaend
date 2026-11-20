import Link from "next/link";
import { KommuneFinder } from "@/components/KommuneFinder";
import { BTN_PRIMARY } from "@/components/ui";

export default function NotFound() {
  return (
    <main id="main" className="mx-auto max-w-6xl px-4 pt-6 sm:px-6 sm:pt-10">
      <div className="max-w-2xl">
        <h1 className="text-xl font-semibold tracking-tight sm:text-2xl">Siden findes ikke</h1>
        <p className="mt-3 text-base text-muted">
          Adressen er forkert, eller siden er flyttet. Kommunesider har adressen{" "}
          <code className="whitespace-nowrap text-ink">/kommune/</code> og navnet med ae, oe og aa for æ, ø og å, fx{" "}
          <code className="whitespace-nowrap text-ink">/kommune/koebenhavn</code>.
        </p>
        <p className="mt-6">
          <Link href="/" className={BTN_PRIMARY}>
            Sammenlign to kommuner
          </Link>
        </p>
        {/* The likeliest cause is a mistyped kommune address: let people find the page by name. */}
        <div className="mt-8 max-w-sm">
          <KommuneFinder />
        </div>
        <ul className="mt-4 space-y-1">
          <li>
            <Link href="/#alle-kommuner" className="inline-flex min-h-11 items-center text-ink underline">
              Se listen over alle 98 kommuner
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
