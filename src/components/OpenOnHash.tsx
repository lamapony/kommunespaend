"use client";

import { useEffect } from "react";

/**
 * Opens the <details id={id}> when the address points at it (/#alle-kommuner from the 404 page, a bookmark, a shared
 * link). Browsers scroll to a closed <details> but leave it shut, so the reader lands on a "Vis" button instead of the
 * list they were sent to. The details stays server-rendered, so the links are in the HTML with or without JavaScript.
 */
export function OpenOnHash({ id }: { id: string }) {
  useEffect(() => {
    const open = () => {
      if (window.location.hash !== `#${id}`) return;
      const el = document.getElementById(id);
      if (!(el instanceof HTMLDetailsElement) || el.open) return;
      el.open = true;
      // The list now has height below the summary; put the summary at the top so as much of it as fits is in view.
      el.scrollIntoView({ block: "start" });
    };
    open();
    window.addEventListener("hashchange", open);
    return () => window.removeEventListener("hashchange", open);
  }, [id]);
  return null;
}
