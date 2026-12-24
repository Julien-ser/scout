// YOUR FILE (Part 3). Fill in each TODO, then run `npm test` until everything passes.
// Exercise order and hints: EXERCISES-3.md
import { z } from "zod";
import type { PlayerSeason } from "../stats/aggregate.ts";

// Ex 1. Find the player a user (or the model) means by `query`.
// - Ignore case, accents ("mbappe" finds "Kylian Mbappé") and spaces ("Mac Allister" finds "MacAllister").
// - Several matches ("martinez")? Return the one with the most minutes.
// - No match: undefined.
export function findPlayer(query: string, players: PlayerSeason[]): PlayerSeason | undefined {
  const cleaned: string = query.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/\s+/g, "");
  return players.filter(p => p.name.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/\s+/g, "").includes(cleaned)).sort((a, b) => b.minutes - a.minutes)[0];
  /*for(let i = 0; i < players.length; i++){
    const normalized: string = players[i].name.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/\s+/g, "");
    if(normalized.includes(cleaned)){
      return players[i];
    }
  }*/
}

// Ex 4. The input the model must send to the find_similar tool.
// player: non-empty string. k: whole number 1-20, default 5. minMinutes: whole number >= 0, default 270.
// Give each field a .describe("...") too: the model reads those.
export const findSimilarInput = z.object({
  player: z.string().min(1).describe("The player to find lookalikes for, e.g. 'Mac Allister'"),
  k: z.number().int().min(1).max(20).default(5).describe("How many similar players to return"),
  minMinutes: z.number().int().min(0).default(270).describe("Minimum minutes played; raise it to skip small samples"),
  // TODO
});

// Ex 5. Return every number in `report` that no fact supports, as written in the report.
// A number is supported if some fact rounds to it at the number's own precision:
// "0.8" is supported by 0.7942, "0.80" is not (0.7942 rounds to 0.79), "463" by 463.
export function checkGrounding(report: string, facts: number[]): string[] {
  const numbers = report.match(/-?\d+(\.\d+)?/g) ?? [];
  return numbers.filter(n => {const decimals = n.split(".")[1]?.length ?? 0; const tolerance = 0.5 * 10 ** -decimals + 1e-9; 
    return !facts.some(f => Math.abs(f - Number(n)) <= tolerance);
  });
  //throw new Error("TODO: checkGrounding");
}
