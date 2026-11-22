"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { suggestKommuner, type KommuneRef } from "@/lib/slug-match";

/**
 * On the 404 page: if the address looks like a kommune name typed another way (københavn, kobenhavn, Aarhus-Kommune),
 * offer that kommune's page. The static host serves one 404.html for every path, so the path is read in the browser.
 * Placed under the existing content, so nothing moves when it appears.
 */
export function KommuneSuggestion({ kommuner }: { kommuner: KommuneRef[] }) {
  const [hits, setHits] = useState<KommuneRef[]>([]);
  useEffect(() => {
    setHits(suggestKommuner(window.location.pathname, kommuner));
  }, [kommuner]);
  if (!hits.length) return null;
  return (
    <section aria-labelledby="h-mente" data-testid="kommune-suggestion" className="mt-6 rounded-2xl bg-surface p-4 shadow-panel sm:p-6">
      <h2 id="h-mente" className="text-lg font-semibold">
        {hits.length === 1 ? `Mente du ${hits[0].name}?` : "Mente du en af disse kommuner?"}
      </h2>
      <ul className="mt-3 flex flex-wrap gap-3">
        {hits.map((k) => (
          <li key={k.slug}>
            <Link
              href={`/kommune/${k.slug}`}
              className="inline-flex min-h-12 items-center rounded-[10px] bg-ka px-5 text-base font-semibold text-surface no-underline hover:opacity-90"
            >
              Se {k.name} Kommune
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
