import { createFileRoute, Link } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { motion } from "motion/react";
import { ArrowRight, BookOpen, Layers, Search, X } from "lucide-react";
import { SiteFooter, SiteHeader, PageIntro } from "@/components/SiteHeader";
import { Progress } from "@/components/ui/progress";
import { Skeleton } from "@/components/ui/skeleton";
import { useAuth } from "@/lib/auth";
import { useUserData } from "@/hooks/useUserData";
import { fetchSheets, type SheetSummary } from "@/lib/sheets";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/sheets/")({
  head: () => ({
    meta: [
      { title: "Explore Question Sheets — Rouletteal" },
      {
        name: "description",
        content:
          "Discover curated interview practice sheets — DSA roadmaps, HR, behavioral and system-design collections — and track your progress through each one.",
      },
      { property: "og:title", content: "Explore Question Sheets — Rouletteal" },
      { property: "og:type", content: "website" },
    ],
  }),
  component: SheetsPage,
});

function SheetsPage() {
  const { user } = useAuth();
  const { profile } = useUserData();
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState<string | null>(null);

  const sheetsQuery = useQuery({
    queryKey: ["sheets", user?.id ?? null],
    queryFn: () => fetchSheets(user?.id),
  });

  const sheets = useMemo(() => sheetsQuery.data ?? [], [sheetsQuery.data]);

  const categories = useMemo(() => {
    const seen = new Set<string>();
    const out: string[] = [];
    for (const s of sheets) {
      if (s.category && !seen.has(s.category)) {
        seen.add(s.category);
        out.push(s.category);
      }
    }
    return out;
  }, [sheets]);

  const filtered = useMemo(() => {
    const term = query.trim().toLowerCase();
    return sheets.filter((s) => {
      if (category && s.category !== category) return false;
      if (!term) return true;
      return [s.name, s.description ?? "", s.category ?? ""].join(" ").toLowerCase().includes(term);
    });
  }, [sheets, query, category]);

  const featured = useMemo(() => filtered.slice(0, 3), [filtered]);
  const rest = useMemo(() => filtered.slice(3), [filtered]);

  return (
    <div className="min-h-screen overflow-x-hidden bg-background">
      <SiteHeader profile={profile} />

      <PageIntro
        eyebrow="Chapter 06 · Question sheets"
        title="Explore question sheets."
        subtitle="Practice smarter. Pick a curated collection — DSA roadmaps, HR, behavioral or system design — and work through it one question at a time."
      />

      <main className="mx-auto max-w-6xl px-6 pb-28 lg:px-10">
        {/* Search + category filters */}
        <div className="mb-10 flex flex-col gap-4">
          <label className="flex items-center gap-3 rounded-full border border-border bg-card px-6 py-3 soft-shadow">
            <Search className="size-4 shrink-0 text-muted-foreground" />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search sheets, topics or categories…"
              className="w-full bg-transparent text-sm outline-none placeholder:text-muted-foreground"
            />
            {query && (
              <button
                onClick={() => setQuery("")}
                aria-label="Clear search"
                className="text-muted-foreground transition-colors hover:text-foreground"
              >
                <X className="size-4" />
              </button>
            )}
          </label>

          <div className="flex flex-wrap items-center gap-2.5">
            <FilterChip active={category === null} onClick={() => setCategory(null)}>
              All
            </FilterChip>
            {categories.map((c) => (
              <FilterChip key={c} active={category === c} onClick={() => setCategory(c)}>
                {c}
              </FilterChip>
            ))}
          </div>
        </div>

        {sheetsQuery.isLoading && <SheetsSkeleton />}

        {sheetsQuery.isError && (
          <div className="flex flex-col items-center gap-4 rounded-[2rem] border border-border bg-card px-8 py-20 text-center soft-shadow">
            <h2 className="font-display text-3xl">Sheets failed to load</h2>
            <p className="max-w-md text-pretty leading-relaxed text-muted-foreground">
              Something went wrong while fetching the question sheets. Try again in a moment.
            </p>
            <button
              onClick={() => sheetsQuery.refetch()}
              className="mt-2 rounded-full border border-border px-6 py-2.5 text-sm transition-all hover:-translate-y-0.5 hover:border-foreground/30"
            >
              Try again
            </button>
          </div>
        )}

        {!sheetsQuery.isLoading && !sheetsQuery.isError && filtered.length === 0 && (
          <div className="flex flex-col items-center gap-3 rounded-[2rem] border border-border bg-card px-8 py-20 text-center soft-shadow">
            <BookOpen className="size-8 text-muted-foreground/60" />
            <h2 className="font-display text-3xl">No sheets found</h2>
            <p className="max-w-md text-pretty leading-relaxed text-muted-foreground">
              Nothing matches that search or filter. Try a different keyword or clear the category.
            </p>
          </div>
        )}

        {!sheetsQuery.isLoading && !sheetsQuery.isError && filtered.length > 0 && (
          <div className="space-y-16">
            {!category && !query && (
              <section className="space-y-6">
                <SectionHeading title="Featured" hint="The largest collections to start with" />
                <div className="grid gap-5 md:grid-cols-3">
                  {featured.map((sheet, i) => (
                    <FeaturedCard key={sheet.id} sheet={sheet} index={i} />
                  ))}
                </div>
              </section>
            )}

            <section className="space-y-6">
              <SectionHeading
                title={category && !query ? category : "All sheets"}
                hint={`${filtered.length} sheet${filtered.length === 1 ? "" : "s"}`}
              />
              <div className="space-y-4">
                {(category || query ? filtered : rest).map((sheet) => (
                  <SheetRow key={sheet.id} sheet={sheet} />
                ))}
              </div>
            </section>
          </div>
        )}
      </main>

      <SiteFooter />
    </div>
  );
}

function SectionHeading({ title, hint }: { title: string; hint: string }) {
  return (
    <div className="flex flex-wrap items-baseline justify-between gap-2 border-t border-border pt-8">
      <h2 className="font-display text-3xl">{title}</h2>
      <p className="text-sm text-muted-foreground">{hint}</p>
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
        "rounded-full border border-border px-5 py-2 text-sm transition-all hover:-translate-y-0.5 hover:border-foreground/30",
        active && "border-transparent bg-foreground text-background hover:text-background",
      )}
    >
      {children}
    </button>
  );
}

function SheetProgress({ solved, total }: { solved: number; total: number }) {
  const percent = total > 0 ? Math.round((solved / total) * 100) : 0;
  return (
    <div className="space-y-2">
      <Progress value={percent} className="h-1.5" />
      <p className="flex items-baseline justify-between text-[11px] uppercase tracking-[0.18em] text-muted-foreground">
        <span>
          {solved}/{total} solved
        </span>
        <span className="font-mono tabular-nums">{percent}%</span>
      </p>
    </div>
  );
}

function FeaturedCard({ sheet, index }: { sheet: SheetSummary; index: number }) {
  const progress = sheet.solvedCount;
  return (
    <motion.article
      initial={{ opacity: 0, y: 20 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "-60px" }}
      transition={{ duration: 0.6, delay: index * 0.08, ease: [0.16, 1, 0.3, 1] as const }}
      className="flex flex-col gap-5 rounded-[2rem] border border-border bg-card p-7 soft-shadow transition-transform duration-300 hover:-translate-y-1"
    >
      <div className="flex items-start justify-between gap-3">
        <CategoryPill category={sheet.category} />
        <span className="flex items-center gap-1.5 text-[11px] uppercase tracking-[0.18em] text-muted-foreground">
          <Layers className="size-3.5" />
          {sheet.topicCount} topics
        </span>
      </div>

      <h3 className="text-balance font-display text-2xl leading-tight">{sheet.name}</h3>
      <p className="line-clamp-2 text-sm leading-relaxed text-muted-foreground">
        {sheet.description}
      </p>

      <p className="text-[11px] uppercase tracking-[0.18em] text-muted-foreground">
        {sheet.questionCount} questions
      </p>

      <div className="mt-auto">
        <SheetProgress solved={progress} total={sheet.questionCount} />
      </div>

      <ExploreLink slug={sheet.slug} />
    </motion.article>
  );
}

function SheetRow({ sheet }: { sheet: SheetSummary }) {
  return (
    <div className="flex flex-col gap-5 rounded-[1.75rem] border border-border bg-card px-7 py-6 soft-shadow transition-transform duration-300 hover:-translate-y-0.5 sm:flex-row sm:items-center sm:gap-8">
      <div className="min-w-0 flex-1 space-y-2">
        <div className="flex flex-wrap items-center gap-2.5">
          <h3 className="font-display text-xl">{sheet.name}</h3>
          <CategoryPill category={sheet.category} />
        </div>
        <p className="line-clamp-1 text-sm text-muted-foreground">{sheet.description}</p>
        <p className="text-[11px] uppercase tracking-[0.18em] text-muted-foreground">
          {sheet.questionCount} questions · {sheet.topicCount} topics
        </p>
      </div>

      <div className="w-full shrink-0 sm:w-56">
        <SheetProgress solved={sheet.solvedCount} total={sheet.questionCount} />
      </div>

      <div className="shrink-0">
        <ExploreLink slug={sheet.slug} />
      </div>
    </div>
  );
}

function CategoryPill({ category }: { category: string | null }) {
  return (
    <span className="inline-flex items-center rounded-full border border-border px-3.5 py-1 text-[11px] uppercase tracking-[0.18em] text-muted-foreground">
      {category ?? "Sheets"}
    </span>
  );
}

function ExploreLink({ slug }: { slug: string | null }) {
  if (!slug) {
    return (
      <span className="inline-flex items-center gap-2 rounded-full border border-border px-5 py-2.5 text-sm text-muted-foreground opacity-60">
        Unavailable
      </span>
    );
  }
  return (
    <Link
      to="/sheets/$slug"
      params={{ slug }}
      className="group inline-flex items-center gap-2 rounded-full bg-foreground px-5 py-2.5 text-sm font-medium text-background transition-all hover:-translate-y-0.5 hover:bg-primary"
    >
      Explore
      <ArrowRight className="size-4 transition-transform duration-300 group-hover:translate-x-0.5" />
    </Link>
  );
}

function SheetsSkeleton() {
  return (
    <div className="space-y-16">
      <div className="space-y-6">
        <div className="h-8 w-48 animate-pulse rounded-full bg-primary/10" />
        <div className="grid gap-5 md:grid-cols-3">
          {[0, 1, 2].map((i) => (
            <div key={i} className="space-y-4 rounded-[2rem] border border-border bg-card p-7">
              <Skeleton className="h-5 w-24 rounded-full" />
              <Skeleton className="h-7 w-3/4" />
              <Skeleton className="h-4 w-full" />
              <Skeleton className="h-4 w-2/3" />
              <Skeleton className="h-2 w-full rounded-full" />
              <Skeleton className="h-10 w-32 rounded-full" />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
