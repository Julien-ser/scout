// "Players like X" from the command line, using YOUR functions in lib/similarity/similarity.ts.
// Usage: npm run similar -- "MacAllister"
//        npm run similar -- "Messi" 5
import { readFile } from "node:fs/promises";
import type { PlayerSeason } from "../lib/stats/aggregate.ts";
import { findSimilar } from "../lib/similarity/similarity.ts";

const [query = "MacAllister", k = "10"] = process.argv.slice(2);
const players: PlayerSeason[] = JSON.parse(await readFile("data/players.json", "utf8"));

// Case-insensitive, accent-insensitive name search ("mbappe" finds "Kylian Mbappé").
const plain = (s: string) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();
const target = players.find((p) => plain(p.name).includes(plain(query)));
if (!target) {
  console.log(`No player matching "${query}"`);
  process.exit(1);
}

console.log(`Players most like ${target.name} (${target.country}, ${target.positions[0]}, ${target.minutes} min):\n`);
for (const [i, { player: p, score }] of findSimilar(target, players, Number(k)).entries()) {
  console.log(`${String(i + 1).padStart(2)}. ${score.toFixed(3)}  ${p.name} (${p.country}, ${p.positions[0]}, ${p.minutes} min)`);
}
