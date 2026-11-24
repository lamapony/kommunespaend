import Link from "next/link";

export default function NotFound() {
  return (
    <main id="main" className="mx-auto max-w-6xl px-4 pt-10 sm:px-6">
      <div className="max-w-2xl">
        <h1 className="text-xl font-semibold tracking-tight sm:text-2xl">Siden findes ikke</h1>
        <p className="mt-3 text-base text-muted">
          Adressen er forkert, eller siden er flyttet. Kommunesider har adressen /kommune/ og kommunens navn uden æ, ø og å, fx
          /kommune/koebenhavn.
        </p>
        <ul className="mt-6 space-y-1">
          <li>
            <Link href="/" className="inline-flex min-h-11 items-center font-semibold text-ink underline">
              Sammenlign to kommuner
            </Link>
          </li>
          <li>
            <Link href="/#alle-kommuner" className="inline-flex min-h-11 items-center text-ink underline">
              Find en kommune på listen over alle 98
            </Link>
          </li>
          <li>
            <Link href="/metode" className="inline-flex min-h-11 items-center text-ink underline">
              Metode og kilder
            </Link>
          </li>
        </ul>
      </div>
    </main>
  );
}
