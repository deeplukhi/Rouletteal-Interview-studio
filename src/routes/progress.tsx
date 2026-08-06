import { createFileRoute, Link } from "@tanstack/react-router";
import { useMemo } from "react";
import { motion } from "motion/react";
import { SiteFooter, SiteHeader, PageIntro } from "@/components/SiteHeader";
import { ProgressDashboard } from "@/components/ProgressDashboard";
import { useUserData } from "@/hooks/useUserData";
import { useCollections } from "@/lib/collections";
import type { VoiceFeedback } from "@/lib/interview.functions";

export const Route = createFileRoute("/progress")({
  head: () => ({
    meta: [
      { title: "Progress — Rouletteal Interview Analytics" },
      {
        name: "description",
        content:
          "Track your daily goal, streaks, solved heatmap, topic coverage, communication score and interview readiness.",
      },
      { property: "og:title", content: "Progress — Rouletteal Interview Analytics" },
      {
        property: "og:description",
        content:
          "Daily goal, streaks, heatmap, topic progress and AI communication scoring in one calm dashboard.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: ProgressPage,
});

function ProgressPage() {
  const { signedIn, profile, solved, notes, recordings, activity, sessions } = useUserData();
  const { bookmarks } = useCollections();

  const solvedIds = useMemo(() => solved.map((s) => s.question_id), [solved]);
  const solvedDates = useMemo(() => solved.map((s) => s.solved_at.slice(0, 10)), [solved]);

  const heatSolved = useMemo(
    () =>
      solved.map((s) => ({
        date: s.solved_at.slice(0, 10),
        title: s.title ?? s.question_id,
        difficulty: s.difficulty,
      })),
    [solved],
  );

  const heatSessions = useMemo(
    () =>
      sessions.map((s) => ({
        date: s.created_at.slice(0, 10),
        title: s.question_title ?? s.question_id,
        timeSeconds: s.time_seconds,
        result: s.result,
        score: s.ai_score == null ? null : Number(s.ai_score),
      })),
    [sessions],
  );

  const feedbackHistory = useMemo(
    () =>
      recordings.map((r) => ({
        transcript: r.transcript ?? "",
        verdict: r.verdict ?? "",
        overall: Number(r.overall ?? 0),
        correctness: Number(r.correctness ?? 0),
        technical: Number(r.technical ?? 0),
        communication: Number(r.communication ?? 0),
        strengths: [],
        improvements: [],
      })) as VoiceFeedback[],
    [recordings],
  );


  return (
    <div className="min-h-screen overflow-x-hidden bg-background">
      <SiteHeader profile={profile} />
      <PageIntro
        eyebrow="Chapter 04 · Analytics"
        title="Your progress, measured calmly."
        subtitle="Consistency, coverage and interview readiness — everything you have built so far, in one quiet view."
      />

      <motion.main
        initial={{ opacity: 0, y: 24 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.7, ease: [0.16, 1, 0.3, 1] }}
        className="mx-auto max-w-6xl px-6 pb-28"
      >
        {!signedIn && (
          <div className="mb-10 rounded-[2rem] border border-border bg-card px-8 py-7 soft-shadow">
            <p className="font-display text-2xl">Sign in to keep your analytics</p>
            <p className="mt-2 text-muted-foreground">
              Streaks, heatmap and readiness are saved to your account across devices.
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

        <ProgressDashboard
          solvedIds={solvedIds}
          bookmarkedIds={bookmarks}
          feedbackHistory={feedbackHistory}
          dailyGoal={profile?.daily_goal ?? 3}
          profile={profile}
          activity={activity}
          notesCount={notes.length}
          recordingsCount={recordings.length}
          solvedDates={solvedDates}
          heatSolved={heatSolved}
          heatSessions={heatSessions}
        />

      </motion.main>

      <SiteFooter />
    </div>
  );
}
