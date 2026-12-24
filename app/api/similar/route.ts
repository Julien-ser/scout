// GET /api/similar?player=Mac%20Allister&k=10 -> your findSimilar, no LLM involved.
import { players } from "@/lib/players.ts";
import { findPlayer } from "@/lib/agent/tools.ts";
import { findSimilar } from "@/lib/similarity/similarity.ts";
import { summary } from "@/lib/agent/run.ts";

export async function GET(request: Request) {
  const params = new URL(request.url).searchParams;
  const query = (params.get("player") ?? "").slice(0, 80);
  const k = Math.min(Math.max(Number(params.get("k")) || 10, 1), 20);
  const target = findPlayer(query, players);
  if (!target) return Response.json({ error: `No player matching "${query}"` }, { status: 404 });
  return Response.json({
    target: summary(target),
    matches: findSimilar(target, players, k).map((m) => ({ ...summary(m.player), score: m.score, reasons: m.reasons })),
  });
}
