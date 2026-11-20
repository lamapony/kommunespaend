"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

/** A header link that marks the page you are on (aria-current, a 2 px rule instead of the underline) instead of linking to itself silently. */
export function NavLink({ href, children }: { href: string; children: React.ReactNode }) {
  const here = usePathname()?.replace(/\/$/, "") === href;
  return (
    <Link
      href={href}
      aria-current={here ? "page" : undefined}
      className={`inline-flex min-h-11 items-center px-2 text-sm whitespace-nowrap text-ink ${here ? "no-underline" : "underline"}`}
    >
      {/* Current page: same weight (no reflow), a 2 px ink rule under the words instead of the link underline. */}
      <span className={here ? "border-b-2 border-ink" : undefined}>{children}</span>
    </Link>
  );
}
