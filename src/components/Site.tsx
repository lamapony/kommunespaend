import Link from "next/link";
import { DISCLAIMER } from "@/lib/site";
import { DATA } from "@/lib/data";
import { dateDa } from "@/lib/format";

export function Wordmark() {
  return (
    <span className="inline-flex items-center gap-2 text-lg font-semibold tracking-tight text-ink">
      <span aria-hidden="true" className="inline-flex">
        <span className="block h-4 w-4 rounded-l-[4px] bg-ka" />
        <span className="block h-4 w-4 rounded-r-[4px] bg-kb" />
      </span>
      Kommunespænd
    </span>
  );
}

export function Header() {
  return (
    <header className="border-b border-line bg-paper">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 sm:px-6">
        <Link href="/" className="inline-flex min-h-11 items-center no-underline" aria-label="Kommunespænd, forside">
          <Wordmark />
        </Link>
        <nav aria-label="Hovedmenu">
          <Link href="/metode" className="inline-flex min-h-11 items-center px-2 text-sm text-ink underline">
            Metode og kilder
          </Link>
        </nav>
      </div>
    </header>
  );
}

export function SampleBanner() {
  if (!DATA.sample) return null;
  return (
    <div role="alert" className="bg-warn-soft px-4 py-2 text-center text-sm font-semibold text-warn">
      Eksempeldata, ikke rigtige tal
    </div>
  );
}

export function Footer() {
  return (
    <footer className="mt-16 border-t border-line">
      <div className="mx-auto max-w-6xl space-y-2 px-4 py-8 text-sm text-muted sm:px-6">
        <p className="font-semibold text-ink">{DISCLAIMER}</p>
        <p>
          Tal fra Danmarks Statistik (Statistikbanken), {DATA.licence.name}. Data hentet {dateDa(DATA.sources.PSKAT.fetchedAt)}.
          Alt, du skriver, bliver i din browser.
        </p>
        <p>
          <Link href="/metode" className="inline-flex min-h-11 items-center text-ink underline">
            Metode, kilder og begrænsninger
          </Link>
        </p>
      </div>
    </footer>
  );
}
