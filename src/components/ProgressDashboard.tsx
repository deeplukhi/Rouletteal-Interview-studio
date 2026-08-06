import { useMemo } from "react";
import { Flame, Target, TrendingUp, Trophy } from "lucide-react";
import { QUESTIONS, TOPICS, type Question } from "@/data/questions";
import {
  ContributionHeatmap,
  type HeatSession,
  type HeatSolved,
} from "@/components/ContributionHeatmap";
import type { VoiceFeedback } from "@/lib/interview.functions";
import type { ActivityRow, Profile } from "@/lib/userData";
import { effectiveStreak } from "@/lib/userData";
import { cn } from "@/lib/utils";

interface Props {
  solvedIds: string[];
  bookmarkedIds: string[];
  feedbackHistory: VoiceFeedback[];
  dailyGoal: number;
  profile?: Profile | null;
  activity?: ActivityRow[];
  notesCount?: number;
  recordingsCount?: number;
  solvedDates?: string[];
  heatSolved?: HeatSolved[];
  heatSessions?: HeatSession[];
}

export function ProgressDashboard({
  solvedIds,
  bookmarkedIds,
  feedbackHistory,
  dailyGoal,
  profile = null,
  activity = [],
  notesCount = 0,
  recordingsCount = 0,
  solvedDates = [],
  heatSolved = [],
  heatSessions = [],
}: Props) {

  const todayKey = new Date().toISOString().slice(0, 10);
  const solvedToday = solvedDates.filter((d) => d === todayKey).length || (solvedIds.length ? 0 : 0);
  const streak = effectiveStreak(profile);
  const longest = profile?.longest_streak ?? 0;
  const totalSolved = profile?.total_solved ?? solvedIds.length;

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
    Math.round((totalSolved / QUESTIONS.length) * 60 + overall * 4),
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

  // Real activity heatmap: one cell per day, counting questions solved that day.
  const heatmap = useMemo(() => {
    const counts = new Map<string, number>();
    solvedDates.forEach((d) => counts.set(d, (counts.get(d) ?? 0) + 1));
    const cells: { key: string; level: number }[] = [];
    const total = HEATMAP_WEEKS * 7;
    const start = Date.now() - (total - 1) * DAY;
    for (let i = 0; i < total; i++) {
      const key = new Date(start + i * DAY).toISOString().slice(0, 10);
      cells.push({ key, level: Math.min(4, counts.get(key) ?? 0) });
    }
    return cells;
  }, [solvedDates]);

  const cellTone = (level: number) =>
    cn(
      level === 0 && "bg-secondary",
      level === 1 && "bg-primary/20",
      level === 2 && "bg-primary/40",
      level === 3 && "bg-primary/65",
      level >= 4 && "bg-primary",
    );

  return (
    <div className="space-y-8">
      <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
        <Stat
          icon={<Target className="size-4" />}
          label="Daily goal"
          value={`${Math.min(solvedToday, dailyGoal)}/${dailyGoal}`}
          hint="questions today"
          progress={(Math.min(solvedToday, dailyGoal) / dailyGoal) * 100}
        />
        <Stat
          icon={<Flame className="size-4" />}
          label="Current streak"
          value={`${streak}`}
          hint={`longest ${longest} day${longest === 1 ? "" : "s"}`}
          progress={longest > 0 ? (streak / Math.max(longest, 1)) * 100 : 0}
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
        <div className="rounded-[2rem] border border-border bg-card p-8 soft-shadow">
          <p className="eyebrow">Activity</p>
          <div className="mt-6 grid grid-flow-col grid-rows-7 gap-1.5 overflow-x-auto">
            {heatmap.map((cell) => (
              <div
                key={cell.key}
                title={`${cell.key} · ${cell.level} solved`}
                className={cn("size-3 rounded-[4px]", cellTone(cell.level))}
              />
            ))}
          </div>
          <div className="mt-6 flex items-center gap-2 text-[11px] uppercase tracking-[0.18em] text-muted-foreground">
            Less
            {[0, 1, 2, 3, 4].map((l) => (
              <span key={l} className={cn("size-2.5 rounded-[3px]", cellTone(l))} />
            ))}
            More
          </div>

          <div className="mt-8 border-t border-border pt-6">
            <p className="eyebrow">Recent activity</p>
            <ul className="mt-4 space-y-3 text-sm">
              {activity.length === 0 && (
                <li className="text-muted-foreground">
                  Nothing yet — solve a question or record an explanation.
                </li>
              )}
              {activity.map((row) => (
                <li key={row.id} className="flex items-baseline justify-between gap-4">
                  <span className="truncate">
                    <span className="text-muted-foreground">
                      {row.kind === "recording" ? "Recorded" : "Solved"} ·{" "}
                    </span>
                    {row.label}
                  </span>
                  <span className="shrink-0 font-mono text-[11px] tabular-nums text-muted-foreground">
                    {new Date(row.created_at).toLocaleDateString()}
                  </span>
                </li>
              ))}
            </ul>
          </div>
        </div>

        <div className="rounded-[2rem] border border-border bg-card p-8 soft-shadow">
          <p className="eyebrow">Topic progress</p>
          <div className="mt-6 space-y-4">
            {topicRows.map((row) => (
              <div key={row.topic}>
                <div className="flex items-center justify-between text-sm">
                  <span>{row.topic}</span>
                  <span className="font-mono text-xs tabular-nums text-muted-foreground">
                    {row.done}/{row.total}
                  </span>
                </div>
                <div className="mt-2 h-1 rounded-full bg-secondary">
                  <div
                    className="h-full rounded-full bg-accent transition-all duration-700"
                    style={{ width: `${(row.done / row.total) * 100}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
          <dl className="mt-8 grid grid-cols-2 gap-4 border-t border-border pt-6 text-sm">
            <Mini label="Questions solved" value={totalSolved} />
            <Mini label="Notes saved" value={notesCount} />
            <Mini label="Recordings" value={recordingsCount} />
            <Mini label="Bookmarked" value={bookmarkedIds.length} />
          </dl>
        </div>
      </div>
    </div>
  );
}

function Mini({ label, value }: { label: string; value: number }) {
  return (
    <div>
      <dt className="text-xs text-muted-foreground">{label}</dt>
      <dd className="mt-1 font-display text-2xl tabular-nums">{value}</dd>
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
    <div className="rounded-[2rem] border border-border bg-card p-7 soft-shadow transition-transform duration-300 hover:-translate-y-1">
      <p className="flex items-center gap-2 eyebrow">
        {icon}
        {label}
      </p>
      <p className="mt-5 font-display text-4xl tabular-nums">{value}</p>
      <p className="mt-1.5 text-sm text-muted-foreground">{hint}</p>
      <div className="mt-6 h-1 rounded-full bg-secondary">
        <div
          className="h-full rounded-full bg-accent transition-all duration-700"
          style={{ width: `${Math.max(0, Math.min(100, progress))}%` }}
        />
      </div>
    </div>
  );
}
