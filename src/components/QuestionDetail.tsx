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
  Medium: "border-warning/40 text-warning",
  Hard: "border-destructive/40 text-destructive",
};

export function QuestionDetail({ question, bookmarked, onToggleBookmark }: Props) {
  return (
    <div className="glass rounded-3xl p-6 sm:p-8">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="space-y-3">
          <div className="flex flex-wrap items-center gap-2">
            <span
              className={cn(
                "rounded-full border px-3 py-1 font-mono text-[11px] uppercase tracking-widest",
                tone[question.difficulty],
              )}
            >
              {question.difficulty}
            </span>
            <span className="rounded-full border border-border px-3 py-1 font-mono text-[11px] uppercase tracking-widest text-muted-foreground">
              {question.category}
            </span>
          </div>
          <h3 className="text-2xl font-semibold tracking-tight sm:text-3xl">{question.title}</h3>
        </div>

        <button
          onClick={onToggleBookmark}
          className={cn(
            "glass inline-flex items-center gap-2 rounded-full px-4 py-2 text-sm transition-colors",
            bookmarked ? "text-accent" : "text-muted-foreground hover:text-foreground",
          )}
        >
          {bookmarked ? <BookmarkCheck className="size-4" /> : <Bookmark className="size-4" />}
          {bookmarked ? "Saved" : "Bookmark"}
        </button>
      </div>

      <p className="mt-6 max-w-3xl text-pretty leading-relaxed text-muted-foreground">
        {question.prompt}
      </p>

      {question.examples && question.examples.length > 0 && (
        <div className="mt-6 grid gap-3 sm:grid-cols-2">
          {question.examples.map((example, i) => (
            <div key={i} className="rounded-2xl border border-border bg-white/[0.03] p-4 font-mono text-xs">
              <p className="text-muted-foreground">Input</p>
              <p className="mt-1 break-words text-foreground">{example.input}</p>
              <p className="mt-3 text-muted-foreground">Output</p>
              <p className="mt-1 text-primary">{example.output}</p>
              {example.note && <p className="mt-3 text-muted-foreground/80">{example.note}</p>}
            </div>
          ))}
        </div>
      )}

      {question.constraints && (
        <ul className="mt-6 space-y-1.5 font-mono text-xs text-muted-foreground">
          {question.constraints.map((c) => (
            <li key={c} className="flex gap-2">
              <span className="text-primary">▸</span>
              {c}
            </li>
          ))}
        </ul>
      )}

      <div className="mt-8 grid gap-4 border-t border-border pt-6 sm:grid-cols-3">
        <Meta icon={<Layers className="size-3.5" />} label="Sheets" values={question.sheets} />
        <Meta icon={<Tag className="size-3.5" />} label="Topics" values={question.topics} />
        <Meta icon={<Building2 className="size-3.5" />} label="Companies" values={question.companies} />
      </div>
    </div>
  );
}

function Meta({ icon, label, values }: { icon: React.ReactNode; label: string; values: string[] }) {
  return (
    <div>
      <p className="flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-[0.2em] text-muted-foreground">
        {icon}
        {label}
      </p>
      <p className="mt-2 text-sm text-foreground/80">{values.join(" · ")}</p>
    </div>
  );
}
