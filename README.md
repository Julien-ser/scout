# Scout

AI football scouting agent in TypeScript. Ask "find me a Mac Allister-type midfielder", get a ranked shortlist with stats and a scouting report.

**Stack:** Next.js 16 · TypeScript · (later) Vercel AI SDK · deployed on Vercel

## Run

```bash
npm install
npm run fetch          # StatsBomb World Cup 2022 -> data/raw/
npm test               # stats exercises (see EXERCISES.md)
npm run build:players  # -> data/players.json
npm run dev            # http://localhost:3000
```

## Data

Data provided by [StatsBomb open data](https://github.com/statsbomb/open-data). Free to use with attribution to StatsBomb.
