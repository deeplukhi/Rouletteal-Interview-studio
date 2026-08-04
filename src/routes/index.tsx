import { createFileRoute, Link } from "@tanstack/react-router";
import { useCallback, useMemo, useRef, useState } from "react";
import { motion } from "motion/react";
import { ArrowDown, Code2 } from "lucide-react";
import { FilterBar } from "@/components/FilterBar";
import { Roulette } from "@/components/Roulette";
import { QuestionDetail } from "@/components/QuestionDetail";
import { CodeWorkspace } from "@/components/CodeWorkspace";
import { VoiceCoach } from "@/components/VoiceCoach";
import { ProgressDashboard } from "@/components/ProgressDashboard";
import { AccountMenu } from "@/components/AccountMenu";
import { useUserData } from "@/hooks/useUserData";
import { emptyFilters, filterQuestions, type Filters, type Question } from "@/data/questions";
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
  const [question, setQuestion] = useState<Question | null>(null);
  const [localSolvedIds, setLocalSolvedIds] = useState<string[]>([]);
  const [bookmarkedIds, setBookmarkedIds] = useState<string[]>([]);
  const [feedbackByQuestion, setFeedbackByQuestion] = useState<Record<string, VoiceFeedback>>({});
  const sessionRef = useRef<HTMLDivElement>(null);

  const {
    signedIn,
    profile,
    solved,
    notes,
    recordings,
    activity,
    saveSolve,
    saveNote,
    saveRecording,
  } = useUserData();

  const pool = useMemo(() => filterQuestions(filters), [filters]);

  const solvedIds = useMemo(
    () => (signedIn ? solved.map((s) => s.question_id) : localSolvedIds),
    [signedIn, solved, localSolvedIds],
  );
  const solvedDates = useMemo(
    () => solved.map((s) => s.solved_at.slice(0, 10)),
    [solved],
  );

  const feedbackHistory = useMemo(() => {
    if (!signedIn) return Object.values(feedbackByQuestion);
    return recordings.map((r) => ({
      transcript: r.transcript ?? "",
      verdict: r.verdict ?? "",
      overall: Number(r.overall ?? 0),
      correctness: Number(r.correctness ?? 0),
      technical: Number(r.technical ?? 0),
      communication: Number(r.communication ?? 0),
      strengths: [],
      improvements: [],
    })) as VoiceFeedback[];
  }, [signedIn, recordings, feedbackByQuestion]);

  const currentNote = useMemo(
    () => (question ? (notes.find((n) => n.question_id === question.id)?.content ?? "") : ""),
    [notes, question],
  );

  const handleSelect = (next: Question) => {
    setQuestion(next);
    window.setTimeout(
      () => sessionRef.current?.scrollIntoView({ behavior: "smooth", block: "start" }),
      900,
    );
  };

  const toggle = (list: string[], id: string) =>
    list.includes(id) ? list.filter((x) => x !== id) : [...list, id];

  const handleSubmit = (q: Question) => {
    setLocalSolvedIds((s) => (s.includes(q.id) ? s : [...s, q.id]));
    if (signedIn) saveSolve({ questionId: q.id, title: q.title, difficulty: q.difficulty });
  };

  const handleFeedback = (q: Question, feedback: VoiceFeedback) => {
    setFeedbackByQuestion((prev) => ({ ...prev, [q.id]: feedback }));
    if (signedIn) saveRecording({ questionId: q.id, title: q.title, feedback });
  };

  const handleNotes = useCallback(
    (content: string) => {
      if (!signedIn || !question) return;
      saveNote({ questionId: question.id, title: question.title, content });
    },
    [signedIn, question, saveNote],
  );

  return (
    <div className="min-h-screen overflow-x-hidden bg-background">
      <header className="sticky top-0 z-40 border-b border-border/70 bg-background/80 backdrop-blur-sm">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-6 py-5">
          <div className="flex items-baseline gap-2.5">
            <span className="font-display text-xl tracking-tight">Rouletteal</span>
            <span className="hidden text-[11px] uppercase tracking-[0.22em] text-muted-foreground sm:inline">
              Interview studio
            </span>
          </div>
          <div className="flex items-center gap-3">
            <a
              href="#progress"
              className="hidden rounded-full border border-border px-5 py-2 text-sm transition-all hover:-translate-y-0.5 hover:border-foreground/30 sm:inline-block"
            >
              Progress
            </a>
            <AccountMenu profile={profile} />
          </div>
        </div>
      </header>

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

        <FilterBar filters={filters} onChange={setFilters} matchCount={pool.length} />

        <Roulette pool={pool} selected={question} onSelect={handleSelect} />

        {question && (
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
        {question ? (
          <>
            <Section index="01" title="The question" subtitle="Read the brief, note the constraints.">
              <QuestionDetail
                question={question}
                bookmarked={bookmarkedIds.includes(question.id)}
                onToggleBookmark={() => setBookmarkedIds((b) => toggle(b, question.id))}
              />
            </Section>

            <Section
              index="02"
              title="Explain it out loud"
              subtitle="Record first — the AI scores your reasoning before you code."
            >
              <VoiceCoach
                question={question}
                feedback={feedbackByQuestion[question.id] ?? null}
                onFeedback={(feedback) => handleFeedback(question, feedback)}
              />
            </Section>

            <Section index="03" title="Write the solution" subtitle="A quiet editor, a timer and a scratchpad.">
              <CodeWorkspace
                question={question}
                solved={solvedIds.includes(question.id)}
                onSubmit={() => handleSubmit(question)}
                initialNotes={currentNote}
                onSaveNotes={handleNotes}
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

        <div id="progress" className="scroll-mt-28">
          <Section index="04" title="Your progress" subtitle="Consistency, coverage and interview readiness.">
            <ProgressDashboard
              solvedIds={solvedIds}
              bookmarkedIds={bookmarkedIds}
              feedbackHistory={feedbackHistory}
              dailyGoal={3}
              profile={profile}
              activity={activity}
              notesCount={notes.length}
              recordingsCount={recordings.length}
              solvedDates={solvedDates}
            />
          </Section>
        </div>

      </div>

      <footer className="border-t border-border">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-6 py-12">
          <span className="font-display text-lg">Rouletteal</span>
          <span className="text-sm text-muted-foreground">
            Practice like it is the real loop — calmly.
          </span>
        </div>
      </footer>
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
