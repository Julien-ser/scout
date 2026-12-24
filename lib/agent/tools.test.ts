// Don't edit. These are the Part 3 checks. Run: npm test
import { test } from "node:test";
import assert from "node:assert/strict";
import { emptyCounts, type Counts, type PlayerSeason } from "../stats/aggregate.ts";
import { FEATURES, cosineSimilarity, explainMatch, findSimilar } from "../similarity/similarity.ts";
import { checkGrounding, findPlayer, findSimilarInput } from "./tools.ts";

const close = (actual: number, expected: number) =>
  assert.ok(Math.abs(actual - expected) < 0.001, `expected ~${expected}, got ${actual}`);

const player = (playerId: number, name: string, minutes = 450, per90: Partial<Counts> = {}): PlayerSeason => ({
  playerId,
  name,
  country: "Argentina",
  positions: ["Center Midfield"],
  matches: 5,
  minutes,
  totals: emptyCounts(),
  per90: { ...emptyCounts(), ...per90 },
  passCompletionPct: 80,
});

test("Ex 1 findPlayer", () => {
  const players = [
    player(1, "Lionel Messi"),
    player(2, "Kylian Mbappé"),
    player(3, "Lautaro Martínez", 300),
    player(4, "Emiliano Martínez", 600),
    player(5, "Alexis MacAllister"),
  ];
  // Real bug from a live run: the model asked for "Mac Allister", the data says "MacAllister".
  assert.equal(findPlayer("Mac Allister", players)?.playerId, 5);
  assert.equal(findPlayer("MESSI", players)?.playerId, 1); // case
  assert.equal(findPlayer("mbappe", players)?.playerId, 2); // accents
  assert.equal(findPlayer("  messi ", players)?.playerId, 1); // spaces
  assert.equal(findPlayer("martinez", players)?.playerId, 4); // most minutes wins
  assert.equal(findPlayer("lautaro martinez", players)?.playerId, 3);
  assert.equal(findPlayer("zidane", players), undefined);
});

test("Ex 2 explainMatch", () => {
  const vec = (first: number, last: number) => FEATURES.map((_, j) => (j === 0 ? first : j === FEATURES.length - 1 ? last : 0));
  const a = vec(2, 1);
  const b = vec(2, -1);
  const top = explainMatch(a, b, 1);
  assert.equal(top.length, 1);
  assert.equal(top[0].feature, "passes");
  close(top[0].contribution, 0.8); // 2*2 / (sqrt5 * sqrt5)

  const all = explainMatch(a, b, FEATURES.length);
  assert.equal(all.length, FEATURES.length);
  assert.ok(all.every((r, i) => i === 0 || all[i - 1].contribution >= r.contribution), "sorted biggest first");
  close(all.reduce((s, r) => s + r.contribution, 0), cosineSimilarity(a, b)); // parts add up to the whole

  assert.deepEqual(explainMatch(vec(0, 0), b), []);
});

test("Ex 3 findSimilar gives reasons", () => {
  const passer = { passes: 70, progressivePasses: 9, keyPasses: 2, shots: 0.5 };
  const target = player(1, "Target", 450, passer);
  const twin = player(2, "Twin", 450, { ...passer, passes: 65 });
  const striker = player(3, "Striker", 450, { passes: 20, shots: 4, goals: 0.8, xg: 0.7 });
  const [best] = findSimilar(target, [target, twin, striker]);
  assert.equal(best.reasons.length, 3);
  assert.ok(best.reasons.every((r) => FEATURES.includes(r.feature)));
  assert.ok(best.reasons[0].contribution >= best.reasons[1].contribution, "biggest first");
});

test("Ex 4 findSimilarInput", () => {
  assert.deepEqual(findSimilarInput.parse({ player: "Messi" }), { player: "Messi", k: 5, minMinutes: 270 });
  assert.deepEqual(findSimilarInput.parse({ player: "Messi", k: 10, minMinutes: 0 }), { player: "Messi", k: 10, minMinutes: 0 });
  assert.throws(() => findSimilarInput.parse({ player: "" }));
  assert.throws(() => findSimilarInput.parse({ player: "Messi", k: 50 }));
  assert.throws(() => findSimilarInput.parse({ player: "Messi", k: 2.5 }));
  assert.throws(() => findSimilarInput.parse({ player: "Messi", minMinutes: -1 }));
});

test("Ex 5 checkGrounding", () => {
  const report = "Ugarte scores 0.79 and makes 1.85 key passes per 90 in 514 minutes.";
  // 90 counts as a fact: the agent script whitelists "per 90", ranks and tournament years.
  assert.deepEqual(checkGrounding(report, [0.7942, 1.8512, 514, 90]), []);
  assert.deepEqual(checkGrounding(report, [0.7942, 514, 90]), ["1.85"]); // invented stat
  assert.deepEqual(checkGrounding("score 0.8", [0.7942]), []); // 1 decimal: 0.7942 rounds to 0.8
  assert.deepEqual(checkGrounding("score 0.80", [0.7942]), ["0.80"]); // 2 decimals: rounds to 0.79
  assert.deepEqual(checkGrounding("tackles z-score -0.69", [-0.6912]), []); // negatives
  assert.deepEqual(checkGrounding("he scored 2 goals", []), ["2"]);
  assert.deepEqual(checkGrounding("no numbers here", []), []);
});
