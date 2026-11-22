// Don't edit. These are the "problem" checks. Run: npm test
import { test } from "node:test";
import assert from "node:assert/strict";
import type { Event, LineupPlayer, LineupPosition } from "../statsbomb/types.ts";
import {
  countActions,
  emptyCounts,
  isProgressivePass,
  matchEndMinute,
  minutesPlayed,
  parseClock,
  per90,
} from "./aggregate.ts";

const close = (actual: number, expected: number) =>
  assert.ok(Math.abs(actual - expected) < 0.01, `expected ~${expected}, got ${actual}`);

let n = 0;
const ev = (e: Partial<Event>): Event => ({
  id: `e${n++}`,
  period: 1,
  minute: 10,
  second: 0,
  type: { id: 0, name: "Pass" },
  team: { id: 1, name: "Argentina" },
  ...e,
});
const p1 = { id: 1, name: "Alexis Mac Allister" };
const p2 = { id: 2, name: "Enzo Fernández" };
const pos = (from: string, to: string | null): LineupPosition => ({
  position: "Center Midfield",
  from,
  to,
  from_period: 1,
  to_period: to ? 2 : null,
});
const player = (positions: LineupPosition[]): LineupPlayer => ({
  player_id: 1,
  player_name: "Alexis Mac Allister",
  player_nickname: null,
  country: { id: 11, name: "Argentina" },
  positions,
});

test("Ex 1 parseClock", () => {
  close(parseClock("00:00"), 0);
  close(parseClock("64:10"), 64.1667);
  close(parseClock("120:30"), 120.5);
});

test("Ex 2 minutesPlayed", () => {
  close(minutesPlayed(player([pos("00:00", null)]), 96.5), 96.5); // full match
  close(minutesPlayed(player([pos("00:00", "64:10")]), 96.5), 64.1667); // subbed off
  close(minutesPlayed(player([pos("64:10", null)]), 94), 29.8333); // subbed on
  close(minutesPlayed(player([pos("00:00", "30:00"), pos("30:00", null)]), 95), 95); // changed position
  close(minutesPlayed(player([]), 95), 0); // unused sub
});

test("Ex 3 matchEndMinute", () => {
  const halfEnd = (period: number, minute: number, second: number) =>
    ev({ type: { id: 34, name: "Half End" }, period, minute, second });
  close(matchEndMinute([ev({}), halfEnd(1, 47, 30), ev({ period: 2, minute: 46 }), halfEnd(2, 97, 12), ev({ minute: 50 })]), 97.2);
  close(matchEndMinute([halfEnd(2, 95, 0), halfEnd(4, 125, 0), halfEnd(5, 140, 0)]), 125); // ignore shootout
});

test("Ex 4 isProgressivePass", () => {
  const pass = (from: [number, number], to: [number, number], extra = {}) =>
    ev({ location: from, pass: { end_location: to, ...extra } });
  assert.equal(isProgressivePass(pass([50, 40], [65, 40])), true);
  assert.equal(isProgressivePass(pass([50, 40], [60, 10])), true); // exactly 10 forward
  assert.equal(isProgressivePass(pass([50, 40], [55, 40])), false); // too short
  assert.equal(isProgressivePass(pass([60, 40], [40, 40])), false); // backwards
  assert.equal(isProgressivePass(pass([50, 40], [80, 40], { outcome: { id: 9, name: "Incomplete" } })), false);
  assert.equal(isProgressivePass(pass([50, 40], [80, 40], { type: { id: 61, name: "Corner" } })), false);
  assert.equal(isProgressivePass(ev({ type: { id: 43, name: "Carry" }, location: [50, 40] })), false);
});

test("Ex 5 countActions", () => {
  const events: Event[] = [
    ev({ type: { id: 35, name: "Starting XI" } }), // no player: ignore
    ev({ player: p1, location: [40, 40], pass: { end_location: [70, 40], shot_assist: true } }),
    ev({ player: p1, location: [40, 40], pass: { end_location: [90, 40], outcome: { id: 9, name: "Incomplete" } } }),
    ev({ player: p1, type: { id: 16, name: "Shot" }, shot: { statsbomb_xg: 0.4, outcome: { id: 97, name: "Goal" }, type: { id: 87, name: "Open Play" } } }),
    ev({ player: p1, type: { id: 16, name: "Shot" }, shot: { statsbomb_xg: 0.1, outcome: { id: 100, name: "Saved" }, type: { id: 87, name: "Open Play" } } }),
    ev({ player: p1, period: 5, type: { id: 16, name: "Shot" }, shot: { statsbomb_xg: 0.78, outcome: { id: 97, name: "Goal" }, type: { id: 88, name: "Penalty" } } }), // shootout: ignore
    ev({ player: p1, type: { id: 14, name: "Dribble" }, dribble: { outcome: { id: 8, name: "Complete" } } }),
    ev({ player: p1, type: { id: 14, name: "Dribble" }, dribble: { outcome: { id: 9, name: "Incomplete" } } }),
    ev({ player: p2, type: { id: 4, name: "Duel" }, duel: { type: { id: 11, name: "Tackle" } } }),
    ev({ player: p2, type: { id: 4, name: "Duel" }, duel: { type: { id: 10, name: "Aerial Lost" } } }), // not a tackle
    ev({ player: p2, type: { id: 10, name: "Interception" } }),
    ev({ player: p2, type: { id: 17, name: "Pressure" } }),
    ev({ player: p2, type: { id: 17, name: "Pressure" } }),
    ev({ player: p2, location: [50, 40], pass: { end_location: [52, 40] } }),
  ];
  const counts = countActions(events);
  assert.equal(counts.size, 2);
  assert.deepEqual(counts.get(1), {
    ...emptyCounts(),
    passes: 2,
    passesCompleted: 1,
    progressivePasses: 1,
    keyPasses: 1,
    shots: 2,
    goals: 1,
    xg: 0.5,
    dribblesCompleted: 1,
  });
  assert.deepEqual(counts.get(2), {
    ...emptyCounts(),
    passes: 1,
    passesCompleted: 1,
    tackles: 1,
    interceptions: 1,
    pressures: 2,
  });
});

test("Ex 6 per90", () => {
  const totals = { ...emptyCounts(), passes: 10, xg: 0.5 };
  const result = per90(totals, 45);
  close(result.passes, 20);
  close(result.xg, 1);
  assert.equal(result.tackles, 0);
  assert.deepEqual(per90(totals, 0), emptyCounts()); // no divide-by-zero
  assert.equal(totals.passes, 10, "don't mutate the input");
});
