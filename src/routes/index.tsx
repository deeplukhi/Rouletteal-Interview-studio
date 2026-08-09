import { createFileRoute, Link, useNavigate, useSearch } from "@tanstack/react-router";
import { Fragment, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { motion } from "motion/react";
import { ArrowRight, Dices } from "lucide-react";
import { z } from "zod";
import { FilterBar } from "@/components/FilterBar";
import { Roulette } from "@/components/Roulette";
import { QuestionDetail } from "@/components/QuestionDetail";
import { CodeWorkspace, type SolvePayload } from "@/components/CodeWorkspace";
import { VoiceCoach } from "@/components/VoiceCoach";
import { SiteFooter, SiteHeader } from "@/components/SiteHeader";
import { useUserData } from "@/hooks/useUserData";
import { emptyFilters, type Filters, type Question } from "@/data/questions";
import { cn } from "@/lib/utils";
import {
  drawQuestion,
  fetchMatchingCount,
  fetchQuestionById,
  fetchQuestionCards,
} from "@/lib/questions";

import type { VoiceFeedback } from "@/lib/ai.functions";

const searchSchema = z.object({
  q: z.string().optional(),
});

export const Route = createFileRoute("/")({
  validateSearch: searchSchema,
  head: () => ({
    meta: [
      { title: "Rouletteal — Editorial AI Interview Practice" },
      {
        name: "description",
        content:
          "Draw a random DSA, HR or behavioral interview question, explain it aloud for AI scoring, then code it in a calm, editorial workspace.",
      },
      { property: "og:title", content: "Rouletteal — Editorial AI Interview Practice" },
      {
        property: "og:description",
        content:
          "A calm, premium practice loop: question roulette, AI voice explanation scoring, Monaco workspace and progress analytics.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Index,
});

const fadeUp = {
  initial: { opacity: 0, y: 24 },
  whileInView: { opacity: 1, y: 0 },
  viewport: { once: true, margin: "-80px" },
  transition: { duration: 0.7, ease: [0.16, 1, 0.3, 1] as const },
};

function Index() {
  const search = useSearch({ from: "/" });
  const navigate = useNavigate({ from: "/" });
  const interviewRef = useRef<HTMLElement | null>(null);
  const [filters, setFilters] = useState<Filters>(emptyFilters);
  const [preview, setPreview] = useState<Question | null>(null);
  const [spinToken, setSpinToken] = useState(0);
  const [interviewStarted, setInterviewStarted] = useState(false);
  const [localSolvedIds, setLocalSolvedIds] = useState<string[]>([]);
  const [feedbackByQuestion, setFeedbackByQuestion] = useState<Record<string, VoiceFeedback>>({});

  const { signedIn, profile, solved, notes, saveSolve, saveNote, saveRecording, saveSession } =
    useUserData();

  const matchCountQuery = useQuery({
    queryKey: ["questionPoolCount", filters],
    queryFn: () => fetchMatchingCount(filters),
  });
  const deckQuery = useQuery({
    queryKey: ["questionPoolDeck", filters],
    queryFn: () => fetchQuestionCards(filters, { limit: 40, random: true }),
  });
  const poolReady = !matchCountQuery.isLoading && !deckQuery.isLoading;
  const matchCount = matchCountQuery.data ?? 0;
  const deck = deckQuery.data ?? [];

  // Resolve deep links like /?q=<id> (e.g. "Open question" from Notes/Library).
  useEffect(() => {
    if (!search.q || preview?.id === search.q) return;
    let cancelled = false;
    setPreview(null);
    fetchQuestionById(search.q)
      .then((q) => {
        if (!cancelled && q) setPreview(q);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [search.q, preview?.id]);

  const solvedIds = useMemo(
    () => (signedIn ? solved.map((s) => s.question_id) : localSolvedIds),
    [signedIn, solved, localSolvedIds],
  );

  const currentNote = useMemo(
    () => (preview ? (notes.find((n) => n.question_id === preview.id)?.content ?? "") : ""),
    [notes, preview],
  );

  const handleDraw = useCallback(() => drawQuestion(filters), [filters]);

  const handleSelect = (next: Question) => {
    setPreview(next);
    navigate({ search: { q: next.id } });
  };

  const handleDrawAgain = () => {
    setPreview(null);
    setInterviewStarted(false);
    setSpinToken((t) => t + 1);
    navigate({ search: {} });
  };

  const startInterview = () => {
    if (!preview) return;
    setInterviewStarted(true);
    interviewRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  const stageIndex = useMemo(() => {
    if (!preview) return 0;
    if (feedbackByQuestion[preview.id]) return 3;
    return interviewStarted ? 2 : 1;
  }, [preview, interviewStarted, feedbackByQuestion]);

  const handleSolved = (q: Question, payload: SolvePayload) => {
    setLocalSolvedIds((s) => (s.includes(q.id) ? s : [...s, q.id]));
    if (!signedIn) return;
    saveSolve({ questionId: q.id, title: q.title, difficulty: q.difficulty });
    const feedback = feedbackByQuestion[q.id];
    saveSession({
      questionId: q.id,
      questionTitle: q.title,
      difficulty: q.difficulty,
      language: payload.language,
      timeSeconds: payload.timeSeconds,
      aiScore: feedback ? feedback.overall : null,
      hasRecording: Boolean(feedback),
      result: "Practice · Completed",
    });
  };

  const handleFeedback = (q: Question, feedback: VoiceFeedback) => {
    setFeedbackByQuestion((prev) => ({ ...prev, [q.id]: feedback }));
    if (signedIn) saveRecording({ questionId: q.id, title: q.title, feedback });
  };

  const handleNotes = useCallback(
    (content: string) => {
      if (!signedIn || !preview) return;
      saveNote({ questionId: preview.id, title: preview.title, content });
    },
    [signedIn, preview, saveNote],
  );

  return (
    <div className="min-h-screen overflow-x-hidden bg-background">
      <SiteHeader profile={profile} />

      {/* HERO */}
      <section id="practice" className="mx-auto max-w-7xl scroll-mt-28 px-6 pb-20 pt-24 sm:pt-28">
        <div className="grid items-center gap-12 lg:grid-cols-2 lg:gap-16">
          {/* Left: copy, filters, count, draw CTA */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, ease: [0.16, 1, 0.3, 1] }}
            className="flex flex-col items-start gap-7"
          >
            <p className="eyebrow">Issue 01 · Practice, unhurried</p>
            <h1 className="text-balance font-display text-4xl leading-[1.05] sm:text-5xl xl:text-6xl">
              Stop choosing questions.
              <br />
              <em className="not-italic text-primary">Let the draw decide.</em>
            </h1>
            <p className="max-w-xl text-pretty text-base leading-relaxed text-muted-foreground sm:text-lg">
              Set your sheet, topic, company and round. Draw one question, explain your approach out
              loud, and let the AI score you the way a real interviewer would.
            </p>

            <div className="w-full">
              <FilterBar
                filters={filters}
                onChange={setFilters}
                matchCount={matchCount}
                loading={!poolReady}
              />
            </div>

            <button
              onClick={handleDrawAgain}
              disabled={!poolReady || matchCount === 0}
              className="inline-flex items-center gap-2 rounded-full bg-foreground px-7 py-3.5 text-sm font-medium text-background transition-colors hover:bg-primary disabled:cursor-not-allowed disabled:opacity-40"
            >
              Draw a question
              <ArrowRight className="size-4" />
            </button>
          </motion.div>

          {/* Right: roulette card + actions */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, delay: 0.15, ease: [0.16, 1, 0.3, 1] }}
            className="flex flex-col gap-6"
          >
            <Roulette
              deck={deck}
              matchCount={matchCount}
              loading={!poolReady}
              selected={preview}
              onSelect={handleSelect}
              onDraw={handleDraw}
              spinToken={spinToken}
              hideFooterButton
            />

            <div className="flex flex-wrap items-center justify-center gap-3">
              <button
                onClick={startInterview}
                disabled={!preview}
                className="inline-flex items-center gap-2 rounded-full bg-foreground px-7 py-3.5 text-sm font-medium text-background transition-colors hover:bg-primary disabled:cursor-not-allowed disabled:opacity-40"
              >
                Start interview
                <ArrowRight className="size-4" />
              </button>
              <button
                onClick={handleDrawAgain}
                disabled={!poolReady || matchCount === 0}
                className="inline-flex items-center gap-2 rounded-full border border-border px-7 py-3.5 text-sm transition-all hover:-translate-y-0.5 hover:border-foreground/30 disabled:cursor-not-allowed disabled:opacity-40"
              >
                <Dices className="size-4" /> Draw another
              </button>
            </div>
          </motion.div>
        </div>

        {/* Progress indicator */}
        <div
          className="mt-16 flex flex-wrap items-center justify-center gap-x-5 gap-y-2 sm:gap-x-7"
          aria-label="Practice flow"
        >
          {["Pool", "Question", "Interview", "Score"].map((label, index) => (
            <Fragment key={label}>
              {index > 0 && <span aria-hidden="true" className="h-px w-8 bg-border sm:w-14" />}
              <span
                className={cn(
                  "inline-flex items-center gap-2 text-[11px] uppercase tracking-[0.2em] transition-colors",
                  index <= stageIndex ? "text-foreground" : "text-muted-foreground/50",
                )}
              >
                <span
                  className={cn(
                    "size-1.5 rounded-full transition-colors",
                    index <= stageIndex ? "bg-accent" : "bg-border",
                  )}
                />
                {label}
              </span>
            </Fragment>
          ))}
        </div>
      </section>

      {preview && (
        <main
          ref={interviewRef}
          className="mx-auto flex max-w-6xl scroll-mt-28 flex-col items-center space-y-24 px-6 pb-32"
        >
          <Section
            index="01"
            title="The question"
            subtitle="Read the brief, note the constraints. Draw again if it is not your moment."
          >
            <div className="flex flex-col items-center gap-6">
              <QuestionDetail question={preview} />
            </div>
          </Section>

          <Section
            index="02"
            title="Explain it out loud"
            subtitle="Record first if you like — the AI scores your reasoning before you code."
          >
            <VoiceCoach
              question={preview}
              feedback={feedbackByQuestion[preview.id] ?? null}
              onFeedback={(feedback) => handleFeedback(preview, feedback)}
            />
          </Section>

          <Section
            index="03"
            title="Write the solution"
            subtitle="A quiet editor and a scratchpad."
          >
            <CodeWorkspace
              question={preview}
              solved={solvedIds.includes(preview.id)}
              onSolved={(payload) => handleSolved(preview, payload)}
              initialNotes={currentNote}
              onSaveNotes={handleNotes}
            />
          </Section>

          <motion.div
            {...fadeUp}
            className="flex w-full flex-col items-center gap-4 rounded-[2rem] border border-border bg-card px-8 py-16 text-center soft-shadow"
          >
            <p className="eyebrow">Chapter 04 · Analytics</p>
            <h2 className="font-display text-3xl">Your streaks and readiness live on Progress</h2>
            <p className="max-w-md text-pretty leading-relaxed text-muted-foreground">
              Daily goal, heatmap, topic coverage and communication scoring — all in one calm
              dashboard.
            </p>
            <Link
              to="/progress"
              className="mt-2 rounded-full border border-border px-6 py-2.5 text-sm transition-all hover:-translate-y-0.5 hover:border-foreground/30"
            >
              Open progress
            </Link>
          </motion.div>
        </main>
      )}

      <SiteFooter />
    </div>
  );
}

function Section({
  index,
  title,
  subtitle,
  children,
}: {
  index: string;
  title: string;
  subtitle: string;
  children: React.ReactNode;
}) {
  return (
    <motion.section {...fadeUp} className="w-full space-y-10">
      <div className="flex flex-col gap-3 border-t border-border pt-8 sm:flex-row sm:items-end sm:justify-between">
        <div className="space-y-2">
          <p className="eyebrow">Chapter {index}</p>
          <h2 className="font-display text-4xl leading-tight sm:text-5xl">{title}</h2>
        </div>
        <p className="max-w-sm text-muted-foreground sm:text-right">{subtitle}</p>
      </div>
      {children}
    </motion.section>
  );
}
