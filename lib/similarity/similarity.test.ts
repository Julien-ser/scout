// Don't edit. These are the Part 2 checks. Run: npm test
import { test } from "node:test";
import assert from "node:assert/strict";
import { emptyCounts, type Counts, type PlayerSeason } from "../stats/aggregate.ts";
import { FEATURES, cosineSimilarity, findSimilar, toVector, zScoreColumns } from "./similarity.ts";

const close = (actual: number, expected: number) =>
  assert.ok(Math.abs(actual - expected) < 0.001, `expected ~${expected}, got ${actual}`);

const player = (playerId: number, per90: Partial<Counts>, minutes = 450): PlayerSeason => ({
  playerId,
  name: `Player ${playerId}`,
  country: "Argentina",
  positions: ["Center Midfield"],
  matches: 5,
  minutes,
  totals: emptyCounts(),
  per90: { ...emptyCounts(), ...per90 },
  passCompletionPct: 80,
});

test("Ex 1 toVector", () => {
  const v = toVector(player(1, { passes: 50, xg: 0.3, pressures: 12 }));
  assert.equal(v.length, FEATURES.length);
  assert.equal(v[0], 50); // passes is first
  assert.equal(v[FEATURES.indexOf("xg")], 0.3);
  assert.equal(v[FEATURES.length - 1], 12); // pressures is last
  assert.equal(v[FEATURES.indexOf("tackles")], 0);
});

test("Ex 2 zScoreColumns", () => {
  const rows = [
    [1, 10],
    [3, 10],
    [5, 10],
  ];
  const z = zScoreColumns(rows);
  // column 0: mean 3, std sqrt(8/3) = 1.633
  close(z[0][0], -1.2247);
  close(z[1][0], 0);
  close(z[2][0], 1.2247);
  // column 1: everyone equal -> 0, not NaN
  assert.deepEqual(z.map((r) => r[1]), [0, 0, 0]);
  assert.deepEqual(rows[0], [1, 10], "don't mutate the input");
});

test("Ex 3 cosineSimilarity", () => {
  close(cosineSimilarity([1, 0], [1, 0]), 1);
  close(cosineSimilarity([1, 2, 3], [2, 4, 6]), 1); // same direction, different size
  close(cosineSimilarity([1, 0], [0, 1]), 0);
  close(cosineSimilarity([1, 2], [-1, -2]), -1);
  close(cosineSimilarity([3, 4], [4, 3]), 0.96);
  assert.equal(cosineSimilarity([0, 0], [1, 1]), 0); // no divide-by-zero
});

test("Ex 4 findSimilar", () => {
  const passer = { passes: 70, progressivePasses: 9, keyPasses: 2, shots: 0.5 };
  const striker = { passes: 20, shots: 4, goals: 0.8, xg: 0.7 };
  const target = player(1, passer);
  const twin = player(2, { ...passer, passes: 65 });
  const opposite = player(3, striker);
  const benchPasser = player(4, passer, 90); // too few minutes
  const results = findSimilar(target, [target, opposite, benchPasser, twin], 10, 270);

  assert.deepEqual(results.map((r) => r.player.playerId), [2, 3]); // twin first; no target, no bench player
  assert.ok(results[0].score > results[1].score, "sorted best first");
  assert.equal(findSimilar(target, [target, opposite, twin], 1).length, 1); // k limits results
});
