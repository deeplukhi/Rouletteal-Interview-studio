import { createFileRoute, Link } from "@tanstack/react-router";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { motion } from "motion/react";
import { ArrowDown, Code2 } from "lucide-react";
import { FilterBar } from "@/components/FilterBar";
import { Roulette } from "@/components/Roulette";
import { ModeChooser } from "@/components/ModeChooser";
import { ResumeCard } from "@/components/ResumeCard";
import { QuestionDetail } from "@/components/QuestionDetail";
import { CodeWorkspace, type SubmitPayload } from "@/components/CodeWorkspace";
import { VoiceCoach } from "@/components/VoiceCoach";
import { SiteFooter, SiteHeader } from "@/components/SiteHeader";
import { useUserData } from "@/hooks/useUserData";
import {
  clearSession,
  patchSession,
  startSession,
  useActiveSession,
} from "@/lib/activeSession";
import {
  emptyFilters,
  filterQuestions,
  QUESTIONS,
  type Filters,
  type Question,
} from "@/data/questions";

import type { VoiceFeedback } from "@/lib/interview.functions";



export const Route = createFileRoute("/")({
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
  const [filters, setFilters] = useState<Filters>(emptyFilters);
  const [preview, setPreview] = useState<Question | null>(null);
  const [spinToken, setSpinToken] = useState(0);
  const [resumed, setResumed] = useState(false);
  const [completed, setCompleted] = useState<Question | null>(null);
  const [localSolvedIds, setLocalSolvedIds] = useState<string[]>([]);
  const [feedbackByQuestion, setFeedbackByQuestion] = useState<Record<string, VoiceFeedback>>({});
  const sessionRef = useRef<HTMLDivElement>(null);

  const session = useActiveSession();

  const { signedIn, profile, solved, notes, saveSolve, saveNote, saveRecording, saveSession } =
    useUserData();

  const pool = useMemo(() => filterQuestions(filters), [filters]);

  const sessionQuestion = useMemo(
    () => (session ? (QUESTIONS.find((q) => q.id === session.questionId) ?? null) : null),
    [session],
  );

  const activeQuestion = (resumed && sessionQuestion) || completed || null;
  const question = activeQuestion ?? preview;
  const interview = session?.mode === "interview";

  const solvedIds = useMemo(
    () => (signedIn ? solved.map((s) => s.question_id) : localSolvedIds),
    [signedIn, solved, localSolvedIds],
  );

  const currentNote = useMemo(
    () => (question ? (notes.find((n) => n.question_id === question.id)?.content ?? "") : ""),
    [notes, question],
  );

  // A brand new session (started this visit) is already "resumed".
  useEffect(() => {
    if (!session) setResumed(false);
  }, [session]);

  const scrollToSession = () =>
    window.setTimeout(
      () => sessionRef.current?.scrollIntoView({ behavior: "smooth", block: "start" }),
      600,
    );

  const handleSelect = (next: Question) => {
    setPreview(next);
    setCompleted(null);
  };

  const handleStart = (mode: "practice" | "interview") => {
    if (!preview) return;
    startSession({
      mode,
      questionId: preview.id,
      questionTitle: preview.title,
      code: preview.starter,
    });
    setResumed(true);
    setCompleted(null);
    scrollToSession();
  };

  const handleEndSession = () => {
    clearSession();
    setResumed(false);
    setPreview(null);
    setCompleted(null);
  };

  const handlePersist = useCallback(
    (state: { code: string; language: string; seconds: number }) => {
      patchSession(state);
    },
    [],
  );

  const handleSubmit = (q: Question, payload: SubmitPayload) => {
    const mode = session?.mode ?? "practice";
    setLocalSolvedIds((s) => (s.includes(q.id) ? s : [...s, q.id]));
    setCompleted(q);
    clearSession();
    setResumed(false);
    setPreview(null);
    if (!signedIn) return;
    saveSolve({ questionId: q.id, title: q.title, difficulty: q.difficulty });
    const feedback = feedbackByQuestion[q.id];
    saveSession({
      questionId: q.id,
      questionTitle: q.title,
      difficulty: q.difficulty,
      language: payload.language,
      timeSeconds: mode === "interview" ? payload.timeSeconds : 0,
      aiScore: feedback ? feedback.overall : null,
      hasRecording: Boolean(feedback),
      result: mode === "interview" ? "Interview · Completed" : "Practice · Completed",
    });
  };

  const handleFeedback = (q: Question, feedback: VoiceFeedback) => {
    setFeedbackByQuestion((prev) => ({ ...prev, [q.id]: feedback }));
    patchSession({ hasRecording: true, transcript: feedback.transcript });
    if (signedIn) saveRecording({ questionId: q.id, title: q.title, feedback });
  };

  const handleNotes = useCallback(
    (content: string) => {
      patchSession({ notes: content });
      if (!signedIn || !question) return;
      saveNote({ questionId: question.id, title: question.title, content });
    },
    [signedIn, question, saveNote],
  );

  return (
    <div className="min-h-screen overflow-x-hidden bg-background">
      <SiteHeader profile={profile} />


      {/* HERO */}
      <section className="mx-auto flex max-w-6xl flex-col items-center gap-16 px-6 pb-28 pt-24 sm:pt-32">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, ease: [0.16, 1, 0.3, 1] }}
          className="flex max-w-3xl flex-col items-center gap-7 text-center"
        >
          <p className="eyebrow">Issue 01 · Practice, unhurried</p>
          <h1 className="text-balance font-display text-5xl leading-[1.05] sm:text-7xl">
            Stop choosing questions.
            <br />
            <em className="not-italic text-primary">Let the draw decide.</em>
          </h1>
          <p className="max-w-xl text-pretty text-lg leading-relaxed text-muted-foreground">
            Set your sheet, topic, company and round. Draw one question, explain your approach out
            loud, and let the AI score you the way a real interviewer would.
          </p>
          {!signedIn && (
            <Link
              to="/auth"
              search={{ mode: "signup" as const }}
              className="rounded-full border border-border px-6 py-2.5 text-sm transition-all hover:-translate-y-0.5 hover:border-foreground/30"
            >
              Create a free account to save your streak
            </Link>
          )}
        </motion.div>

        {session && !resumed ? (
          <ResumeCard
            session={session}
            coding={Boolean(sessionQuestion && session.code !== sessionQuestion.starter)}
            submitted={false}
            onResume={() => {
              setResumed(true);
              scrollToSession();
            }}
            onEnd={handleEndSession}
          />
        ) : activeQuestion ? (
          <div className="w-full max-w-3xl rounded-[2rem] border border-border bg-card px-6 py-8 text-center soft-shadow sm:px-12">
            <p className="eyebrow">
              {session
                ? interview
                  ? "Interview in progress"
                  : "Practice session"
                : "Session complete"}
            </p>
            <h2 className="mt-3 text-balance font-display text-3xl leading-tight">
              {activeQuestion.title}
            </h2>
            {session ? (
              <button
                onClick={handleEndSession}
                className="mt-6 rounded-full border border-border px-6 py-2.5 text-sm transition-all hover:-translate-y-0.5 hover:border-foreground/30"
              >
                {interview ? "Abandon interview" : "Discard practice"}
              </button>
            ) : (
              <button
                onClick={() => {
                  setCompleted(null);
                  setPreview(null);
                }}
                className="mt-6 rounded-full border border-border px-6 py-2.5 text-sm transition-all hover:-translate-y-0.5 hover:border-foreground/30"
              >
                Draw a new question
              </button>
            )}
          </div>
        ) : (
          <>
            <FilterBar filters={filters} onChange={setFilters} matchCount={pool.length} />

            <Roulette
              pool={pool}
              selected={preview}
              onSelect={handleSelect}
              spinToken={spinToken}
            />

            {preview && (
              <ModeChooser
                question={preview}
                onStart={handleStart}
                onDrawAgain={() => setSpinToken((t) => t + 1)}
              />
            )}
          </>
        )}

        {activeQuestion && (
          <button
            onClick={() => sessionRef.current?.scrollIntoView({ behavior: "smooth" })}
            className="flex items-center gap-2 text-sm text-muted-foreground transition-colors hover:text-foreground"
          >
            <ArrowDown className="size-4 animate-bounce" /> Begin the session
          </button>
        )}
      </section>


      {/* SESSION */}
      <div ref={sessionRef} className="mx-auto max-w-6xl space-y-24 px-6 pb-32">
        {activeQuestion ? (
          <>
            <Section index="01" title="The question" subtitle="Read the brief, note the constraints.">
              <QuestionDetail question={activeQuestion} />
            </Section>

            <Section
              index="02"
              title="Explain it out loud"
              subtitle="Record first — the AI scores your reasoning before you code."
            >
              <VoiceCoach
                question={activeQuestion}
                feedback={feedbackByQuestion[activeQuestion.id] ?? null}
                onFeedback={(feedback) => handleFeedback(activeQuestion, feedback)}
              />
            </Section>

            <Section index="03" title="Write the solution" subtitle="A quiet editor, a timer and a scratchpad.">
              <CodeWorkspace
                question={activeQuestion}
                solved={solvedIds.includes(activeQuestion.id)}
                onSubmit={(payload) => handleSubmit(activeQuestion, payload)}
                initialNotes={currentNote}
                onSaveNotes={handleNotes}
                timerEnabled={interview}
                sessionKey={session?.id ?? activeQuestion.id}
                initialCode={session?.code}
                initialLanguage={session?.language}
                initialSeconds={session?.seconds ?? 0}
                onPersist={handlePersist}
              />
            </Section>
          </>


        ) : (
          <motion.div
            {...fadeUp}
            className="flex flex-col items-center gap-4 rounded-[2rem] border border-border bg-card px-8 py-24 text-center soft-shadow"
          >
            <Code2 className="size-6 text-accent" />
            <h2 className="font-display text-3xl">Your studio opens after the first draw</h2>
            <p className="max-w-md text-pretty leading-relaxed text-muted-foreground">
              Set your filters above and draw a question — the brief, the voice coach and the editor
              appear right here.
            </p>
          </motion.div>
        )}

        <motion.div
          {...fadeUp}
          className="flex flex-col items-center gap-4 rounded-[2rem] border border-border bg-card px-8 py-16 text-center soft-shadow"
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
      </div>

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
    <motion.section {...fadeUp} className="space-y-10">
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
