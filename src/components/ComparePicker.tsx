"use client";

// End of a kommune page: the reader picks the other kommune here and goes straight to that pair, instead of landing
// on a fixed partner and changing it on the home page. The link is in the static HTML with the default partner, so
// it works before hydration and without JavaScript; only the two kommune codes go in the URL.
import Link from "next/link";
import { useState } from "react";
import { pairQuery } from "@/lib/url-state";
import { KommuneCombobox } from "./KommuneCombobox";

type Option = { code: string; name: string };

export function ComparePicker({ code, name, defaultOther, options }: { code: string; name: string; defaultOther: string; options: Option[] }) {
  const [other, setOther] = useState(defaultOther);
  const otherName = options.find((o) => o.code === other)?.name ?? "";
  return (
    <div className="grid gap-3 sm:grid-cols-[minmax(0,20rem)_auto] sm:items-end">
      <KommuneCombobox label={`Sammenlign ${name} med`} tone="b" options={options} value={other} onChange={setOther} />
      <Link
        href={`/${pairQuery(code, other)}`}
        className="inline-flex min-h-12 items-center justify-center rounded-[10px] bg-ka px-5 sm:justify-self-start text-base font-semibold text-surface no-underline hover:opacity-90"
        data-testid="compare-picker-link"
        aria-label={otherName ? `Se forskellen om året: ${name} og ${otherName}` : undefined}
      >
        Se forskellen om året
      </Link>
    </div>
  );
}
