"use client";

import { useRouter } from "next/navigation";
import { KOMMUNER } from "@/lib/data";
import { KommuneCombobox } from "./KommuneCombobox";

const OPTIONS = KOMMUNER.map((k) => ({ code: k.code, name: k.name }));

/** Type a kommune name, pick it, go to its page. Without JavaScript the list of all 98 next to it does the same. */
export function KommuneFinder() {
  const router = useRouter();
  return (
    <KommuneCombobox
      label="Find en kommune"
      tone="n"
      options={OPTIONS}
      value={null}
      onChange={(code) => {
        const k = KOMMUNER.find((x) => x.code === code);
        if (k) router.push(`/kommune/${k.slug}`);
      }}
    />
  );
}
