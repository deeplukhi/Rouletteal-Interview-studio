import { useMemo } from "react";
import { Flame, Target, TrendingUp, Trophy } from "lucide-react";
import { QUESTIONS, TOPICS, type Question } from "@/data/questions";
import type { VoiceFeedback } from "@/lib/interview.functions";
import { cn } from "@/lib/utils";

interface Props {
  solvedIds: string[];
  bookmarkedIds: string[];
  feedbackHistory: VoiceFeedback[];
  dailyGoal: number;
}

const HEATMAP_WEEKS = 18;

export function ProgressDashboard({ solvedIds, bookmarkedIds, feedbackHistory, dailyGoal }: Props) {
  const solvedToday = solvedIds.length;
  const communication =
    feedbackHistory.length > 0
      ? feedbackHistory.reduce((sum, f) => sum + f.communication, 0) / feedbackHistory.length
      : 0;
  const overall =
    feedbackHistory.length > 0
      ? feedbackHistory.reduce((sum, f) => sum + f.overall, 0) / feedbackHistory.length
      : 0;

  const readiness = Math.min(
    100,
    Math.round((solvedIds.length / QUESTIONS.length) * 60 + overall * 4),
  );

  const topicRows = useMemo(() => {
    const solved = new Set(solvedIds);
    return TOPICS.slice(0, 8)
      .map((topic) => {
        const total = QUESTIONS.filter((q: Question) => q.topics.includes(topic)).length;
        const done = QUESTIONS.filter(
          (q: Question) => q.topics.includes(topic) && solved.has(q.id),
        ).length;
        return { topic, total, done };
      })
      .filter((row) => row.total > 0);
  }, [solvedIds]);

  const heatmap = useMemo(() => {
    // Deterministic pseudo-activity for past weeks, live count for today.
    const cells: number[] = [];
    for (let i = 0; i < HEATMAP_WEEKS * 7; i++) {
      const seed = (i * 9301 + 49297) % 233280;
      const value = seed / 233280;
      cells.push(value > 0.62 ? Math.ceil(value * 4) : value > 0.4 ? 1 : 0);
    }
    cells[cells.length - 1] = Math.min(4, solvedToday);
    return cells;
  }, [solvedToday]);

  return (
    <div className="space-y-6">
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Stat
          icon={<Target className="size-4" />}
          label="Daily goal"
          value={`${Math.min(solvedToday, dailyGoal)}/${dailyGoal}`}
          hint="questions today"
          progress={(Math.min(solvedToday, dailyGoal) / dailyGoal) * 100}
        />
        <Stat
          icon={<Flame className="size-4" />}
          label="Streak"
          value={`${solvedToday > 0 ? 12 : 11}`}
          hint="days in a row"
          progress={70}
        />
        <Stat
          icon={<TrendingUp className="size-4" />}
          label="Communication"
          value={communication ? communication.toFixed(1) : "—"}
          hint="avg AI score"
          progress={communication * 10}
        />
        <Stat
          icon={<Trophy className="size-4" />}
          label="Readiness"
          value={`${readiness}%`}
          hint="interview ready"
          progress={readiness}
        />
      </div>

      <div className="grid gap-6 lg:grid-cols-[1.2fr_1fr]">
        <div className="glass rounded-3xl p-6">
          <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-muted-foreground">
            Activity heatmap
          </p>
          <div className="mt-5 grid grid-flow-col grid-rows-7 gap-1 overflow-x-auto">
            {heatmap.map((level, i) => (
              <div
                key={i}
                className={cn(
                  "size-3 rounded-[3px]",
                  level === 0 && "bg-white/[0.06]",
                  level === 1 && "bg-primary/25",
                  level === 2 && "bg-primary/45",
                  level === 3 && "bg-primary/70",
                  level >= 4 && "bg-primary",
                )}
              />
            ))}
          </div>
          <div className="mt-4 flex items-center gap-2 font-mono text-[10px] text-muted-foreground">
            Less
            {[0, 1, 2, 3, 4].map((l) => (
              <span
                key={l}
                className={cn(
                  "size-2.5 rounded-[2px]",
                  l === 0 && "bg-white/[0.06]",
                  l === 1 && "bg-primary/25",
                  l === 2 && "bg-primary/45",
                  l === 3 && "bg-primary/70",
                  l === 4 && "bg-primary",
                )}
              />
            ))}
            More
          </div>
        </div>

        <div className="glass rounded-3xl p-6">
          <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-muted-foreground">
            Topic progress
          </p>
          <div className="mt-5 space-y-3">
            {topicRows.map((row) => (
              <div key={row.topic}>
                <div className="flex items-center justify-between text-xs">
                  <span className="text-foreground/80">{row.topic}</span>
                  <span className="font-mono tabular-nums text-muted-foreground">
                    {row.done}/{row.total}
                  </span>
                </div>
                <div className="mt-1.5 h-1 rounded-full bg-white/[0.08]">
                  <div
                    className="h-full rounded-full bg-aurora transition-all duration-700"
                    style={{ width: `${(row.done / row.total) * 100}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
          <p className="mt-5 border-t border-border pt-4 font-mono text-[10px] text-muted-foreground">
            {solvedIds.length} solved · {bookmarkedIds.length} bookmarked · {feedbackHistory.length}{" "}
            voice reviews
          </p>
        </div>
      </div>
    </div>
  );
}

function Stat({
  icon,
  label,
  value,
  hint,
  progress,
}: {
  icon: React.ReactNode;
  label: string;
  value: string;
  hint: string;
  progress: number;
}) {
  return (
    <div className="glass rounded-3xl p-5">
      <p className="flex items-center gap-2 font-mono text-[10px] uppercase tracking-[0.2em] text-muted-foreground">
        {icon}
        {label}
      </p>
      <p className="mt-3 text-3xl font-semibold tabular-nums tracking-tight">{value}</p>
      <p className="mt-1 text-xs text-muted-foreground">{hint}</p>
      <div className="mt-4 h-1 rounded-full bg-white/[0.08]">
        <div
          className="h-full rounded-full bg-aurora transition-all duration-700"
          style={{ width: `${Math.max(0, Math.min(100, progress))}%` }}
        />
      </div>
    </div>
  );
}
