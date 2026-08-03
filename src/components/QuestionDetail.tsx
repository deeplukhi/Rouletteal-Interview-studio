import { Bookmark, BookmarkCheck, Building2, Layers, Tag } from "lucide-react";
import { cn } from "@/lib/utils";
import type { Question } from "@/data/questions";

interface Props {
  question: Question;
  bookmarked: boolean;
  onToggleBookmark: () => void;
}

const tone: Record<string, string> = {
  Easy: "border-success/40 text-success",
  Medium: "border-warning/50 text-warning",
  Hard: "border-destructive/40 text-destructive",
};

export function QuestionDetail({ question, bookmarked, onToggleBookmark }: Props) {
  return (
    <article className="rounded-[2rem] border border-border bg-card p-8 soft-shadow sm:p-12">
      <div className="flex flex-wrap items-start justify-between gap-6">
        <div className="space-y-5">
          <div className="flex flex-wrap items-center gap-2">
            <span
              className={cn(
                "rounded-full border px-3.5 py-1 text-[11px] uppercase tracking-[0.18em]",
                tone[question.difficulty],
              )}
            >
              {question.difficulty}
            </span>
            <span className="rounded-full border border-border px-3.5 py-1 text-[11px] uppercase tracking-[0.18em] text-muted-foreground">
              {question.category}
            </span>
          </div>
          <h3 className="max-w-2xl text-balance font-display text-3xl leading-tight sm:text-4xl">
            {question.title}
          </h3>
        </div>

        <button
          onClick={onToggleBookmark}
          className={cn(
            "inline-flex items-center gap-2 rounded-full border border-border px-5 py-2.5 text-sm transition-all hover:-translate-y-0.5",
            bookmarked ? "bg-accent text-accent-foreground border-transparent" : "text-muted-foreground hover:text-foreground",
          )}
        >
          {bookmarked ? <BookmarkCheck className="size-4" /> : <Bookmark className="size-4" />}
          {bookmarked ? "Saved" : "Bookmark"}
        </button>
      </div>

      <p className="mt-8 max-w-3xl text-pretty text-lg leading-relaxed text-muted-foreground">
        {question.prompt}
      </p>

      {question.examples && question.examples.length > 0 && (
        <div className="mt-10 grid gap-4 sm:grid-cols-2">
          {question.examples.map((example, i) => (
            <div key={i} className="rounded-3xl border border-border bg-secondary/50 p-6 font-mono text-xs">
              <p className="eyebrow">Input</p>
              <p className="mt-2 break-words text-foreground">{example.input}</p>
              <p className="mt-4 eyebrow">Output</p>
              <p className="mt-2 text-primary">{example.output}</p>
              {example.note && <p className="mt-4 text-muted-foreground">{example.note}</p>}
            </div>
          ))}
        </div>
      )}

      {question.constraints && (
        <ul className="mt-8 space-y-2 font-mono text-xs text-muted-foreground">
          {question.constraints.map((c) => (
            <li key={c} className="flex gap-3">
              <span className="text-accent">—</span>
              {c}
            </li>
          ))}
        </ul>
      )}

      <div className="mt-12 grid gap-6 border-t border-border pt-8 sm:grid-cols-3">
        <Meta icon={<Layers className="size-3.5" />} label="Sheets" values={question.sheets} />
        <Meta icon={<Tag className="size-3.5" />} label="Topics" values={question.topics} />
        <Meta icon={<Building2 className="size-3.5" />} label="Companies" values={question.companies} />
      </div>
    </article>
  );
}

function Meta({ icon, label, values }: { icon: React.ReactNode; label: string; values: string[] }) {
  return (
    <div>
      <p className="flex items-center gap-2 eyebrow">
        {icon}
        {label}
      </p>
      <p className="mt-3 text-sm leading-relaxed text-foreground/80">{values.join(" · ")}</p>
    </div>
  );
}
