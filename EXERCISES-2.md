# Scout exercises: Part 2, "players like X"

Goal: given one player, rank the other 679 by how similar their playing style is.
You write `lib/similarity/similarity.ts`. Your Part 1 tests keep running too.

```bash
npm test                              # 4 new failing tests (Part 1's 6 still pass)
npm run similar -- "MacAllister"      # once tests pass: top 10 most similar players
npm run similar -- "Messi" 5          # top 5
```

| # | Function | What you'll practice |
|---|----------|----------------------|
| 1 | `toVector` | `map` over a list of keys: one line |
| 2 | `zScoreColumns` | nested arrays (`number[][]`), working column by column, mean and standard deviation |
| 3 | `cosineSimilarity` | loops over two arrays at once, guarding against divide-by-zero |
| 4 | `findSimilar` | `filter`, spread (`[a, ...rest]`), `sort` with a compare function, `slice` |

## The idea, in plain words

1. **Vector:** describe each player as 11 numbers (their per-90 stats). A player's *style* is the shape of those numbers.
2. **Z-score:** passes per 90 run around 20–80, but xG per 90 is around 0–1. Without rescaling, passes would swamp everything. A z-score says "how far above or below average is this player, in units of normal spread": `(value - mean) / standardDeviation`. After that, every stat counts equally.
3. **Cosine similarity:** treat two players' z-scores as arrows. If they point the same way (both above average at pressing and progressive passing, below at shooting), cosine is near 1, however big the numbers are. Formula: `dot(a, b) / (length(a) * length(b))`, where `dot` = sum of `a[i] * b[i]` and `length(a)` = `Math.sqrt(sum of a[i]²)`.
4. **Rank:** score everyone against the target, sort high to low, keep the top k.

## Hints (only if stuck)

- **1.** `FEATURES` is already the list of keys in order. What does `.map` over it with `p.per90[f]` give you?
- **2.** Standard deviation = `Math.sqrt(average of (x - mean)²)`. Do it once per column, so for column `j`, `rows.map(r => r[j])` gives every player's value for that stat. If the std is 0, use 0 instead of dividing.
- **3.** One `for` loop can build the dot product and both lengths at the same time.
- **4.** Put the target first in the group (`[target, ...others]`), so after z-scoring, row 0 is the target. `sort((a, b) => b.score - a.score)` sorts high to low. Watch out: `players` contains the target too, so don't add it twice.

## Bonus: make the ranking actually good

With a correct solution, `npm run similar -- "MacAllister"` returns mostly **wingers** (Dembélé, Vinícius, Raphinha). Messi's list (Neymar, Mbappé) looks right. Why the difference, and how would you fix it? Ideas to try:
- Only compare players in a similar position group (midfielders with midfielders).
- `passes` and `passesCompleted` are near-duplicates, so passing counts double. Drop one, or add `passCompletionPct` instead.
- Weight some features more than others.

There's no test for this one. You judge it by football sense, the same way search results get judged by people before anyone builds a formal evaluation. That's Part 4.

## Words used here

- **Vector:** an ordered list of numbers that describes something.
- **Mean:** average. **Standard deviation (std):** how spread out values are around the mean.
- **Dot product:** multiply matching positions and add them up.
