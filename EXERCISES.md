# Scout exercises: Part 1, player stats

Goal: turn raw StatsBomb World Cup 2022 events into per-90 stats for all 680 players.
You write `lib/stats/aggregate.ts`. Everything else is plumbing.

```bash
npm run fetch          # once: downloads 64 matches into data/raw/ (~140MB, gitignored)
npm test               # your scoreboard: 6 tests, all failing until you fill the TODOs
npm run build:players  # once tests pass: writes data/players.json
```

Read `lib/statsbomb/types.ts` first. It describes what the data looks like.

| # | Function | TypeScript you'll practice |
|---|----------|----------------------------|
| 1 | `parseClock` | `split`, `map(Number)`, array destructuring: `const [a, b] = arr` |
| 2 | `minutesPlayed` | `reduce` over an array, handling `string \| null` with a ternary |
| 3 | `matchEndMinute` | `filter` then `map`, spread into `Math.max(...nums)` |
| 4 | `isProgressivePass` | optional fields (`e.pass?`), narrowing: once you check `if (!e.pass) return false`, TS knows `e.pass` exists below |
| 5 | `countActions` | `Map` (`get`, `set`, `??` for "get or create"), optional chaining `e.dribble?.outcome.name` |
| 6 | `per90` | `keyof Counts` to loop over every stat; returning a new object instead of changing the input |

## Hints (only if stuck)

- **1.** `"64:10".split(":")` gives `["64", "10"]`. Seconds ÷ 60.
- **2.** A player can have several positions in one match (they moved from left wing to right wing). Add up each stint.
- **3.** There are two "Half End" events per period, one per team. That's fine, since you want the max anyway.
- **4.** "Closer to goal" only uses x, the first number in a `Point`.
- **5.** Check each stat on its own `if`, since one event can count towards several (a completed, progressive key pass is 4 counts).
- **6.** `Object.keys(obj)` returns `string[]`, so TS doesn't know they're stat names. Cast with `as (keyof Counts)[]`.

## Words used here

- **Per 90:** a stat scaled to one full 90-minute game, so a sub who played 30 minutes is comparable to a starter.
- **xG (expected goals):** the probability a shot becomes a goal, judged on location, angle and so on. 0.4 xG means 40% of similar shots go in.
- **Key pass:** a pass that leads directly to a shot.
- **Progressive pass:** a pass that moves the ball meaningfully towards the opponent's goal.

Next, Part 2: player similarity ("find players like Mac Allister") using vectors of these per-90 stats.
