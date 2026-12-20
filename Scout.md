---
tags: [project, ai, software-eng]
created: 2026-11-20
status: active
source: original
next_action: "Fill the 4 TODOs in lib/similarity/similarity.ts (EXERCISES-2.md), then the bonus: fix MacAllister matching wingers"
---

# Scout

**Status:** WIP, Part 1 (player stats) done
**Code:** `C:\Users\a1\Documents\Obsidian Vault\Projects\scout\`
**Stack:** Next.js 16 · TypeScript (Node 22 native type stripping, `node:test`) · StatsBomb open data · later: Vercel AI SDK, Zod · deploy: Vercel
**Goal:** learn TypeScript for AI by building it by hand. Julien writes the logic, Claude sets up the skeleton and tests.

## What it does

An AI football scouting agent. You ask "find me a Mac Allister-type midfielder, under 23, good at progressive passing" and get a ranked shortlist with stats, similar players and a scouting report. It plays to Julien's information-retrieval research: hybrid retrieval and similarity ranking, plus evaluations with precision@5.

```mermaid
flowchart LR
  SB[StatsBomb open data<br/>WC 2022 events] --> F[fetch-statsbomb.ts]
  F --> A[aggregate.ts<br/>per-90 stats]
  A --> P[data/players.json]
  P --> S[similarity + hybrid search]
  S --> AG[AI SDK agent<br/>tools + Zod output]
  AG --> UI[Next.js UI on Vercel]
```

## Plan

1. **Part 1, stats:** turn events into per-90 stats (`EXERCISES.md`). ✅ 2026-11-22
2. **Part 2, similarity:** ← next. stat vectors, z-scores, cosine similarity, "players like X".
3. **Part 3, agent:** an AI SDK route with tools (`searchPlayers`, `findSimilar`, `getStats`) and Zod-typed output.
4. **Part 4, evals:** about 30 queries with known answers, scored with precision@5.
5. **Part 5, UI and deploy:** streaming page, Vercel deploy, README with eval numbers.

## Design decisions

- **No database for v1.** `data/players.json` is small and gets committed, so the app reads it statically. That works on Vercel serverless with no database.
- **Raw data is gitignored** (~140MB) and re-fetched with `npm run fetch`.
- **Penalty shootouts (period 5) are excluded** from stats. Without that, Messi showed 9 goals instead of 7.
- **Player names come from StatsBomb nicknames without accents** ("Alexis MacAllister", "Enzo Fernandez"), so search will need fuzzy matching.

## Progress Log

| Date | Update |
|------|--------|
| 2026-11-22 | Pushed to github.com/Julien-ser/scout (public) and deployed on Vercel: https://scout-neon-iota.vercel.app/ (starter page for now). Part 2 skeleton built: similarity.ts (toVector, zScoreColumns, cosineSimilarity, findSimilar), 4 tests, `npm run similar`, EXERCISES-2.md. Reference check: Messi → Neymar, Mbappé (good); MacAllister → wingers (bad, becomes the bonus exercise). |
| 2026-11-22 | Part 1 done by Julien: 6/6 tests, players.json built (680 players; Messi 734 min / 7 goals, matches the reference). Real-data check caught an Ex 3 bug the tests missed (end minute = first event of last period), so the Ex 3 test now has a period-2 event before the Half End. |
| 2026-11-20 | Scaffolded Next.js 16 app. Wrote StatsBomb types, fetcher (64 WC 2022 matches), 6 stats exercises with tests, and the players.json builder. Verified end to end with a hidden reference solution (680 players, Messi 7 goals / 734 min), then restored the blank exercises. `tsc` and `next build` pass. git initialized, no commits. |

## Blockers

- None.
