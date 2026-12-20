// YOUR FILE (Part 2). Fill in each TODO, then run `npm test` until everything passes.
// Exercise order and hints: EXERCISES-2.md
import type { Counts, PlayerSeason } from "../stats/aggregate.ts";

// The stats that describe a player's style, in a fixed order. Every vector uses this order.
export const FEATURES: (keyof Counts)[] = [
  "passes",
  "passesCompleted",
  "progressivePasses",
  "keyPasses",
  "shots",
  "goals",
  "xg",
  "dribblesCompleted",
  "tackles",
  "interceptions",
  "pressures",
];

export type Match = { player: PlayerSeason; score: number };

// Ex 1. A player's per-90 stats as an array of numbers, in FEATURES order.
export function toVector(p: PlayerSeason): number[] {
  return FEATURES.map(stat => p.per90[stat]);
}

// Ex 2. Rescale every COLUMN (one stat across all players) to mean 0, standard deviation 1.
// Input: one row per player. Output: same shape. A column where everyone is equal -> all 0.
export function zScoreColumns(rows: number[][]): number[][] {
  const stats: number[][] = rows[0].map((_, i) => rows.map(r => r[i]));
  //for(let i = 0; i < rows[0].length; i++){
  //}
  const means: number[] = stats.map(s => s.reduce((acc, x) => acc + x, 0)/(s).length);
  const stds: number[] = stats.map((s, j) => Math.sqrt(s.reduce((acc, x) => acc + (x - means[j]) ** 2, 0)/s.length));
  /*for(let j = 0; j < stats.length; j++){
    const mean = stats[j].reduce((acc, x) => acc + x, 0)/(stats[j]).length;
    means.push(mean);
    const std = Math.sqrt(stats[j].reduce((acc, x) => acc + (x - mean) ** 2, 0)/(stats[j]).length);
    stds.push(std);
  }*/
  const ret: number[][] = rows.map(r => r.map((value, j) =>  stds[j] != 0 ? (value - means[j])/stds[j] : 0));
  return ret;
}

// Ex 3. How alike two vectors point: 1 = same direction, 0 = unrelated, -1 = opposite.
// If either vector is all zeros, return 0.
export function cosineSimilarity(a: number[], b: number[]): number {
  const a_length: number = Math.sqrt(a.reduce((acc, x) => acc + (x ** 2), 0));
  const b_length: number = Math.sqrt(b.reduce((acc, x) => acc + (x ** 2), 0));
  if(a_length === 0 || b_length === 0){
    return 0;
  }
  const dots: number[] = a.map((r, i) => r * b[i]);
  const dot: number = dots.reduce((acc, x) => acc + x, 0);
  return (dot/(a_length * b_length));
}

// Ex 4. The k players most similar to `target`, best first.
// - Only compare players with at least `minMinutes` (the target is always included).
// - Z-score the vectors of that group together, then rank by cosine similarity to the target.
// - Never return the target itself.
export function findSimilar(
  target: PlayerSeason,
  players: PlayerSeason[],
  k = 10,
  minMinutes = 270,
): Match[] {
  throw new Error("TODO: findSimilar");
}
