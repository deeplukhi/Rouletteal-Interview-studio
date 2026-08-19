import { createFileRoute, Link, useNavigate, useSearch } from "@tanstack/react-router";
import { useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { motion } from "motion/react";
import {
  ArrowLeft,
  ArrowRight,
  Building2,
  Check,
  ChevronLeft,
  ChevronRight,
  Circle,
  ExternalLink,
  Layers,
  Play,
  Search,
  X,
} from "lucide-react";
import { z } from "zod";
import { SiteFooter, SiteHeader } from "@/components/SiteHeader";
import { AnswerView } from "@/components/AnswerView";
import { QuestionActions } from "@/components/QuestionActions";
import { Progress } from "@/components/ui/progress";
import { Skeleton } from "@/components/ui/skeleton";
import { useAuth } from "@/lib/auth";
import { useUserData } from "@/hooks/useUserData";
import { fetchSheetBySlug, fetchSheetQuestions, type SheetQuestion } from "@/lib/sheets";
import { cn } from "@/lib/utils";

const searchSchema = z.object({
  q: z.string().optional(),
  difficulty: z.enum(["Easy", "Medium", "Hard"]).optional(),
  topic: z.string().optional(),
  solved: z.enum(["solved", "unsolved"]).optional(),
  page: z.coerce.number().int().positive().optional(),
});

type SheetSearch = z.infer<typeof searchSchema>;

export const Route = createFileRoute("/sheets/$slug")({
  validateSearch: searchSchema,
  head: () => ({
    meta: [{ title: "Question Sheet — Rouletteal" }],
  }),
  component: SheetDetailPage,
});

const PAGE_SIZE = 25;

const DIFFICULTIES = ["Easy", "Medium", "Hard"] as const;

const difficultyTone: Record<string, string> = {
  Easy: "border-success/40 text-success",
  Medium: "border-warning/50 text-warning",
  Hard: "border-destructive/40 text-destructive",
};

function SheetDetailPage() {
  const { slug } = Route.useParams();
  const search = useSearch({ from: "/sheets/$slug" });
  const navigate = useNavigate({ from: "/sheets/$slug" });
  const { user } = useAuth();
  const { profile } = useUserData();

  const page = search.page ?? 1;
  const offset = (page - 1) * PAGE_SIZE;

  const sheetQuery = useQuery({
    queryKey: ["sheet", slug, user?.id ?? null],
    queryFn: () => fetchSheetBySlug(slug, user?.id),
    enabled: Boolean(slug),
  });
  const sheet = sheetQuery.data;

  const questionsQuery = useQuery({
    queryKey: ["sheetQuestions", slug, search, user?.id ?? null],
    queryFn: () => {
      const filters: Parameters<typeof fetchSheetQuestions>[1] = {
        difficulties: search.difficulty ? [search.difficulty] : [],
        topics: search.topic ? [search.topic] : [],
        solved: search.solved ? search.solved === "solved" : null,
        limit: PAGE_SIZE,
        offset,
      };
      if (search.q) filters.search = search.q;
      return fetchSheetQuestions(slug, filters, user?.id);
    },
    enabled: Boolean(slug),
  });
  const questions = useMemo(() => questionsQuery.data ?? [], [questionsQuery.data]);
  const total = questions[0]?.total ?? 0;
  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));

  const updateSearch = (patch: Partial<SheetSearch>) =>
    navigate({ search: (prev) => ({ ...prev, page: undefined, ...patch }) });

  const activeFilterCount =
    (search.difficulty ? 1 : 0) + (search.topic ? 1 : 0) + (search.solved ? 1 : 0);

  const startQuestion = useMemo(() => questions[0]?.id ?? null, [questions]);

  return (
    <div className="min-h-screen overflow-x-hidden bg-background">
      <SiteHeader profile={profile} />

      <div className="mx-auto max-w-6xl px-6 pb-14 pt-28 lg:px-10">
        <Link
          to="/sheets"
          className="inline-flex items-center gap-2 rounded-full border border-border px-5 py-2 text-sm text-muted-foreground transition-all hover:-translate-y-0.5 hover:border-foreground/30 hover:text-foreground"
        >
          <ChevronLeft className="size-4" /> Back to sheets
        </Link>
      </div>

      <main className="mx-auto max-w-6xl px-6 pb-28 lg:px-10">
        {sheetQuery.isLoading && <DetailSkeleton />}

        {sheetQuery.isError && (
          <div className="flex flex-col items-center gap-4 rounded-[2rem] border border-border bg-card px-8 py-20 text-center soft-shadow">
            <h1 className="font-display text-3xl">This sheet didn't load</h1>
            <p className="max-w-md text-pretty leading-relaxed text-muted-foreground">
              Something went wrong while fetching the sheet. Try again in a moment.
            </p>
            <button
              onClick={() => sheetQuery.refetch()}
              className="mt-2 rounded-full border border-border px-6 py-2.5 text-sm transition-all hover:-translate-y-0.5 hover:border-foreground/30"
            >
              Try again
            </button>
          </div>
        )}

        {!sheetQuery.isLoading && !sheetQuery.isError && !sheet && (
          <div className="flex flex-col items-center gap-4 rounded-[2rem] border border-border bg-card px-8 py-20 text-center soft-shadow">
            <h1 className="font-display text-3xl">Sheet not found</h1>
            <p className="max-w-md text-pretty leading-relaxed text-muted-foreground">
              We couldn't find a sheet at this address. It may have been renamed or removed.
            </p>
            <Link
              to="/sheets"
              className="mt-2 inline-flex items-center gap-2 rounded-full bg-foreground px-6 py-2.5 text-sm font-medium text-background transition-all hover:-translate-y-0.5 hover:bg-primary"
            >
              <ArrowLeft className="size-4" /> Explore sheets
            </Link>
          </div>
        )}

        {sheet && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
            className="space-y-16"
          >
            {/* Header */}
            <section className="flex flex-col gap-8 lg:flex-row lg:items-end lg:justify-between">
              <div className="max-w-2xl space-y-5">
                <div className="flex flex-wrap items-center gap-2.5">
                  <span className="rounded-full border border-border px-3.5 py-1 text-[11px] uppercase tracking-[0.18em] text-muted-foreground">
                    {sheet.category ?? "Sheets"}
                  </span>
                  <span className="flex items-center gap-1.5 text-[11px] uppercase tracking-[0.18em] text-muted-foreground">
                    <Layers className="size-3.5" />
                    {sheet.topicCount} topics
                  </span>
                </div>
                <h1 className="text-balance font-display text-5xl leading-[1.05] sm:text-6xl">
                  {sheet.name}
                </h1>
                <p className="text-pretty text-lg leading-relaxed text-muted-foreground">
                  {sheet.description}
                </p>
              </div>

              <div className="w-full shrink-0 space-y-5 lg:w-80">
                <div className="space-y-3">
                  <div className="flex items-baseline justify-between">
                    <p className="eyebrow">Your progress</p>
                    <p className="font-mono text-sm tabular-nums text-muted-foreground">
                      {sheet.solvedCount}/{sheet.questionCount}
                    </p>
                  </div>
                  <Progress
                    value={Math.round((sheet.solvedCount / sheet.questionCount) * 100)}
                    className="h-2"
                  />
                  <p className="text-[11px] uppercase tracking-[0.18em] text-muted-foreground">
                    {sheet.questionCount} questions ·{" "}
                    {Math.round((sheet.solvedCount / sheet.questionCount) * 100)}% complete
                  </p>
                </div>
                <button
                  disabled={!startQuestion}
                  onClick={() =>
                    startQuestion && navigate({ to: "/", search: { q: startQuestion } })
                  }
                  className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-foreground px-6 py-3 text-sm font-medium text-background transition-all hover:-translate-y-0.5 hover:bg-primary disabled:cursor-not-allowed disabled:opacity-40"
                >
                  <Play className="size-4" /> Start sheet
                </button>
              </div>
            </section>

            {/* Topics */}
            {sheet.topics.length > 0 && (
              <section className="space-y-5">
                <h2 className="border-t border-border pt-8 font-display text-3xl">Topics</h2>
                <div className="flex flex-wrap gap-2.5">
                  {sheet.topics.map((t) => {
                    const active = search.topic === t.name;
                    const pct =
                      t.questionCount > 0 ? Math.round((t.solvedCount / t.questionCount) * 100) : 0;
                    return (
                      <button
                        key={t.name}
                        onClick={() => updateSearch({ topic: active ? undefined : t.name })}
                        className={cn(
                          "group rounded-full border border-border bg-card px-5 py-2.5 text-sm transition-all hover:-translate-y-0.5 hover:border-foreground/30",
                          active &&
                            "border-transparent bg-foreground text-background hover:text-background",
                        )}
                      >
                        <span className="font-medium">{t.name}</span>
                        <span className="ml-2 text-xs opacity-70">
                          {t.solvedCount}/{t.questionCount}
                        </span>
                        {active && (
                          <span className="ml-1.5 inline-flex size-4 items-center justify-center rounded-full bg-background/20 align-middle">
                            <X className="size-3" />
                          </span>
                        )}
                        {!active && (
                          <span className="ml-1.5 inline-block h-1 w-6 rounded-full bg-background/15 align-middle group-hover:bg-background/25">
                            <span
                              className="block h-1 rounded-full bg-accent"
                              style={{ width: `${pct}%` }}
                            />
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
              </section>
            )}

            {/* Questions */}
            <section className="space-y-6">
              <h2 className="border-t border-border pt-8 font-display text-3xl">Questions</h2>

              <div className="flex flex-col gap-4">
                <label className="flex items-center gap-3 rounded-full border border-border bg-card px-6 py-3 soft-shadow">
                  <Search className="size-4 shrink-0 text-muted-foreground" />
                  <input
                    value={search.q ?? ""}
                    onChange={(e) => updateSearch({ q: e.target.value || undefined })}
                    placeholder="Search questions…"
                    className="w-full bg-transparent text-sm outline-none placeholder:text-muted-foreground"
                  />
                  {search.q && (
                    <button
                      onClick={() => updateSearch({ q: undefined })}
                      aria-label="Clear search"
                      className="text-muted-foreground transition-colors hover:text-foreground"
                    >
                      <X className="size-4" />
                    </button>
                  )}
                </label>

                <div className="flex flex-wrap items-center gap-2.5">
                  <span className="text-[11px] uppercase tracking-[0.18em] text-muted-foreground">
                    Difficulty
                  </span>
                  <FilterChip
                    active={!search.difficulty}
                    onClick={() => updateSearch({ difficulty: undefined })}
                  >
                    All
                  </FilterChip>
                  {DIFFICULTIES.map((d) => (
                    <FilterChip
                      key={d}
                      active={search.difficulty === d}
                      onClick={() =>
                        updateSearch({ difficulty: search.difficulty === d ? undefined : d })
                      }
                    >
                      {d}
                    </FilterChip>
                  ))}

                  <span className="ml-2 text-[11px] uppercase tracking-[0.18em] text-muted-foreground">
                    Status
                  </span>
                  <FilterChip
                    active={!search.solved}
                    onClick={() => updateSearch({ solved: undefined })}
                  >
                    All
                  </FilterChip>
                  <FilterChip
                    active={search.solved === "solved"}
                    onClick={() =>
                      updateSearch({ solved: search.solved === "solved" ? undefined : "solved" })
                    }
                  >
                    Solved
                  </FilterChip>
                  <FilterChip
                    active={search.solved === "unsolved"}
                    onClick={() =>
                      updateSearch({
                        solved: search.solved === "unsolved" ? undefined : "unsolved",
                      })
                    }
                  >
                    Unsolved
                  </FilterChip>

                  {activeFilterCount > 0 && (
                    <button
                      onClick={() =>
                        updateSearch({
                          difficulty: undefined,
                          topic: undefined,
                          solved: undefined,
                          q: undefined,
                        })
                      }
                      className="inline-flex items-center gap-1.5 rounded-full border border-border px-4 py-2 text-sm text-muted-foreground transition-all hover:-translate-y-0.5 hover:border-foreground/30 hover:text-foreground"
                    >
                      <X className="size-3.5" /> Clear filters
                    </button>
                  )}
                </div>
              </div>

              {questionsQuery.isLoading && <QuestionListSkeleton />}

              {questionsQuery.isError && (
                <div className="rounded-[2rem] border border-border bg-card px-8 py-16 text-center soft-shadow">
                  <p className="font-display text-2xl">Questions failed to load</p>
                  <button
                    onClick={() => questionsQuery.refetch()}
                    className="mt-4 rounded-full border border-border px-6 py-2.5 text-sm transition-all hover:-translate-y-0.5 hover:border-foreground/30"
                  >
                    Try again
                  </button>
                </div>
              )}

              {!questionsQuery.isLoading && !questionsQuery.isError && questions.length === 0 && (
                <div className="flex flex-col items-center gap-3 rounded-[2rem] border border-border bg-card px-8 py-16 text-center soft-shadow">
                  <Circle className="size-7 text-muted-foreground/50" />
                  <h3 className="font-display text-2xl">No questions match</h3>
                  <p className="max-w-sm text-pretty text-sm leading-relaxed text-muted-foreground">
                    Try a different search or clear the filters to see the full sheet.
                  </p>
                </div>
              )}

              {!questionsQuery.isLoading && !questionsQuery.isError && questions.length > 0 && (
                <div className="space-y-3">
                  {questions.map((q) => (
                    <QuestionRow key={q.id} q={q} />
                  ))}
                </div>
              )}

              {total > PAGE_SIZE && (
                <Pagination
                  page={page}
                  totalPages={totalPages}
                  onPage={(p) => navigate({ search: (prev) => ({ ...prev, page: p }) })}
                />
              )}
            </section>
          </motion.div>
        )}
      </main>

      <SiteFooter />
    </div>
  );
}

function FilterChip({
  active,
  onClick,
  children,
}: {
  active: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      onClick={onClick}
      className={cn(
        "rounded-full border border-border px-4 py-1.5 text-sm transition-all hover:-translate-y-0.5 hover:border-foreground/30",
        active && "border-transparent bg-foreground text-background hover:text-background",
      )}
    >
      {children}
    </button>
  );
}

function QuestionRow({ q }: { q: SheetQuestion }) {
  return (
    <div className="group flex items-center gap-4 rounded-[1.5rem] border border-border bg-card px-5 py-4 soft-shadow transition-transform duration-300 hover:-translate-y-0.5">
      <Link to="/" search={{ q: q.id }} className="flex min-w-0 flex-1 items-center gap-4">
        <span className="w-8 shrink-0 text-right font-mono text-xs tabular-nums text-muted-foreground/70">
          {q.pos ?? "–"}
        </span>
        <span
          className={cn(
            "flex size-5 shrink-0 items-center justify-center rounded-full border",
            q.solved
              ? "border-success/40 bg-success/10 text-success"
              : "border-border text-muted-foreground",
          )}
        >
          {q.solved ? <Check className="size-3" /> : <Circle className="size-2.5" />}
        </span>
        <span className="min-w-0 flex-1">
          <span className="block truncate font-display text-lg">{q.title}</span>
          <span className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-muted-foreground">
            <span>{q.topics.slice(0, 3).join(" · ") || "General"}</span>
            {q.companies.length > 0 && (
              <span className="inline-flex items-center gap-1 text-muted-foreground/80">
                <Building2 className="size-3.5" />
                {q.companies.slice(0, 3).join(", ")}
              </span>
            )}
          </span>
        </span>
      </Link>

      <span
        className={cn(
          "hidden shrink-0 rounded-full border px-3 py-1 text-[11px] uppercase tracking-[0.18em] sm:inline-block",
          difficultyTone[q.difficulty],
        )}
      >
        {q.difficulty}
      </span>

      {q.modelAnswer && (
        <AnswerView title={q.title} answer={q.modelAnswer} category={q.type} compact />
      )}

      {q.sourceUrl && (
        <a
          href={q.sourceUrl}
          target="_blank"
          rel="noreferrer"
          title="View original problem"
          className="hidden size-9 shrink-0 items-center justify-center rounded-full border border-border text-muted-foreground transition-all hover:-translate-y-0.5 hover:border-foreground/30 hover:text-foreground sm:inline-flex"
        >
          <ExternalLink className="size-4" />
        </a>
      )}

      <span className="hidden h-8 w-px shrink-0 bg-border sm:block" />

      <QuestionActions questionId={q.id} />

      <ArrowRight className="size-4 shrink-0 text-muted-foreground/50 transition-all duration-300 group-hover:translate-x-0.5 group-hover:text-foreground" />
    </div>
  );
}

function Pagination({
  page,
  totalPages,
  onPage,
}: {
  page: number;
  totalPages: number;
  onPage: (page: number) => void;
}) {
  return (
    <div className="flex items-center justify-between gap-4 border-t border-border pt-6">
      <p className="text-sm text-muted-foreground">
        Page <span className="font-mono tabular-nums">{page}</span> of{" "}
        <span className="font-mono tabular-nums">{totalPages}</span>
      </p>
      <div className="flex items-center gap-2">
        <button
          disabled={page <= 1}
          onClick={() => onPage(page - 1)}
          className="inline-flex items-center gap-1.5 rounded-full border border-border px-4 py-2 text-sm transition-all hover:-translate-y-0.5 hover:border-foreground/30 disabled:cursor-not-allowed disabled:opacity-40"
        >
          <ChevronLeft className="size-4" /> Previous
        </button>
        <button
          disabled={page >= totalPages}
          onClick={() => onPage(page + 1)}
          className="inline-flex items-center gap-1.5 rounded-full border border-border px-4 py-2 text-sm transition-all hover:-translate-y-0.5 hover:border-foreground/30 disabled:cursor-not-allowed disabled:opacity-40"
        >
          Next <ChevronRight className="size-4" />
        </button>
      </div>
    </div>
  );
}

function DetailSkeleton() {
  return (
    <div className="space-y-16">
      <div className="flex flex-col gap-8 lg:flex-row lg:items-end lg:justify-between">
        <div className="max-w-2xl space-y-5">
          <Skeleton className="h-5 w-40 rounded-full" />
          <Skeleton className="h-14 w-2/3" />
          <Skeleton className="h-5 w-1/2" />
        </div>
        <div className="w-full shrink-0 space-y-4 lg:w-80">
          <Skeleton className="h-3 w-full rounded-full" />
          <Skeleton className="h-12 w-full rounded-full" />
        </div>
      </div>
      <div className="space-y-6">
        <Skeleton className="h-8 w-40" />
        <div className="space-y-3">
          {[0, 1, 2, 3, 4].map((i) => (
            <Skeleton key={i} className="h-16 w-full rounded-[1.5rem]" />
          ))}
        </div>
      </div>
    </div>
  );
}

function QuestionListSkeleton() {
  return (
    <div className="space-y-3">
      {[0, 1, 2, 3, 4].map((i) => (
        <Skeleton key={i} className="h-16 w-full rounded-[1.5rem]" />
      ))}
    </div>
  );
}
