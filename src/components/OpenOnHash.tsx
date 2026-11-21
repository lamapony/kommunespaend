"use client";

import { useEffect } from "react";

/**
 * Opens a closed <details> when the address points at it ("/#alle-kommuner", e.g. from the 404 page), so the link
 * lands on the list instead of on a closed box. Without JavaScript the box stays closed and still works.
 */
export function OpenOnHash({ id }: { id: string }) {
  useEffect(() => {
    const open = () => {
      if (window.location.hash !== `#${id}`) return;
      const el = document.getElementById(id);
      if (el instanceof HTMLDetailsElement && !el.open) {
        el.open = true;
        el.scrollIntoView();
      }
    };
    open();
    window.addEventListener("hashchange", open);
    return () => window.removeEventListener("hashchange", open);
  }, [id]);
  return null;
}
