// The scouting agent, using YOUR Part 3 functions. Plumbing: you don't need to edit this.
// Usage: npm run agent -- "find me a Mac Allister type, but more defensive"
// Needs OPENROUTER_API_KEY in .env. Model: SCOUT_MODEL in .env (default openai/gpt-4o-mini).
import { readFile } from "node:fs/promises";
import { generateText, isStepCount, tool, type ModelMessage } from "ai";
import { createOpenRouter } from "@openrouter/ai-sdk-provider";
import { z } from "zod";
import type { PlayerSeason } from "../lib/stats/aggregate.ts";
import { findSimilar } from "../lib/similarity/similarity.ts";
import { checkGrounding, findPlayer, findSimilarInput } from "../lib/agent/tools.ts";

const question = process.argv.slice(2).join(" ") || "Find me a Mac Allister type midfielder";
const players: PlayerSeason[] = JSON.parse(await readFile("data/players.json", "utf8"));
const model = createOpenRouter()(process.env.SCOUT_MODEL ?? "openai/gpt-4o-mini");

const r = (x: number, d = 2) => Math.round(x * 10 ** d) / 10 ** d;
// What the model sees about a player: small and flat. Full objects waste tokens and invite mistakes.
const summary = (p: PlayerSeason) => ({
  name: p.name,
  country: p.country,
  position: p.positions[0],
  minutes: p.minutes,
  per90: Object.fromEntries(Object.entries(p.per90).map(([k, v]) => [k, r(v)])),
});

const tools = {
  find_player: tool({
    description: "Look up one player's per-90 stats by name. Use it to describe a player.",
    inputSchema: z.object({ name: z.string().min(1).describe("Player name, e.g. 'Mac Allister'") }),
    execute: async ({ name }) => {
      const p = findPlayer(name, players);
      return p ? summary(p) : { error: `No player matching "${name}"` };
    },
  }),
  find_similar: tool({
    description:
      "Rank the players whose playing style is most like a given player (same position group). " +
      "score: cosine similarity, 1 = identical style. reasons: the stats that drove the score.",
    inputSchema: findSimilarInput,
    execute: async ({ player, k, minMinutes }) => {
      const target = findPlayer(player, players);
      if (!target) return { error: `No player matching "${player}"` };
      return {
        target: summary(target),
        matches: findSimilar(target, players, k, minMinutes).map((m) => ({
          ...summary(m.player),
          score: r(m.score),
          reasons: m.reasons.map((x) => ({ stat: x.feature, contribution: r(x.contribution) })),
        })),
      };
    },
  }),
};

const system = `You are a football scout. Data: StatsBomb open data from international tournaments.
Answer with a short shortlist and a 1-2 sentence scouting note per player.
Use the tools for every fact. Never state a number that is not in a tool result. No outside knowledge about clubs, transfers or ages.`;

// Numbers that are fine without a tool result: ranks, "per 90", tournament years.
const facts: number[] = [90, 2022, 2024, ...Array.from({ length: 21 }, (_, i) => i)];
const collectNumbers = (x: unknown): number[] =>
  typeof x === "number" ? [x] : x && typeof x === "object" ? Object.values(x).flatMap(collectNumbers) : [];

const messages: ModelMessage[] = [{ role: "user", content: question }];
for (let attempt = 1; attempt <= 2; attempt++) {
  const result = await generateText({ model, system, tools, messages, stopWhen: isStepCount(6) });
  messages.push(...result.response.messages);
  for (const step of result.steps) {
    for (const call of step.toolResults) {
      console.log(`  [tool] ${call.toolName}(${JSON.stringify(call.input)})`);
      facts.push(...collectNumbers(call.output));
    }
  }
  console.log(`\n${result.text}\n`);

  // Ground check: the model may only repeat numbers the tools gave it.
  const unsupported = checkGrounding(result.text, facts);
  if (unsupported.length === 0) {
    console.log("grounding: OK, every number traces to a tool result");
    break;
  }
  console.log(`grounding: ${unsupported.length} unsupported number(s): ${unsupported.join(", ")}`);
  if (attempt === 2) break;
  console.log("asking the model to repair...\n");
  messages.push({
    role: "user",
    content: `These numbers are not in any tool result: ${unsupported.join(", ")}. Rewrite the answer using only numbers from tool results, or drop them.`,
  });
}
