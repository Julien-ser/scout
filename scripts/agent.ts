// The scouting agent from the command line. The agent itself lives in lib/agent/run.ts.
// Usage: npm run agent -- "find me a Mac Allister type, but more defensive"
// Needs OPENROUTER_API_KEY in .env. Model: SCOUT_MODEL in .env (default openai/gpt-4o-mini).
import { readFile } from "node:fs/promises";
import type { PlayerSeason } from "../lib/stats/aggregate.ts";
import { runAgent } from "../lib/agent/run.ts";

const question = process.argv.slice(2).join(" ") || "Find me a Mac Allister type midfielder";
const players: PlayerSeason[] = JSON.parse(await readFile("data/players.json", "utf8"));

const run = await runAgent(question, players);
for (const c of run.toolCalls) console.log(`  [tool] ${c.tool}(${JSON.stringify(c.input)})`);
console.log(`\n${run.text}\n`);
console.log(
  run.unsupported.length === 0
    ? `grounding: OK after ${run.attempts} attempt(s), every number traces to a tool result`
    : `grounding: FAILED after ${run.attempts} attempts, unsupported: ${run.unsupported.join(", ")}`,
);
