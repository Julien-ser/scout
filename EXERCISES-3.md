# Scout exercises: Part 3, the AI agent

Goal: an LLM agent that answers "find me a Mac Allister type" by calling YOUR code as tools, then gets
its answer checked so it can't invent stats. You write 4 functions plus one change to `findSimilar`.
`scripts/agent.ts` is the plumbing that hands them to the model.

```bash
npm test                                              # 5 new failing tests (Parts 1-2 still pass)
npm run agent -- "find me a Mac Allister type"        # once tests pass (needs .env, already set up)
npm run agent -- "who plays like Ugarte but scores more?"
```

| # | Where | Function | What it is in AI engineering terms |
|---|-------|----------|------------------------------------|
| 1 | `lib/agent/tools.ts` | `findPlayer` | **Tool robustness.** Models phrase inputs their own way ("Mac Allister" vs "MacAllister"). A tool that only accepts exact input makes the agent fail. |
| 2 | `lib/similarity/similarity.ts` | `explainMatch` | **Explainability.** Break a score into per-stat parts, so the model (and the user) can say *why* two players match. |
| 3 | `lib/similarity/similarity.ts` | `findSimilar` + `reasons` | **Context engineering.** Hand the model the evidence it needs, in a small, clear shape. |
| 4 | `lib/agent/tools.ts` | `findSimilarInput` | **Tool schemas.** The contract the model must follow. The SDK validates every call against it and rejects bad input before your code runs. |
| 5 | `lib/agent/tools.ts` | `checkGrounding` | **Output validation.** Check the model's answer against the facts it was given. A failed check triggers one repair attempt (see the loop at the bottom of `scripts/agent.ts`). |

## The idea, in plain words

1. The model never sees `players.json`. It only sees the **tools**: a name, a description, and an input schema.
2. It decides which tool to call and with what input. The SDK runs your function and passes the result back.
3. It can loop: call `find_player`, then `find_similar`, then write the answer (up to 6 steps).
4. Then the script checks every number in the answer against every number the tools returned.
   Unsupported number → it tells the model which ones and asks for a rewrite. That's a **work order**, not "try harder".

## Hints (only if stuck)

- **1.** `s.normalize("NFD").replace(/[\u0300-\u036f]/g, "")` strips accents (é becomes e + an accent mark, then the mark is deleted). Then lowercase, and remove spaces with `.replace(/\s+/g, "")`. Apply the same cleanup to the query AND each name, then `filter` with `includes`, `sort` by minutes high to low, take `[0]` (`undefined` if empty, which is what you want).
- **2.** Same lengths as `cosineSimilarity`. Then `FEATURES.map((feature, j) => ({ feature, contribution: ... }))`, sort high to low, `slice(0, k)`. The test checks that all the parts add up to the cosine, so if that fails, your formula is off.
- **3.** One extra field in the object your `map` builds: `reasons: explainMatch(targetVec, rows[i + 1])`. And add `reasons: Reason[]` to `type Match`.
- **4.** zod chains: `z.string().min(1)`, `z.number().int().min(1).max(20).default(5)`. Add `.describe("...")` to each. `.parse()` fills in defaults and throws on bad input.
- **5.** Find numbers with `report.match(/-?\d+(\.\d+)?/g) ?? []`. Decimals in a number = length of the part after `.` (0 if none). "Rounds to it" means `Math.abs(fact - value) <= 0.5 * 10 ** -decimals`. Keep the numbers no fact supports (`filter` + `some`). Add a tiny `+ 1e-9` to the tolerance: floating-point math makes `0.5 * 0.1` not quite exact.

## When it runs: look for these

- **What grounding can't catch.** It checks numbers, not meaning. In a test run the model wrote "known for his energetic style" (no tool said that) and called "23.57 completed passes" his *passing accuracy* (it's a count, not a percentage). Right number, wrong claim. That gap is exactly what LLM-faithfulness research is about. Part 5 (evals) is where you measure it.
- **Which tools it calls.** The `[tool]` lines show the agent's plan. Does it ever call `find_player` first for no reason? Change a tool `description` and see if behaviour changes: descriptions are prompts.
- **Try a cheaper or different model** with `SCOUT_MODEL` in `.env` (any OpenRouter model id with tool support). Same tests, same tools: do the answers get worse?

## Words used here

- **Tool / tool call:** a function the model can ask to run. The model writes the input; your code runs it.
- **Schema:** a description of valid input (types, ranges, defaults). zod builds it in TypeScript.
- **Grounding:** every claim in the answer traces back to provided data.
- **Context engineering:** choosing what the model sees. Small, flat, relevant beats "send everything".
