import { useMemo, useState } from "react";
import { motion, AnimatePresence } from "motion/react";
import { cn } from "@/lib/utils";

export interface HeatSolved {
  date: string;
  title: string;
  difficulty: string | null;
}

export interface HeatSession {
  date: string;
  title: string;
  timeSeconds: number;
  result: string | null;
  score: number | null;
}

const WEEKS = 27;
const DAY = 86_400_000;
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

const key = (d: Date) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;

/** GitHub / LeetCode style contribution grid with hover detail and a click-through day history. */
export function ContributionHeatmap({
  solved,
  sessions,
}: {
  solved: HeatSolved[];
  sessions: HeatSession[];
}) {
  const [hover, setHover] = useState<string | null>(null);
  const [active, setActive] = useState<string | null>(null);

  const bySolved = useMemo(() => {
    const map = new Map<string, HeatSolved[]>();
    solved.forEach((s) => map.set(s.date, [...(map.get(s.date) ?? []), s]));
    return map;
  }, [solved]);

  const bySession = useMemo(() => {
    const map = new Map<string, HeatSession[]>();
    sessions.forEach((s) => map.set(s.date, [...(map.get(s.date) ?? []), s]));
    return map;
  }, [sessions]);

  const weeks = useMemo(() => {
    const today = new Date();
    today.setHours(12, 0, 0, 0);
    // Anchor the last column to the current week (Sunday start).
    const end = new Date(today.getTime() + (6 - today.getDay()) * DAY);
    const start = new Date(end.getTime() - (WEEKS * 7 - 1) * DAY);
    const cols: { date: Date; k: string; future: boolean }[][] = [];
    for (let w = 0; w < WEEKS; w++) {
      const col: { date: Date; k: string; future: boolean }[] = [];
      for (let d = 0; d < 7; d++) {
        const date = new Date(start.getTime() + (w * 7 + d) * DAY);
        col.push({ date, k: key(date), future: date.getTime() > today.getTime() });
      }
      cols.push(col);
    }
    return cols;
  }, []);

  const countFor = (k: string) =>
    (bySolved.get(k)?.length ?? 0) + (bySession.get(k)?.length ?? 0);

  const level = (n: number) => (n === 0 ? 0 : n <= 1 ? 1 : n <= 3 ? 2 : n <= 6 ? 3 : 4);

  const tone = (l: number) =>
    cn(
      l === 0 && "bg-secondary",
      l === 1 && "bg-primary/25",
      l === 2 && "bg-primary/45",
      l === 3 && "bg-primary/70",
      l === 4 && "bg-primary",
    );

  const monthLabels = weeks.map((col, i) => {
    const first = col[0]!.date;
    const prev = i > 0 ? weeks[i - 1]![0]!.date : null;
    return !prev || prev.getMonth() !== first.getMonth() ? MONTHS[first.getMonth()]! : "";
  });

  const activeSolved = active ? (bySolved.get(active) ?? []) : [];
  const activeSessions = active ? (bySession.get(active) ?? []) : [];

  const pretty = (k: string) =>
    new Date(`${k}T12:00:00`).toLocaleDateString(undefined, {
      weekday: "long",
      day: "numeric",
      month: "long",
      year: "numeric",
    });

  return (
    <div>
      <div className="relative overflow-x-auto pb-2">
        <div className="inline-block min-w-full">
          <div className="mb-1.5 flex gap-[3px] pl-8">
            {monthLabels.map((label, i) => (
              <span
                key={i}
                className="w-[13px] shrink-0 text-[10px] uppercase tracking-[0.12em] text-muted-foreground"
              >
                {label}
              </span>
            ))}
          </div>

          <div className="flex gap-[3px]">
            <div className="mr-1 flex w-7 shrink-0 flex-col gap-[3px] text-[10px] text-muted-foreground">
              {["", "Mon", "", "Wed", "", "Fri", ""].map((d, i) => (
                <span key={i} className="h-[13px] leading-[13px]">
                  {d}
                </span>
              ))}
            </div>

            {weeks.map((col, ci) => (
              <div key={ci} className="flex shrink-0 flex-col gap-[3px]">
                {col.map((cell) => {
                  const n = cell.future ? 0 : countFor(cell.k);
                  const isActive = active === cell.k;
                  return (
                    <button
                      key={cell.k}
                      type="button"
                      disabled={cell.future}
                      onMouseEnter={() => setHover(cell.k)}
                      onMouseLeave={() => setHover((h) => (h === cell.k ? null : h))}
                      onClick={() => setActive((a) => (a === cell.k ? null : cell.k))}
                      className={cn(
                        "size-[13px] rounded-[3px] transition-all duration-200",
                        cell.future ? "bg-transparent" : tone(level(n)),
                        !cell.future && "hover:scale-125 hover:ring-2 hover:ring-foreground/20",
                        isActive && "ring-2 ring-foreground",
                      )}
                      aria-label={`${cell.k}: ${n} entries`}
                    />
                  );
                })}
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="mt-4 flex flex-wrap items-center justify-between gap-4">
        <p className="min-h-[1.25rem] text-xs text-muted-foreground">
          {hover
            ? `${(bySolved.get(hover)?.length ?? 0)} solved · ${(bySession.get(hover)?.length ?? 0)} practised — ${pretty(hover)}`
            : "Hover a day for detail, click to open that day's history."}
        </p>
        <div className="flex items-center gap-1.5 text-[11px] uppercase tracking-[0.18em] text-muted-foreground">
          Less
          {[0, 1, 2, 3, 4].map((l) => (
            <span key={l} className={cn("size-2.5 rounded-[3px]", tone(l))} />
          ))}
          More
        </div>
      </div>

      <AnimatePresence initial={false}>
        {active && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
            className="overflow-hidden"
          >
            <div className="mt-6 rounded-3xl border border-border bg-secondary/40 p-6">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <p className="eyebrow">Day history</p>
                  <p className="mt-2 font-display text-xl">{pretty(active)}</p>
                </div>
                <button
                  onClick={() => setActive(null)}
                  className="rounded-full border border-border px-4 py-1.5 text-xs text-muted-foreground transition-colors hover:border-foreground/30 hover:text-foreground"
                >
                  Close
                </button>
              </div>

              {activeSolved.length === 0 && activeSessions.length === 0 ? (
                <p className="mt-5 text-sm text-muted-foreground">
                  Nothing practised on this day.
                </p>
              ) : (
                <div className="mt-5 space-y-4 text-sm">
                  {activeSolved.length > 0 && (
                    <div>
                      <p className="eyebrow">Solved</p>
                      <ul className="mt-3 space-y-2">
                        {activeSolved.map((s, i) => (
                          <li key={i} className="flex items-baseline justify-between gap-4">
                            <span className="truncate">{s.title}</span>
                            <span className="shrink-0 text-xs text-muted-foreground">
                              {s.difficulty ?? "—"}
                            </span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                  {activeSessions.length > 0 && (
                    <div>
                      <p className="eyebrow">Practice activity</p>
                      <ul className="mt-3 space-y-2">
                        {activeSessions.map((s, i) => (
                          <li key={i} className="flex items-baseline justify-between gap-4">
                            <span className="truncate">{s.title}</span>
                            <span className="shrink-0 font-mono text-xs tabular-nums text-muted-foreground">
                              {Math.floor(s.timeSeconds / 60)}m
                              {s.score != null ? ` · ${s.score.toFixed(1)}/10` : ""}
                            </span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
