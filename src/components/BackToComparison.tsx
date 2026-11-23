"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { pairQuery, readPair } from "@/lib/url-state";

/**
 * A link back to the comparator that keeps the pair the reader came with (?a=&b= on this page's URL, put there by
 * the comparator's method links). Without a pair it goes to the plain home page. Only the two kommune codes travel.
 */
export function BackToComparison({ className, children }: { className?: string; children: React.ReactNode }) {
  const [query, setQuery] = useState("");
  useEffect(() => {
    const p = readPair(window.location.search);
    setQuery(pairQuery(p.a, p.b));
  }, []);
  return (
    <Link href={`/${query}`} className={className}>
      {children}
    </Link>
  );
}
