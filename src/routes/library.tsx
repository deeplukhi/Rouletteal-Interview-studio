import { createFileRoute, Link } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { motion } from "motion/react";
import { Check, Circle, FolderPlus, Search, Trash2 } from "lucide-react";
import { SiteFooter, SiteHeader, PageIntro } from "@/components/SiteHeader";
import { QuestionActions } from "@/components/QuestionActions";
import { useUserData } from "@/hooks/useUserData";
import { useCollections } from "@/lib/collections";
import { matchesQuery } from "@/lib/search";
import { QUESTIONS, type Question } from "@/data/questions";
import { cn } from "@/lib/utils";


export const Route = createFileRoute("/library")({
  head: () => ({
    meta: [
      { title: "Library — Saved Interview Questions" },
      {
        name: "description",
        content:
          "Your favourites, bookmarks, revision list, solved and unsolved questions plus custom collections in one editorial library.",
      },
      { property: "og:title", content: "Library — Saved Interview Questions" },
      {
        property: "og:description",
        content:
          "Favourites, bookmarks, revision, solved, unsolved and custom collections — organised beautifully.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: LibraryPage,
});

type TabId = "favorites" | "bookmarks" | "revision" | "solved" | "unsolved" | "collections";

const TABS: { id: TabId; label: string }[] = [
  { id: "favorites", label: "Favorites" },
  { id: "bookmarks", label: "Bookmarks" },
  { id: "revision", label: "Revision" },
  { id: "solved", label: "Solved" },
  { id: "unsolved", label: "Unsolved" },
  { id: "collections", label: "Collections" },
];

function LibraryPage() {
  const { profile, solved } = useUserData();
  const store = useCollections();
  const [tab, setTab] = useState<TabId>("favorites");
  const [newCollection, setNewCollection] = useState("");
  const [query, setQuery] = useState("");

  const solvedIds = useMemo(() => solved.map((s) => s.question_id), [solved]);
  const byId = useMemo(() => new Map(QUESTIONS.map((q) => [q.id, q])), []);
  const pick = (ids: string[]) => ids.map((id) => byId.get(id)).filter(Boolean) as Question[];
  const search = (items: Question[]) => items.filter((q) => matchesQuery(q, query));

  const lists: Record<Exclude<TabId, "collections">, Question[]> = {
    favorites: search(pick(store.favorites)),
    bookmarks: search(pick(store.bookmarks)),
    revision: search(pick(store.revision)),
    solved: search(pick(solvedIds)),
    unsolved: search(QUESTIONS.filter((q) => !solvedIds.includes(q.id))),
  };

  const counts: Record<TabId, number> = {
    favorites: lists.favorites.length,
    bookmarks: lists.bookmarks.length,
    revision: lists.revision.length,
    solved: lists.solved.length,
    unsolved: lists.unsolved.length,
    collections: store.collections.length,
  };


  return (
    <div className="min-h-screen overflow-x-hidden bg-background">
      <SiteHeader profile={profile} />
      <PageIntro
        eyebrow="Chapter 05 · Library"
        title="Everything you've saved, shelved neatly."
        subtitle="Favourites, bookmarks, revision picks, your solved history and collections you curate yourself."
      />

      <main className="mx-auto max-w-6xl px-6 pb-28">
        <label className="mb-6 flex items-center gap-3 rounded-full border border-border bg-card px-6 py-3 soft-shadow">
          <Search className="size-4 shrink-0 text-muted-foreground" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search by question, topic, company, sheet or difficulty…"
            className="w-full bg-transparent text-sm outline-none placeholder:text-muted-foreground"
          />
        </label>

        <div className="flex flex-wrap gap-2.5">
          {TABS.map((t) => (
            <button
              key={t.id}
              onClick={() => setTab(t.id)}
              className={cn(
                "rounded-full border border-border px-5 py-2 text-sm transition-all hover:-translate-y-0.5 hover:border-foreground/30",
                tab === t.id && "border-transparent bg-foreground text-background",
              )}
            >
              {t.label}
              <span className="ml-2 font-mono text-[11px] tabular-nums opacity-60">
                {counts[t.id]}
              </span>
            </button>
          ))}
        </div>


        <motion.div
          key={tab}
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
          className="mt-10"
        >
          {tab === "collections" ? (
            <div className="space-y-6">
              <div className="flex flex-wrap items-center gap-3 rounded-[2rem] border border-border bg-card p-6 soft-shadow">
                <input
                  value={newCollection}
                  onChange={(e) => setNewCollection(e.target.value)}
                  placeholder="Name a new collection — e.g. Graph week"
                  className="min-w-0 flex-1 rounded-full border border-border bg-background px-5 py-2.5 text-sm outline-none focus:border-foreground/30"
                />
                <button
                  onClick={() => {
                    store.createCollection(newCollection);
                    setNewCollection("");
                  }}
                  className="flex items-center gap-2 rounded-full bg-foreground px-5 py-2.5 text-sm text-background transition-all hover:-translate-y-0.5 hover:bg-primary"
                >
                  <FolderPlus className="size-4" /> Create
                </button>
              </div>

              {store.collections.length === 0 && <Empty label="No collections yet." />}

              {store.collections.map((c) => (
                <div
                  key={c.id}
                  className="rounded-[2rem] border border-border bg-card p-8 soft-shadow"
                >
                  <div className="flex items-center justify-between gap-4">
                    <h2 className="font-display text-2xl">{c.name}</h2>
                    <button
                      onClick={() => store.removeCollection(c.id)}
                      className="flex items-center gap-2 rounded-full border border-border px-4 py-1.5 text-xs text-muted-foreground transition-colors hover:border-foreground/30 hover:text-foreground"
                    >
                      <Trash2 className="size-3.5" /> Remove
                    </button>
                  </div>
                  <div className="mt-6 space-y-3">
                    {pick(c.questionIds).map((q) => (
                      <Row key={q.id} q={q} store={store} solvedIds={solvedIds} />
                    ))}
                    {c.questionIds.length === 0 && (
                      <p className="text-sm text-muted-foreground">
                        Empty — add questions from any list below using the collection buttons.
                      </p>
                    )}
                  </div>
                  <details className="mt-6 border-t border-border pt-5">
                    <summary className="cursor-pointer text-sm text-muted-foreground">
                      Add questions
                    </summary>
                    <div className="mt-4 grid max-h-64 gap-2 overflow-y-auto pr-2">
                      {QUESTIONS.map((q) => (
                        <button
                          key={q.id}
                          onClick={() => store.toggleInCollection(c.id, q.id)}
                          className={cn(
                            "flex items-center justify-between gap-3 rounded-2xl border border-border px-4 py-2 text-left text-sm transition-colors hover:border-foreground/30",
                            c.questionIds.includes(q.id) && "bg-secondary",
                          )}
                        >
                          <span className="truncate">{q.title}</span>
                          <span className="shrink-0 text-xs text-muted-foreground">
                            {q.difficulty}
                          </span>
                        </button>
                      ))}
                    </div>
                  </details>
                </div>
              ))}
            </div>
          ) : (
            <div className="space-y-3">
              {lists[tab].length === 0 && <Empty label="Nothing here yet." />}
              {lists[tab].map((q) => (
                <Row key={q.id} q={q} store={store} solvedIds={solvedIds} />
              ))}
            </div>
          )}
        </motion.div>
      </main>

      <SiteFooter />
    </div>
  );
}

function Empty({ label }: { label: string }) {
  return (
    <div className="flex flex-col items-center gap-3 rounded-[2rem] border border-border bg-card px-8 py-20 text-center soft-shadow">
      <h2 className="font-display text-3xl">{label}</h2>
      <p className="max-w-md text-pretty leading-relaxed text-muted-foreground">
        Draw a question on the home page and mark it as favourite, bookmark or revision — it lands
        right here.
      </p>
      <Link
        to="/"
        className="mt-3 rounded-full border border-border px-6 py-2.5 text-sm transition-all hover:-translate-y-0.5 hover:border-foreground/30"
      >
        Go practice
      </Link>
    </div>
  );
}

function Row({
  q,
  store,
  solvedIds,
}: {
  q: Question;
  store: ReturnType<typeof useCollections>;
  solvedIds: string[];
}) {
  const isSolved = solvedIds.includes(q.id);
  return (
    <div className="flex flex-wrap items-center justify-between gap-4 rounded-[1.75rem] border border-border bg-card px-6 py-5 soft-shadow transition-transform duration-300 hover:-translate-y-0.5">
      <div className="min-w-0">
        <p className="truncate font-display text-xl">{q.title}</p>
        <p className="mt-1 text-xs uppercase tracking-[0.18em] text-muted-foreground">
          {q.difficulty} · {q.topics.slice(0, 2).join(", ")}
        </p>
      </div>
      <div className="flex items-center gap-2">
        <span className="flex items-center gap-1.5 rounded-full border border-border px-3 py-1.5 text-xs text-muted-foreground">
          {isSolved ? <Check className="size-3.5" /> : <Circle className="size-3.5" />}
          {isSolved ? "Solved" : "Unsolved"}
        </span>
        <IconToggle
          active={store.favorites.includes(q.id)}
          onClick={() => store.toggleFavorite(q.id)}
          label="Favorite"
        >
          <Heart className="size-4" />
        </IconToggle>
        <IconToggle
          active={store.bookmarks.includes(q.id)}
          onClick={() => store.toggleBookmark(q.id)}
          label="Bookmark"
        >
          <Bookmark className="size-4" />
        </IconToggle>
        <IconToggle
          active={store.revision.includes(q.id)}
          onClick={() => store.toggleRevision(q.id)}
          label="Revision"
        >
          <RotateCcw className="size-4" />
        </IconToggle>
      </div>
    </div>
  );
}

function IconToggle({
  active,
  onClick,
  label,
  children,
}: {
  active: boolean;
  onClick: () => void;
  label: string;
  children: React.ReactNode;
}) {
  return (
    <button
      onClick={onClick}
      aria-label={label}
      title={label}
      className={cn(
        "flex size-9 items-center justify-center rounded-full border border-border transition-all hover:-translate-y-0.5 hover:border-foreground/30",
        active && "border-transparent bg-foreground text-background",
      )}
    >
      {children}
    </button>
  );
}
