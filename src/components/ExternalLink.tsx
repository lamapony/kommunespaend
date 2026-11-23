/** The id of the one hidden sentence (rendered once in the root layout) that every new-tab link points to. */
export const NEW_TAB_NOTE_ID = "new-tab-note";
export const NEW_TAB_NOTE = "Åbner i et nyt faneblad";

/** The hidden sentence itself. Rendered once, in the root layout, so every page has it. */
export function NewTabNote() {
  return (
    <span id={NEW_TAB_NOTE_ID} hidden>
      {NEW_TAB_NOTE}
    </span>
  );
}

/**
 * A link to another site, opened in a new tab so the comparison and anything typed stay put. Says so to everyone:
 * a small arrow for the eye, and the same sentence as the accessible description (WCAG G201). The link's name stays
 * its visible text, so a source line still reads "Kilde: Danmarks Statistik, PSKAT, 2026.".
 */
export function ExternalLink({ href, title, className = "underline", children }: { href: string; title?: string; className?: string; children: React.ReactNode }) {
  return (
    <a href={href} className={className} target="_blank" rel="noopener noreferrer" title={title} aria-describedby={NEW_TAB_NOTE_ID}>
      {children}
      <svg aria-hidden="true" focusable="false" viewBox="0 0 12 12" className="ml-0.5 inline-block h-[0.7em] w-[0.7em] align-baseline">
        <path d="M4 2.5h5.5V8M9.5 2.5 2.5 9.5" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    </a>
  );
}
