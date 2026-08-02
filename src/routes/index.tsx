import { createFileRoute } from "@tanstack/react-router";
import { useMemo, useRef, useState } from "react";
import { ArrowDown, Code2, Sparkles } from "lucide-react";
import { FilterBar } from "@/components/FilterBar";
import { Roulette } from "@/components/Roulette";
import { QuestionDetail } from "@/components/QuestionDetail";
import { CodeWorkspace } from "@/components/CodeWorkspace";
import { VoiceCoach } from "@/components/VoiceCoach";
import { ProgressDashboard } from "@/components/ProgressDashboard";
import { emptyFilters, filterQuestions, type Filters, type Question } from "@/data/questions";
import type { VoiceFeedback } from "@/lib/interview.functions";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Rouletteal — AI Coding Interview Practice" },
      {
        name: "description",
        content:
          "Spin a random DSA, HR or behavioral interview question, code it in Monaco, and get AI scoring on your spoken explanation.",
      },
      { property: "og:title", content: "Rouletteal — AI Coding Interview Practice" },
      {
        property: "og:description",
        content:
          "Random interview question roulette, Monaco workspace, and AI voice explanation feedback in one premium practice loop.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Index,
});

function Index() {
  const [filters, setFilters] = useState<Filters>(emptyFilters);
  const [question, setQuestion] = useState<Question | null>(null);
  const [solvedIds, setSolvedIds] = useState<string[]>([]);
  const [bookmarkedIds, setBookmarkedIds] = useState<string[]>([]);
  const [feedbackByQuestion, setFeedbackByQuestion] = useState<Record<string, VoiceFeedback>>({});
  const sessionRef = useRef<HTMLDivElement>(null);

  const pool = useMemo(() => filterQuestions(filters), [filters]);
  const feedbackHistory = useMemo(() => Object.values(feedbackByQuestion), [feedbackByQuestion]);

  const handleSelect = (next: Question) => {
    setQuestion(next);
    window.setTimeout(
      () => sessionRef.current?.scrollIntoView({ behavior: "smooth", block: "start" }),
      900,
    );
  };

  const toggle = (list: string[], id: string) =>
    list.includes(id) ? list.filter((x) => x !== id) : [...list, id];

  return (
    <div className="relative min-h-screen overflow-x-hidden">
      {/* Ambient background */}
      <div className="pointer-events-none fixed inset-0 -z-10">
        <div className="absolute inset-0 grid-backdrop opacity-40" />
        <div className="absolute -left-40 top-[-10%] size-[520px] rounded-full bg-primary/20 blur-[140px] animate-float-orb" />
        <div className="absolute right-[-10%] top-[30%] size-[460px] rounded-full bg-accent/15 blur-[150px] animate-float-orb [animation-delay:-6s]" />
        <div className="absolute bottom-[-10%] left-1/3 size-[420px] rounded-full bg-primary-glow/15 blur-[150px] animate-float-orb [animation-delay:-3s]" />
      </div>

      <header className="fixed inset-x-0 top-0 z-40">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-5 py-4">
          <div className="glass flex items-center gap-2 rounded-full px-4 py-2">
            <div className="size-2 rounded-full bg-aurora" />
            <span className="text-sm font-semibold tracking-tight">Rouletteal</span>
          </div>
          <a
            href="#progress"
            className="glass rounded-full px-4 py-2 text-sm text-muted-foreground transition-colors hover:text-primary"
          >
            Progress
          </a>
        </div>
      </header>

      {/* HERO */}
      <section className="relative flex min-h-screen flex-col items-center justify-center gap-10 px-5 pb-20 pt-28">
        <div className="flex flex-col items-center gap-4 text-center">
          <span className="glass inline-flex items-center gap-2 rounded-full px-4 py-1.5 font-mono text-[11px] uppercase tracking-[0.2em] text-primary">
            <Sparkles className="size-3.5" /> AI interview practice
          </span>
          <h1 className="max-w-3xl text-balance text-4xl font-semibold leading-[1.05] tracking-tight sm:text-6xl">
            Stop choosing questions.
            <br />
            <span className="text-gradient">Let the roulette pick.</span>
          </h1>
          <p className="max-w-xl text-pretty text-muted-foreground">
            Filter by sheet, topic, company or round — then roll. Explain your approach out loud, code
            it, and get scored the way a real interviewer would.
          </p>
        </div>

        <FilterBar filters={filters} onChange={setFilters} matchCount={pool.length} />

        <Roulette pool={pool} selected={question} onSelect={handleSelect} />

        {question && (
          <button
            onClick={() => sessionRef.current?.scrollIntoView({ behavior: "smooth" })}
            className="flex items-center gap-2 text-sm text-muted-foreground transition-colors hover:text-primary"
          >
            <ArrowDown className="size-4 animate-bounce" /> Start the session
          </button>
        )}
      </section>

      {/* SESSION */}
      <div ref={sessionRef} className="mx-auto max-w-6xl space-y-8 px-5 pb-24">
        {question ? (
          <>
            <SectionTitle
              index="01"
              title="The question"
              subtitle="Read the brief, note the constraints."
            />
            <QuestionDetail
              question={question}
              bookmarked={bookmarkedIds.includes(question.id)}
              onToggleBookmark={() => setBookmarkedIds((b) => toggle(b, question.id))}
            />

            <SectionTitle
              index="02"
              title="Explain it out loud"
              subtitle="Record first — the AI scores your reasoning before you code."
            />
            <VoiceCoach
              question={question}
              feedback={feedbackByQuestion[question.id] ?? null}
              onFeedback={(feedback) =>
                setFeedbackByQuestion((prev) => ({ ...prev, [question.id]: feedback }))
              }
            />

            <SectionTitle index="03" title="Code it" subtitle="Monaco workspace, timer and notes." />
            <CodeWorkspace
              question={question}
              solved={solvedIds.includes(question.id)}
              onSubmit={() =>
                setSolvedIds((s) => (s.includes(question.id) ? s : [...s, question.id]))
              }
            />
          </>
        ) : (
          <div className="glass flex flex-col items-center gap-3 rounded-3xl px-6 py-20 text-center">
            <Code2 className="size-8 text-primary" />
            <p className="text-lg font-medium">Your workspace unlocks after the first roll</p>
            <p className="max-w-md text-sm text-muted-foreground">
              Set your filters above and spin the roulette — the question brief, voice coach and code
              editor appear right here.
            </p>
          </div>
        )}

        <div id="progress" className="scroll-mt-24 pt-8">
          <SectionTitle
            index="04"
            title="Your progress"
            subtitle="Consistency, topic coverage and interview readiness."
          />
        </div>
        <ProgressDashboard
          solvedIds={solvedIds}
          bookmarkedIds={bookmarkedIds}
          feedbackHistory={feedbackHistory}
          dailyGoal={3}
        />
      </div>

      <footer className="border-t border-border py-10 text-center font-mono text-xs text-muted-foreground">
        Rouletteal · practice like it is the real loop
      </footer>
    </div>
  );
}

function SectionTitle({
  index,
  title,
  subtitle,
}: {
  index: string;
  title: string;
  subtitle: string;
}) {
  return (
    <div className="flex items-baseline gap-4 pt-6">
      <span className="font-mono text-xs text-primary">{index}</span>
      <div>
        <h2 className="text-xl font-semibold tracking-tight sm:text-2xl">{title}</h2>
        <p className="text-sm text-muted-foreground">{subtitle}</p>
      </div>
    </div>
  );
}
