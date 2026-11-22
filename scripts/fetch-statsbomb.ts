// Downloads one StatsBomb competition into data/raw/. Default: FIFA World Cup 2022 (64 matches, ~200MB).
// Usage: npm run fetch                     (World Cup 2022)
//        npm run fetch -- 55 282           (Euro 2024; ids from data/raw/competitions.json)
import { existsSync } from "node:fs";
import { mkdir, writeFile } from "node:fs/promises";
import type { Match } from "../lib/statsbomb/types.ts";

const BASE = "https://raw.githubusercontent.com/statsbomb/open-data/master/data";
const [competitionId = "43", seasonId = "106"] = process.argv.slice(2);
const OUT = `data/raw/${competitionId}-${seasonId}`;

async function getJson<T>(path: string): Promise<T> {
  const res = await fetch(`${BASE}/${path}`);
  if (!res.ok) throw new Error(`${res.status} fetching ${path}`);
  return res.json() as Promise<T>;
}

async function save(path: string, data: unknown) {
  await writeFile(path, JSON.stringify(data));
}

await mkdir(`${OUT}/events`, { recursive: true });
await mkdir(`${OUT}/lineups`, { recursive: true });
await save("data/raw/competitions.json", await getJson("competitions.json"));

const matches = await getJson<Match[]>(`matches/${competitionId}/${seasonId}.json`);
await save(`${OUT}/matches.json`, matches);
console.log(`${matches.length} matches`);

// 4 downloads at a time, skipping files already on disk so reruns are cheap.
const queue = [...matches];
async function worker() {
  for (let m = queue.shift(); m; m = queue.shift()) {
    for (const kind of ["events", "lineups"] as const) {
      const file = `${OUT}/${kind}/${m.match_id}.json`;
      if (!existsSync(file)) await save(file, await getJson(`${kind}/${m.match_id}.json`));
    }
    console.log(`ok ${m.home_team.home_team_name} v ${m.away_team.away_team_name}`);
  }
}
await Promise.all([worker(), worker(), worker(), worker()]);
console.log(`done -> ${OUT}`);
