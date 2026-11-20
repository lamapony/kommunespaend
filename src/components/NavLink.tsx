"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

/** A header link that marks the page you are on (aria-current, no underline) instead of linking to itself silently. */
export function NavLink({ href, children }: { href: string; children: React.ReactNode }) {
  const here = usePathname()?.replace(/\/$/, "") === href;
  return (
    <Link
      href={href}
      aria-current={here ? "page" : undefined}
      className={`inline-flex min-h-11 items-center px-2 text-sm text-ink ${here ? "font-semibold no-underline" : "underline"}`}
    >
      {children}
    </Link>
  );
}
