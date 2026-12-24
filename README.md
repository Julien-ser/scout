# Scout

Find footballers who play like someone else. Pick a player and get the 10 closest playing styles, or ask an AI scout a question in plain English and get a shortlist whose every number is checked against the data.

**Stack:** Next.js 16 · TypeScript · Vercel AI SDK 7 + OpenRouter · zod · deployed on Vercel

## How it works

1. **Stats.** StatsBomb event data becomes 11 per-90 stats per player (passes, progressive passes, key passes, shots, goals, xG, dribbles, tackles, interceptions, pressures). Players are merged across tournaments by StatsBomb player ID.
2. **Similarity.** Stats are z-scored within the player's position group (GK/DEF/MID/ATT), then ranked by cosine similarity. Each match carries the 3 stats that contributed most to its score.
3. **Agent.** An LLM gets two tools (`find_player`, `find_similar`) backed by the code above. It never sees the raw data.
4. **Grounding check.** Every number in the agent's answer must round to a number some tool returned. If one doesn't, the agent gets a list of the failing numbers and one chance to rewrite.

## Run

```bash
npm install
npm run fetch -- 55 282        # Euro 2024 -> data/raw/55-282/
npm run fetch -- 223 282       # Copa America 2024 -> data/raw/223-282/
npm run build:players          # both -> data/players.json (832 players)
npm test                       # 15 tests
npm run similar -- "Valverde"  # CLI, no LLM
npm run agent -- "who plays like Ugarte but creates more chances?"  # needs OPENROUTER_API_KEY in .env
npm run dev                    # http://localhost:3000
```

## Limitations

- **Small samples.** National-team tournaments are 3 to 7 games. The 270-minute cutoff still lets in players with three full matches, so per-90 numbers can swing on one good game.
- **"Alike on" can mean "both low".** Two defensive midfielders score as alike on goals because neither scores. The tags don't yet say high or low.
- **The grounding check covers numbers, not claims.** In testing, the agent added a first name that isn't in the data ("Manuel Gomes") and called a midfielder with 0.29 key passes per 90 a chance creator. Every number was real; the claims weren't. Checking claims is the next piece of work.
- **11 stats can't see context.** They can't tell chances created from the wing from chances created centrally. Positions partly cover that.
- **Rate limits are in memory.** 5 agent questions per visitor per hour and 200 per day, reset whenever the server restarts. Fine for a demo, not for real traffic.
- **No World Cup 2026 yet.** StatsBomb hasn't released it as open data. When it lands: `npm run fetch -- 43 <season id>`.

## Learning exercises

The core code was written as exercises: `EXERCISES.md` (stats), `EXERCISES-2.md` (similarity), `EXERCISES-3.md` (agent tools and grounding).

## Data

Data provided by [StatsBomb open data](https://github.com/statsbomb/open-data). Free to use with attribution to StatsBomb.
