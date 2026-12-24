import { players } from "@/lib/players.ts";
import { Scout } from "./scout.tsx";

export default function Home() {
  const names = players.filter((p) => p.minutes >= 270).map((p) => p.name).sort();
  return (
    <main className="mx-auto w-full max-w-4xl px-4 py-8 sm:px-8 sm:py-12">
      <header className="flex items-baseline justify-between border-b-2 border-foreground pb-3">
        <div className="flex items-center gap-3">
          {/* Same pitch mark as app/icon.svg, inline so it costs no request. */}
          <svg viewBox="0 0 32 32" width={24} height={24} aria-hidden>
            <rect width="32" height="32" rx="4" fill="#14532d" />
            <rect x="4.5" y="7.5" width="23" height="17" fill="none" stroke="#f5f5f0" strokeWidth="1.5" />
            <line x1="16" y1="7.5" x2="16" y2="24.5" stroke="#f5f5f0" strokeWidth="1.5" />
            <circle cx="16" cy="16" r="3.5" fill="none" stroke="#f5f5f0" strokeWidth="1.5" />
          </svg>
          <span className="font-mono text-sm font-medium tracking-[0.2em]">SCOUT</span>
        </div>
        <span className="font-mono text-xs text-muted">{players.length} players · Euro 2024 + Copa América 2024</span>
      </header>
      <div className="mt-8 mb-12 max-w-2xl">
        <h1 className="text-3xl font-semibold leading-tight sm:text-4xl">Find footballers who play like someone else.</h1>
        <p className="mt-3 text-muted">
          Each player is 11 per-90 stats: passing, chance creation, shooting, dribbling, defending. Similar shape means
          similar style, compared only against players in the same position group.
        </p>
      </div>
      <Scout names={names} />
      <footer className="mt-16 flex flex-col gap-1 border-t border-line pt-4 font-mono text-xs text-muted sm:flex-row sm:justify-between">
        <span>
          Data: <a className="underline underline-offset-2 hover:text-foreground" href="https://github.com/statsbomb/open-data">StatsBomb open data</a>
        </span>
        <span>Built by Julien Serbanescu</span>
      </footer>
    </main>
  );
}
