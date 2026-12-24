// The scouting agent: tools + system prompt + ground-check-and-repair loop.
// Shared by scripts/agent.ts (CLI) and app/api/scout/route.ts (website).
import { generateText, isStepCount, tool, type ModelMessage } from "ai";
import { createOpenRouter } from "@openrouter/ai-sdk-provider";
import { z } from "zod";
import type { PlayerSeason } from "../stats/aggregate.ts";
import { findSimilar } from "../similarity/similarity.ts";
import { checkGrounding, findPlayer, findSimilarInput } from "./tools.ts";

export type AgentRun = {
  text: string;
  toolCalls: { tool: string; input: unknown }[];
  unsupported: string[]; // numbers in the final answer no tool result supports ([] = grounded)
  attempts: number;
};

const r = (x: number, d = 2) => Math.round(x * 10 ** d) / 10 ** d;

// What the model sees about a player: small and flat. Full objects waste tokens and invite mistakes.
export const summary = (p: PlayerSeason) => ({
  name: p.name,
  country: p.country,
  position: p.positions[0],
  minutes: p.minutes,
  per90: Object.fromEntries(Object.entries(p.per90).map(([k, v]) => [k, r(v)])),
});

const SYSTEM = `You are a football scout. Data: StatsBomb open data from international tournaments.
Answer with a short shortlist and a 1-2 sentence scouting note per player.
For similarity questions, explain each match using its "reasons" (the stats that drove the score).
Use the tools for every fact. Never state a number that is not in a tool result. No outside knowledge about clubs, transfers or ages.`;

// Numbers that are fine without a tool result: ranks, "per 90", tournament years.
const BASE_FACTS = [90, 2022, 2024, ...Array.from({ length: 21 }, (_, i) => i)];
const collectNumbers = (x: unknown): number[] =>
  typeof x === "number" ? [x] : x && typeof x === "object" ? Object.values(x).flatMap(collectNumbers) : [];

export async function runAgent(question: string, players: PlayerSeason[], modelId?: string): Promise<AgentRun> {
  const model = createOpenRouter()(modelId ?? process.env.SCOUT_MODEL ?? "openai/gpt-4o-mini");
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

  const facts = [...BASE_FACTS];
  const toolCalls: AgentRun["toolCalls"] = [];
  const messages: ModelMessage[] = [{ role: "user", content: question }];
  let text = "";
  let unsupported: string[] = [];
  let attempts = 0;

  while (attempts < 2) {
    attempts++;
    const result = await generateText({ model, system: SYSTEM, tools, messages, stopWhen: isStepCount(6) });
    messages.push(...result.response.messages);
    for (const step of result.steps) {
      for (const call of step.toolResults) {
        toolCalls.push({ tool: call.toolName, input: call.input });
        facts.push(...collectNumbers(call.output));
      }
    }
    text = result.text;
    unsupported = checkGrounding(text, facts);
    if (unsupported.length === 0) break;
    // Work order, not "try harder": name the exact numbers that failed.
    messages.push({
      role: "user",
      content: `These numbers are not in any tool result: ${unsupported.join(", ")}. Rewrite the answer using only numbers from tool results, or drop them.`,
    });
  }
  return { text, toolCalls, unsupported, attempts };
}
