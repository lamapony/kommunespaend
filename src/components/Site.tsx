import Link from "next/link";
import { DISCLAIMER } from "@/lib/site";
import { DATA } from "@/lib/data";
import { dateDa } from "@/lib/format";

// The approved logo mark (direction A, two adjoining squares; docs/brand/A-mark.svg). Same paths as the pack, with the
// viewBox cropped to the drawing so it sits on the text line; fills come from the ka/kb tokens.
const MARK_A = "M 751.666 859.342 C 797.973 858.05 846.419 859.89 893.057 859.179 C 917.254 858.81 945.658 858.548 969.753 859.8 C 976.461 861.058 985.31 865.407 990.6 869.106 C 1021.07 890.409 1015.89 922.849 1015.84 956.308 L 1015.69 1029.23 L 1015.47 1098.45 C 1015.32 1129.21 1019.26 1159.5 988.965 1178.26 C 980.263 1183.65 973.59 1185.38 963.526 1186.72 C 904.953 1188.66 844.605 1185.82 785.811 1187 C 764.236 1187.43 738.488 1189.11 720.504 1175.54 C 694.074 1155.61 698.971 1123.07 698.952 1093.68 L 698.952 1013.41 L 698.86 946.843 C 698.846 933.626 698.343 920.409 699.847 907.264 C 702.985 879.827 725.257 862.311 751.666 859.342 z";
const MARK_B = "M 1085.08 859.302 C 1099.99 858.491 1118.31 858.927 1133.42 858.914 L 1219.55 858.994 L 1269.82 859.074 C 1289.83 859.074 1306.19 856.854 1323.73 868.28 C 1336.69 876.891 1345.73 890.261 1348.89 905.492 C 1350.68 914.486 1350.07 936.123 1350.06 946.416 L 1350 1018.54 L 1349.97 1094.01 C 1349.98 1108.14 1350.6 1122.57 1349.31 1136.61 C 1346.75 1164.5 1326.35 1181.98 1299.94 1186.74 C 1290.42 1187.59 1272.99 1187.05 1262.71 1187.04 L 1190.5 1187 L 1122.59 1187.05 C 1099.78 1187.08 1080.6 1190.17 1060.52 1177.96 C 1029.78 1159.28 1034.97 1125.72 1034.99 1095.31 L 1034.98 1020.8 L 1034.99 952.542 C 1035 938.135 1034.71 924.249 1035.93 909.866 C 1038.3 881.985 1058.49 864.241 1085.08 859.302 z";

export function Mark({ className }: { className?: string }) {
  return (
    <svg aria-hidden="true" focusable="false" viewBox="698 858 653 331" className={className}>
      <path className="fill-ka" d={MARK_A} />
      <path className="fill-kb" d={MARK_B} />
    </svg>
  );
}

export function Wordmark() {
  return (
    <span className="inline-flex items-center gap-2 text-lg font-semibold tracking-tight text-ink">
      <Mark className="block h-4 w-8 shrink-0" />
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
        <nav aria-label="Hovedmenu" className="flex items-center">
          {/* No room next to the wordmark at 375 px; phones get the same link in the footer. */}
          <Link href="/kommuner" className="hidden min-h-11 items-center px-2 text-sm text-ink underline sm:inline-flex">
            Alle kommuner
          </Link>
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
        <p className="flex flex-wrap gap-x-6">
          <Link href="/kommuner" className="inline-flex min-h-11 items-center text-ink underline">
            Kommuneskat i alle {DATA.kommuner.length} kommuner
          </Link>
          <Link href="/metode" className="inline-flex min-h-11 items-center text-ink underline">
            Metode, kilder og begrænsninger
          </Link>
        </p>
      </div>
    </footer>
  );
}
