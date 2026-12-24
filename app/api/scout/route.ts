// POST /api/scout { question } -> the agent. Costs money per call, so it is capped.
import { players } from "@/lib/players.ts";
import { runAgent } from "@/lib/agent/run.ts";

export const maxDuration = 60;

// ponytail: in-memory limits reset when Vercel starts a new instance. Upgrade to Upstash/KV if abused.
const PER_IP_PER_HOUR = 5;
const PER_DAY = 200;
const hits = new Map<string, number[]>();
let day = new Date().toDateString();
let todayCount = 0;

function limited(ip: string): string | null {
  const now = Date.now();
  if (new Date().toDateString() !== day) {
    day = new Date().toDateString();
    todayCount = 0;
  }
  if (todayCount >= PER_DAY) return "The scout is done for today. Try again tomorrow.";
  const recent = (hits.get(ip) ?? []).filter((t) => now - t < 3_600_000);
  if (recent.length >= PER_IP_PER_HOUR) return "That's 5 questions this hour. Try again later.";
  hits.set(ip, [...recent, now]);
  todayCount++;
  return null;
}

export async function POST(request: Request) {
  const body = await request.json().catch(() => ({}));
  const question = typeof body.question === "string" ? body.question.trim() : "";
  if (question.length < 3 || question.length > 300) {
    return Response.json({ error: "Ask a question between 3 and 300 characters." }, { status: 400 });
  }
  if (!process.env.OPENROUTER_API_KEY) {
    return Response.json({ error: "The AI scout is offline right now. Players like still works." }, { status: 503 });
  }
  const ip = request.headers.get("x-forwarded-for")?.split(",")[0].trim() ?? "local";
  const blocked = limited(ip);
  if (blocked) return Response.json({ error: blocked }, { status: 429 });
  try {
    return Response.json(await runAgent(question, players));
  } catch (e) {
    console.error(e);
    return Response.json({ error: "The scout hit an error. Try again." }, { status: 502 });
  }
}
