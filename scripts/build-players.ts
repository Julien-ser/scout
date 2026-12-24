// Turns one or more data/raw/<comp>-<season>/ folders into data/players.json using YOUR functions in lib/stats/aggregate.ts.
// Players are merged across folders by StatsBomb player_id (same id in every competition).
// Usage: npm run build:players                            (Euro 2024 + Copa America 2024)
//        npm run build:players -- 43-106                  (just World Cup 2022)
//        npm run build:players -- 55-282 223-282 43-106   (all three combined)
import { readFile, writeFile } from "node:fs/promises";
import type { Event, Lineup, Match } from "../lib/statsbomb/types.ts";
import {
  countActions,
  emptyCounts,
  matchEndMinute,
  minutesPlayed,
  parseClock,
  per90,
  type Counts,
  type PlayerSeason,
} from "../lib/stats/aggregate.ts";

const args = process.argv.slice(2);
const DIRS = (args.length ? args : ["55-282", "223-282"]).map((d) => `data/raw/${d}`);
const readJson = async <T>(path: string): Promise<T> => JSON.parse(await readFile(path, "utf8"));

type Acc = { name: string; country: string; matches: number; minutes: number; totals: Counts; posMinutes: Map<string, number> };
const players = new Map<number, Acc>();

for (const DIR of DIRS) {
for (const m of await readJson<Match[]>(`${DIR}/matches.json`)) {
  const events = await readJson<Event[]>(`${DIR}/events/${m.match_id}.json`);
  const lineups = await readJson<Lineup[]>(`${DIR}/lineups/${m.match_id}.json`);
  const end = matchEndMinute(events);
  const counts = countActions(events);

  for (const lp of lineups.flatMap((t) => t.lineup)) {
    const mins = minutesPlayed(lp, end);
    if (mins === 0) continue;
    const acc = players.get(lp.player_id) ?? {
      name: lp.player_nickname ?? lp.player_name,
      country: lp.country.name,
      matches: 0,
      minutes: 0,
      totals: emptyCounts(),
      posMinutes: new Map(),
    };
    acc.matches += 1;
    acc.minutes += mins;
    const c = counts.get(lp.player_id) ?? emptyCounts();
    for (const k of Object.keys(c) as (keyof Counts)[]) acc.totals[k] += c[k];
    for (const p of lp.positions) {
      const posMins = (p.to ? parseClock(p.to) : end) - parseClock(p.from);
      acc.posMinutes.set(p.position, (acc.posMinutes.get(p.position) ?? 0) + posMins);
    }
    players.set(lp.player_id, acc);
  }
}
}

const out: PlayerSeason[] = [...players].map(([playerId, a]) => ({
  playerId,
  name: a.name,
  country: a.country,
  positions: [...a.posMinutes].sort((x, y) => y[1] - x[1]).map(([p]) => p),
  matches: a.matches,
  minutes: Math.round(a.minutes),
  totals: a.totals,
  per90: per90(a.totals, a.minutes),
  passCompletionPct: a.totals.passes ? (100 * a.totals.passesCompleted) / a.totals.passes : 0,
}));

await writeFile("data/players.json", JSON.stringify(out, null, 1));
console.log(`${out.length} players -> data/players.json`);
