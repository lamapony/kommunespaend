import Link from "next/link";
import { KommuneSuggestion } from "@/components/KommuneSuggestion";
import { KOMMUNER } from "@/lib/data";

// Names and slugs only: the suggestion needs nothing else, so the 404 page does not carry the figures.
const REFS = KOMMUNER.map((k) => ({ name: k.name, slug: k.slug }));

export default function NotFound() {
  return (
    <main id="main" className="mx-auto max-w-3xl px-4 pt-10 sm:px-6">
      <h1 className="text-xl font-semibold sm:text-2xl">Siden findes ikke</h1>
      <p className="mt-3 text-base text-muted">Adressen er forkert, eller siden er flyttet.</p>
      <p className="mt-4">
        <Link href="/" className="inline-flex min-h-11 items-center underline">
          Sammenlign to kommuner
        </Link>
      </p>
      <KommuneSuggestion kommuner={REFS} />
    </main>
  );
}
