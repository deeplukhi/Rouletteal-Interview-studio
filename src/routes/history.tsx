import { createFileRoute, Link } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { motion } from "motion/react";
import { Search } from "lucide-react";
import { SiteFooter, SiteHeader, PageIntro } from "@/components/SiteHeader";
import { QuestionActions } from "@/components/QuestionActions";
import { useUserData } from "@/hooks/useUserData";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/history")({
  head: () => ({
    meta: [
      { title: "History — Practice Log & Voice Reviews" },
      {
        name: "description",
        content:
          "Revisit every practice run and AI voice explanation: question, time taken, score, language, transcript and feedback.",
      },
      { property: "og:title", content: "History — Practice Log & Voice Reviews" },
      {
        property: "og:description",
        content:
          "Every solved question and recorded explanation, searchable and saved to your account.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: HistoryPage,
});

const TABS = [
  { id: "sessions", label: "Practice log" },
  { id: "voice", label: "Voice explanations" },
] as const;

function HistoryPage() {
  const { signedIn, profile, sessions, recordings } = useUserData();
  const [tab, setTab] = useState<(typeof TABS)[number]["id"]>("sessions");
  const [query, setQuery] = useState("");
  const [openId, setOpenId] = useState<string | null>(null);

  const term = query.trim().toLowerCase();

  const filteredSessions = useMemo(
    () =>
      sessions.filter((s) =>
        [s.question_title, s.difficulty, s.language, s.result]
          .join(" ")
          .toLowerCase()
          .includes(term),
      ),
    [sessions, term],
  );

  const filteredRecordings = useMemo(
    () =>
      recordings.filter((r) =>
        [r.question_title, r.verdict, r.transcript].join(" ").toLowerCase().includes(term),
      ),
    [recordings, term],
  );

  const fmtDate = (iso: string) =>
    new Date(iso).toLocaleString(undefined, {
      day: "numeric",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });

  return (
    <div className="min-h-screen overflow-x-hidden bg-background">
      <SiteHeader profile={profile} />
      <PageIntro
        eyebrow="Chapter 05 · Archive"
        title="Every practice, kept."
        subtitle="Solved questions and voice explanations are saved automatically, so you can revisit how you reasoned on any given day."
      />

      <motion.main
        initial={{ opacity: 0, y: 24 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.7, ease: [0.16, 1, 0.3, 1] }}
        className="mx-auto max-w-6xl px-6 pb-28"
      >
        {!signedIn && (
          <div className="mb-10 rounded-[2rem] border border-border bg-card px-8 py-7 soft-shadow">
            <p className="font-display text-2xl">Sign in to keep your history</p>
            <p className="mt-2 text-muted-foreground">
              Sessions and recordings are stored on your account across devices.
            </p>
            <Link
              to="/auth"
              search={{ mode: "signup" as const }}
              className="mt-5 inline-block rounded-full bg-foreground px-6 py-2.5 text-sm text-background transition-all hover:-translate-y-0.5 hover:bg-primary"
            >
              Create a free account
            </Link>
          </div>
        )}

        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex flex-wrap gap-2">
            {TABS.map((t) => (
              <button
                key={t.id}
                onClick={() => setTab(t.id)}
                className={cn(
                  "rounded-full border border-border px-5 py-2 text-sm transition-all hover:-translate-y-0.5",
                  tab === t.id
                    ? "border-transparent bg-foreground text-background"
                    : "text-muted-foreground hover:border-foreground/30 hover:text-foreground",
                )}
              >
                {t.label}
              </button>
            ))}
          </div>

          <label className="flex min-w-[16rem] flex-1 items-center gap-3 rounded-full border border-border bg-card px-5 py-2.5 sm:max-w-sm">
            <Search className="size-4 shrink-0 text-muted-foreground" />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search history…"
              className="w-full bg-transparent text-sm outline-none placeholder:text-muted-foreground"
            />
          </label>
        </div>

        <div className="mt-8 space-y-4">
          {tab === "sessions" &&
            (filteredSessions.length === 0 ? (
              <Empty text="No practice yet — solve a question on the home page." />
            ) : (
              filteredSessions.map((s) => (
                <article
                  key={s.id}
                  className="rounded-[2rem] border border-border bg-card px-8 py-6 soft-shadow"
                >
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <h2 className="font-display text-xl">{s.question_title ?? s.question_id}</h2>
                    <div className="flex flex-wrap items-center gap-3">
                      <span className="text-xs text-muted-foreground">{fmtDate(s.created_at)}</span>
                      <QuestionActions questionId={s.question_id} />
                    </div>
                  </div>
                  <dl className="mt-4 grid grid-cols-2 gap-4 text-sm sm:grid-cols-5">
                    <Cell label="Difficulty" value={s.difficulty ?? "—"} />
                    <Cell label="Language" value={s.language ?? "—"} />
                    <Cell
                      label="Time"
                      value={`${Math.floor(s.time_seconds / 60)}m ${s.time_seconds % 60}s`}
                    />
                    <Cell
                      label="AI score"
                      value={s.ai_score == null ? "—" : `${Number(s.ai_score).toFixed(1)}/10`}
                    />
                    <Cell label="Result" value={s.result ?? "—"} />
                  </dl>
                  {s.has_recording && (
                    <p className="mt-4 text-xs text-muted-foreground">
                      Includes a voice explanation.
                    </p>
                  )}
                </article>
              ))
            ))}

          {tab === "voice" &&
            (filteredRecordings.length === 0 ? (
              <Empty text="No voice explanations yet — record one before you code." />
            ) : (
              filteredRecordings.map((r) => {
                const open = openId === r.id;
                return (
                  <article
                    key={r.id}
                    className="rounded-[2rem] border border-border bg-card px-8 py-6 soft-shadow"
                  >
                    <div className="flex flex-wrap items-baseline justify-between gap-3">
                      <h2 className="font-display text-xl">
                        {r.question_title ?? r.question_id}
                      </h2>
                      <span className="text-xs text-muted-foreground">{fmtDate(r.created_at)}</span>
                    </div>
                    <div className="mt-2">
                      <QuestionActions questionId={r.question_id} />
                    </div>
                    <dl className="mt-4 grid grid-cols-2 gap-4 text-sm sm:grid-cols-4">
                      <Cell
                        label="Overall"
                        value={r.overall == null ? "—" : `${Number(r.overall).toFixed(1)}/10`}
                      />
                      <Cell
                        label="Correctness"
                        value={
                          r.correctness == null ? "—" : `${Number(r.correctness).toFixed(1)}/10`
                        }
                      />
                      <Cell
                        label="Technical"
                        value={r.technical == null ? "—" : `${Number(r.technical).toFixed(1)}/10`}
                      />
                      <Cell
                        label="Communication"
                        value={
                          r.communication == null
                            ? "—"
                            : `${Number(r.communication).toFixed(1)}/10`
                        }
                      />
                    </dl>
                    {r.verdict && (
                      <p className="mt-4 text-pretty leading-relaxed text-muted-foreground">
                        {r.verdict}
                      </p>
                    )}
                    {r.transcript && (
                      <>
                        <button
                          onClick={() => setOpenId(open ? null : r.id)}
                          className="mt-4 rounded-full border border-border px-5 py-2 text-sm text-muted-foreground transition-colors hover:border-foreground/30 hover:text-foreground"
                        >
                          {open ? "Hide transcript" : "Read transcript"}
                        </button>
                        {open && (
                          <p className="mt-4 whitespace-pre-wrap rounded-3xl bg-secondary/50 p-6 text-sm leading-relaxed">
                            {r.transcript}
                          </p>
                        )}
                      </>
                    )}
                  </article>
                );
              })
            ))}
        </div>
      </motion.main>

      <SiteFooter />
    </div>
  );
}

function Cell({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <dt className="text-[11px] uppercase tracking-[0.18em] text-muted-foreground">{label}</dt>
      <dd className="mt-1 tabular-nums">{value}</dd>
    </div>
  );
}

function Empty({ text }: { text: string }) {
  return (
    <div className="rounded-[2rem] border border-dashed border-border px-8 py-14 text-center text-muted-foreground">
      {text}
    </div>
  );
}
