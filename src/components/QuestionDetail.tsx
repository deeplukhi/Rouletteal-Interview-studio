import { Fragment } from "react";
import { ArrowDownRight, Building2, ExternalLink, Layers, RefreshCw, Tag } from "lucide-react";
import { QuestionActions } from "@/components/QuestionActions";
import { AnswerView } from "@/components/AnswerView";
import { cn } from "@/lib/utils";
import type { Example, Question } from "@/data/questions";

interface Props {
  question: Question;
  /** Replaces the current question with a fresh random draw, in place. */
  onDrawAgain?: () => void;
}

const tone: Record<string, string> = {
  Easy: "border-success/40 text-success",
  Medium: "border-warning/50 text-warning",
  Hard: "border-destructive/40 text-destructive",
};

const hairline: Record<string, string> = {
  Easy: "bg-success",
  Medium: "bg-warning",
  Hard: "bg-destructive",
};

/** Renders `inline code` spans inside the prompt instead of raw backticks. */
function renderPrompt(prompt: string) {
  return prompt.split("`").map((part, i) =>
    i % 2 === 1 ? (
      <code
        key={i}
        className="rounded-md border border-border bg-secondary/60 px-1.5 py-0.5 font-mono text-[0.85em] text-foreground"
      >
        {part}
      </code>
    ) : (
      <Fragment key={i}>{part}</Fragment>
    ),
  );
}

export function QuestionDetail({ question, onDrawAgain }: Props) {
  const hasExamples = question.examples.length > 0;
  const hasConstraints = question.constraints.length > 0;
  const hasMeta =
    question.sheets.length > 0 || question.topics.length > 0 || question.companies.length > 0;

  return (
    <article className="relative w-full overflow-hidden rounded-[2rem] border border-border bg-card soft-shadow">
      <span
        aria-hidden
        className={cn("absolute inset-x-0 top-0 h-0.5", hairline[question.difficulty])}
      />

      <div className="p-8 sm:p-12">
        <header className="flex flex-wrap items-start justify-between gap-6">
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

          <div className="flex shrink-0 flex-col items-stretch gap-3">
            <QuestionActions questionId={question.id} size="lg" className="shrink-0" />
            {question.modelAnswer && (
              <AnswerView
                title={question.title}
                answer={question.modelAnswer}
                category={question.category}
              />
            )}
            {question.sourceUrl && (
              <a
                href={question.sourceUrl}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center justify-center gap-2 rounded-full border border-border bg-card px-5 py-2.5 text-sm transition-all hover:-translate-y-0.5 hover:border-foreground/30"
              >
                <ExternalLink className="size-4" />
                View problem
              </a>
            )}
          </div>
        </header>

        <div className="mt-8">
          <p className="eyebrow">The brief</p>
          <p className="mt-3 max-w-3xl text-pretty text-lg leading-relaxed text-muted-foreground">
            {renderPrompt(question.prompt)}
          </p>
        </div>

        {hasExamples && (
          <section className="mt-10">
            <p className="eyebrow">Sample cases</p>
            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              {question.examples.map((example, i) => (
                <ExampleCard key={i} index={i} example={example} />
              ))}
            </div>
          </section>
        )}

        {hasConstraints && (
          <section className="mt-10">
            <p className="eyebrow">Constraints</p>
            <ul className="mt-4 grid gap-x-10 gap-y-2.5 rounded-2xl border border-border bg-secondary/40 px-6 py-5 font-mono text-xs leading-relaxed sm:grid-cols-2">
              {question.constraints.map((c) => (
                <li key={c} className="flex gap-3">
                  <span aria-hidden className="text-accent">
                    —
                  </span>
                  <span className="min-w-0 break-words text-foreground/80">{c}</span>
                </li>
              ))}
            </ul>
          </section>
        )}

        {hasMeta && (
          <div className="mt-12 grid gap-6 border-t border-border pt-8 sm:grid-cols-3">
            {question.sheets.length > 0 && (
              <Meta
                icon={<Layers className="size-3.5" />}
                label="Sheets"
                values={question.sheets}
              />
            )}
            {question.topics.length > 0 && (
              <Meta icon={<Tag className="size-3.5" />} label="Topics" values={question.topics} />
            )}
            {question.companies.length > 0 && (
              <Meta
                icon={<Building2 className="size-3.5" />}
                label="Companies"
                values={question.companies}
              />
            )}
          </div>
        )}
      </div>

      {onDrawAgain && (
        <div className="flex flex-col items-center justify-between gap-4 border-t border-border bg-secondary/30 px-8 py-6 sm:flex-row sm:px-12">
          <p className="text-sm text-muted-foreground">
            Not your moment? Swap it for a fresh question from the pool.
          </p>
          <button
            onClick={onDrawAgain}
            className="group inline-flex items-center gap-2 rounded-full border border-border bg-card px-6 py-2.5 text-sm transition-all hover:-translate-y-0.5 hover:border-foreground/30"
          >
            <RefreshCw className="size-4 transition-transform duration-500 group-hover:rotate-180" />
            Draw another
          </button>
        </div>
      )}
    </article>
  );
}

function ExampleCard({ index, example }: { index: number; example: Example }) {
  return (
    <figure className="overflow-hidden rounded-3xl border border-border bg-secondary/50">
      <figcaption className="flex items-center justify-between border-b border-border/70 bg-secondary/40 px-5 py-3">
        <span className="eyebrow">Case {String(index + 1).padStart(2, "0")}</span>
        <ArrowDownRight aria-hidden className="size-3.5 text-muted-foreground/60" />
      </figcaption>
      <div className="p-5 font-mono text-xs leading-relaxed">
        <p className="eyebrow">Input</p>
        <p className="mt-1.5 break-words text-foreground">{example.input}</p>
        <p className="mt-4 eyebrow">Output</p>
        <p className="mt-1.5 break-words text-primary">{example.output}</p>
        {example.note && (
          <p className="mt-4 border-t border-border/70 pt-3 text-muted-foreground">
            {example.note}
          </p>
        )}
      </div>
    </figure>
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
