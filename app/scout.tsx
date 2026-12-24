"use client";
import { useState, type FormEvent, type ReactNode } from "react";

type Summary = { name: string; country: string; position: string; minutes: number; per90: Record<string, number> };
type Reason = { feature: string; contribution: number };
type SimilarResult = { target: Summary; matches: (Summary & { score: number; reasons: Reason[] })[] };
type AgentResult = { text: string; toolCalls: { tool: string; input: unknown }[]; unsupported: string[]; attempts: number };

const LABELS: Record<string, string> = {
  passes: "passing volume",
  passesCompleted: "completed passes",
  progressivePasses: "progressive passes",
  keyPasses: "chance creation",
  shots: "shooting",
  goals: "goals",
  xg: "xG",
  dribblesCompleted: "dribbling",
  tackles: "tackling",
  interceptions: "interceptions",
  pressures: "pressing",
};

const EXAMPLES = [
  "Find me a Mac Allister type midfielder",
  "Who plays like Ugarte but creates more chances?",
  "Which defenders are most like Lisandro Martínez?",
];

// StatsBomb's longest country name breaks the table on phones.
const country = (c: string) => c.replace(" (Bolivarian Republic)", "");

// Turns **bold** into <strong>, keeps everything else as text.
const bold = (line: string): ReactNode[] =>
  line.split(/\*\*(.+?)\*\*/g).map((part, i) => (i % 2 ? <strong key={i} className="font-semibold">{part}</strong> : part));

const button = "rounded bg-accent px-4 py-2 font-medium text-accent-ink hover:opacity-90 disabled:opacity-50";
const field = "rounded border border-line bg-surface px-3 py-2 outline-none focus:border-foreground";

function SectionTitle({ n, title, children }: { n: string; title: string; children: ReactNode }) {
  return (
    <div className="mb-4">
      <h2 className="flex items-baseline gap-3 text-lg font-semibold">
        <span className="font-mono text-sm text-muted">{n}</span>
        {title}
      </h2>
      <p className="mt-1 text-sm text-muted">{children}</p>
    </div>
  );
}

export function Scout({ names }: { names: string[] }) {
  const [player, setPlayer] = useState("");
  const [similar, setSimilar] = useState<SimilarResult | null>(null);
  const [similarError, setSimilarError] = useState("");
  const [similarLoading, setSimilarLoading] = useState(false);

  const [question, setQuestion] = useState("");
  const [answer, setAnswer] = useState<AgentResult | null>(null);
  const [askError, setAskError] = useState("");
  const [asking, setAsking] = useState(false);

  async function findLike(e: FormEvent) {
    e.preventDefault();
    if (!player.trim()) return;
    setSimilarLoading(true);
    setSimilarError("");
    try {
      const res = await fetch(`/api/similar?player=${encodeURIComponent(player)}&k=10`);
      const data = await res.json();
      if (!res.ok) {
        setSimilar(null);
        setSimilarError(data.error ?? "Something went wrong.");
      } else setSimilar(data);
    } catch {
      setSimilarError("Couldn't reach the server. Check your connection.");
    }
    setSimilarLoading(false);
  }

  async function ask(q: string) {
    if (q.trim().length < 3) return;
    setQuestion(q);
    setAsking(true);
    setAskError("");
    setAnswer(null);
    try {
      const res = await fetch("/api/scout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ question: q }),
      });
      const data = await res.json();
      if (!res.ok) setAskError(data.error ?? "Something went wrong.");
      else setAnswer(data);
    } catch {
      setAskError("Couldn't reach the scout. Check your connection.");
    }
    setAsking(false);
  }

  return (
    <div className="flex flex-col gap-16">
      <section>
        <SectionTitle n="01" title="Players like">
          Pick a player. Get the 10 closest playing styles.
        </SectionTitle>
        <form onSubmit={findLike} className="flex gap-2">
          <input
            list="player-names"
            value={player}
            onChange={(e) => setPlayer(e.target.value)}
            placeholder="Mac Allister"
            aria-label="Player name"
            className={`${field} min-w-0 flex-1`}
          />
          <datalist id="player-names">
            {names.map((n) => (
              <option key={n} value={n} />
            ))}
          </datalist>
          <button disabled={similarLoading} className={button}>
            {similarLoading ? "Searching" : "Find"}
          </button>
        </form>
        {similarError && <p className="mt-3 text-sm text-danger">{similarError}</p>}
        {!similar && !similarError && (
          <p className="mt-3 font-mono text-xs text-muted">Try Mac Allister, Bellingham, Valverde or Yamal.</p>
        )}
        {similar && (
          <div className="mt-6">
            <p className="font-mono text-xs text-muted">
              REFERENCE · {similar.target.name.toUpperCase()} · {country(similar.target.country)} · {similar.target.position} ·{" "}
              {similar.target.minutes} MIN
            </p>
            <table className="mt-2 w-full border-collapse text-sm">
              <thead className="hidden sm:table-header-group">
                <tr className="border-b-2 border-foreground text-left font-mono text-xs text-muted">
                  <th className="w-8 py-2 font-normal">#</th>
                  <th className="py-2 font-normal">PLAYER</th>
                  <th className="py-2 font-normal">ALIKE ON</th>
                  <th className="w-24 py-2 text-right font-normal">SCORE</th>
                </tr>
              </thead>
              <tbody>
                {similar.matches.map((m, i) => (
                  <tr key={m.name} className="flex flex-wrap items-center gap-x-3 border-b border-line py-3 sm:table-row">
                    <td className="font-mono text-xs text-muted sm:py-3">{String(i + 1).padStart(2, "0")}</td>
                    <td className="min-w-0 flex-1 sm:py-3">
                      <p className="font-medium">{m.name}</p>
                      <p className="text-xs text-muted">
                        {country(m.country)} · {m.position} · <span className="font-mono">{m.minutes}</span> min
                      </p>
                    </td>
                    <td className="order-last w-full pt-2 sm:order-none sm:w-auto sm:py-3 sm:pt-3">
                      <div className="flex flex-wrap gap-1">
                        {m.reasons.map((r) => (
                          <span key={r.feature} className="rounded bg-chip px-2 py-1 text-xs">
                            {LABELS[r.feature] ?? r.feature}
                          </span>
                        ))}
                      </div>
                    </td>
                    <td className="sm:py-3">
                      <div className="flex items-center justify-end gap-2">
                        <div className="hidden h-1 w-12 bg-line sm:block">
                          <div className="h-1 bg-accent" style={{ width: `${Math.max(0, m.score) * 100}%` }} />
                        </div>
                        <span className="font-mono text-sm font-medium">{m.score.toFixed(2)}</span>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            <p className="mt-3 text-xs text-muted">
              Score: cosine similarity of z-scored per-90 stats, 1.00 = identical style. &quot;Alike on&quot; lists the
              stats that pulled each pair closest. Being alike can mean both high or both low, so two defensive
              midfielders can be &quot;alike on goals&quot; because neither scores.
            </p>
          </div>
        )}
      </section>

      <section>
        <SectionTitle n="02" title="Ask the scout">
          An AI agent answers from the same data. Every number in its answer is checked against what the data returned.
        </SectionTitle>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            ask(question);
          }}
          className="flex flex-col gap-2"
        >
          <textarea
            value={question}
            onChange={(e) => setQuestion(e.target.value)}
            maxLength={300}
            rows={2}
            placeholder="Who plays like Ugarte but creates more chances?"
            aria-label="Question for the scout"
            className={field}
          />
          <div className="flex flex-wrap items-center gap-2">
            <button disabled={asking} className={button}>
              {asking ? "Scouting, up to 30s" : "Ask"}
            </button>
            {EXAMPLES.map((ex) => (
              <button
                key={ex}
                type="button"
                onClick={() => ask(ex)}
                disabled={asking}
                className="rounded border border-line px-3 py-1 text-xs text-muted hover:border-foreground hover:text-foreground disabled:opacity-50"
              >
                {ex}
              </button>
            ))}
          </div>
        </form>
        {askError && <p className="mt-3 text-sm text-danger">{askError}</p>}
        {answer && (
          <div className="mt-6 border-l-2 border-foreground pl-4">
            <div className="flex flex-col gap-2 leading-relaxed">
              {answer.text.split("\n").filter(Boolean).map((line, i) => (
                <p key={i}>{bold(line)}</p>
              ))}
            </div>
            <p className={`mt-4 font-mono text-xs ${answer.unsupported.length ? "text-danger" : "text-accent"}`}>
              {answer.unsupported.length
                ? `CHECK FAILED · ${answer.unsupported.join(", ")} not in the data. Treat those numbers with caution.`
                : `CHECKED · every number traces to the data${answer.attempts > 1 ? " (after one correction)" : ""}`}
            </p>
            <p className="mt-1 text-xs text-muted">The check covers numbers, not wording. Names and judgements can still be wrong.</p>
            {answer.toolCalls.length > 0 && (
              <details className="mt-3 text-xs text-muted">
                <summary className="cursor-pointer hover:text-foreground">
                  How it answered: {answer.toolCalls.length} tool call{answer.toolCalls.length > 1 ? "s" : ""}
                </summary>
                <ul className="mt-2 flex flex-col gap-1 font-mono">
                  {answer.toolCalls.map((c, i) => (
                    <li key={i} className="break-all">
                      {c.tool}({JSON.stringify(c.input)})
                    </li>
                  ))}
                </ul>
              </details>
            )}
          </div>
        )}
      </section>
    </div>
  );
}
