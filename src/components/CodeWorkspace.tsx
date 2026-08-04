import { lazy, Suspense, useEffect, useMemo, useState } from "react";
import { CheckCircle2, Play, RotateCcw, StickyNote, Timer as TimerIcon } from "lucide-react";
import { cn } from "@/lib/utils";
import type { Question } from "@/data/questions";

const MonacoEditor = lazy(() =>
  import("@monaco-editor/react").then((m) => ({ default: m.default })),
);

interface Props {
  question: Question;
  solved: boolean;
  onSubmit: () => void;
  initialNotes?: string;
  onSaveNotes?: (content: string) => void;
}

const LANGUAGES = ["javascript", "typescript", "python", "java", "cpp"] as const;

export function CodeWorkspace({
  question,
  solved,
  onSubmit,
  initialNotes = "",
  onSaveNotes,
}: Props) {
  const [code, setCode] = useState(question.starter);
  const [language, setLanguage] = useState<(typeof LANGUAGES)[number]>("javascript");
  const [output, setOutput] = useState<{ tone: "ok" | "warn" | "err"; lines: string[] } | null>(null);
  const [notes, setNotes] = useState(initialNotes);
  const [showNotes, setShowNotes] = useState(false);
  const [seconds, setSeconds] = useState(0);
  const [running, setRunning] = useState(true);

  useEffect(() => {
    setCode(question.starter);
    setOutput(null);
    setSeconds(0);
    setRunning(true);
  }, [question.id, question.starter]);

  useEffect(() => {
    setNotes(initialNotes);
  }, [question.id, initialNotes]);

  // Debounced autosave of the scratchpad.
  useEffect(() => {
    if (!onSaveNotes || notes === initialNotes) return;
    const id = setTimeout(() => onSaveNotes(notes), 900);
    return () => clearTimeout(id);
  }, [notes, initialNotes, onSaveNotes]);


  useEffect(() => {
    if (!running) return;
    const id = setInterval(() => setSeconds((s) => s + 1), 1000);
    return () => clearInterval(id);
  }, [running]);

  const clock = useMemo(() => {
    const m = Math.floor(seconds / 60)
      .toString()
      .padStart(2, "0");
    const s = (seconds % 60).toString().padStart(2, "0");
    return `${m}:${s}`;
  }, [seconds]);

  const run = () => {
    if (language !== "javascript" && language !== "typescript") {
      setOutput({
        tone: "warn",
        lines: [`Local execution supports JavaScript only. Switch language to dry-run ${language} logic mentally.`],
      });
      return;
    }
    const logs: string[] = [];
    try {
      const sandboxConsole = { log: (...args: unknown[]) => logs.push(args.map(String).join(" ")) };
      // eslint-disable-next-line no-new-func
      const fn = new Function("console", `"use strict";\n${code}`);
      fn(sandboxConsole);
      setOutput({
        tone: "ok",
        lines: logs.length ? logs : ["Compiled with no runtime errors. Add console.log calls to inspect output."],
      });
    } catch (error) {
      setOutput({ tone: "err", lines: [String(error)] });
    }
  };

  const submit = () => {
    setRunning(false);
    onSubmit();
    setOutput({
      tone: "ok",
      lines: [`Submitted in ${clock}.`, "Reference approach:", question.expected],
    });
  };

  return (
    <div className="overflow-hidden rounded-[2rem] border border-border bg-card soft-shadow">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border px-5 py-4">
        <div className="flex flex-wrap items-center gap-1.5">
          {LANGUAGES.map((lang) => (
            <button
              key={lang}
              onClick={() => setLanguage(lang)}
              className={cn(
                "rounded-full px-3.5 py-1.5 font-mono text-xs transition-colors",
                language === lang
                  ? "bg-foreground text-background"
                  : "text-muted-foreground hover:bg-secondary hover:text-foreground",
              )}
            >
              {lang}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => setRunning((r) => !r)}
            className="inline-flex items-center gap-2 rounded-full border border-border px-3.5 py-1.5 font-mono text-xs tabular-nums"
          >
            <TimerIcon className={cn("size-3.5", running ? "text-accent" : "text-muted-foreground")} />
            {clock}
          </button>
          <button
            onClick={() => setShowNotes((s) => !s)}
            className={cn(
              "inline-flex items-center gap-2 rounded-full border border-border px-3.5 py-1.5 text-xs transition-colors",
              showNotes ? "bg-secondary text-foreground" : "text-muted-foreground hover:text-foreground",
            )}
          >
            <StickyNote className="size-3.5" /> Notes
          </button>
          <button
            onClick={() => setCode(question.starter)}
            className="inline-flex items-center gap-2 rounded-full border border-border px-3.5 py-1.5 text-xs text-muted-foreground transition-colors hover:text-foreground"
          >
            <RotateCcw className="size-3.5" /> Reset
          </button>
        </div>
      </div>

      <div className={cn("grid", showNotes ? "lg:grid-cols-[1.6fr_1fr]" : "grid-cols-1")}>
        <div className="min-h-[380px] border-border lg:border-r">
          <Suspense
            fallback={
              <div className="flex h-[380px] items-center justify-center text-sm text-muted-foreground">
                Loading editor…
              </div>
            }
          >
            <MonacoEditor
              height="440px"
              theme="vs"
              language={language}
              value={code}
              onChange={(value) => setCode(value ?? "")}
              options={{
                fontSize: 13,
                fontFamily: "IBM Plex Mono, monospace",
                minimap: { enabled: false },
                scrollBeyondLastLine: false,
                padding: { top: 22, bottom: 22 },
                smoothScrolling: true,
                roundedSelection: true,
                automaticLayout: true,
                renderLineHighlight: "none",
              }}
            />
          </Suspense>
        </div>

        {showNotes && (
          <div className="p-5">
            <p className="eyebrow">Scratchpad</p>
            <textarea
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Edge cases, complexity, follow-up questions…"
              className="mt-4 h-[380px] w-full resize-none rounded-3xl border border-border bg-secondary/40 p-5 font-mono text-xs leading-relaxed outline-none transition-colors placeholder:text-muted-foreground/70 focus:border-foreground/25"
            />
          </div>
        )}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border px-5 py-4">
        <div className="eyebrow">{solved ? "Marked as solved" : "Unsolved"}</div>
        <div className="flex gap-2">
          <button
            onClick={run}
            className="inline-flex items-center gap-2 rounded-full border border-border px-6 py-2.5 text-sm transition-all hover:-translate-y-0.5 hover:border-foreground/30"
          >
            <Play className="size-4" /> Run
          </button>
          <button
            onClick={submit}
            className="inline-flex items-center gap-2 rounded-full bg-foreground px-6 py-2.5 text-sm font-medium text-background transition-all hover:-translate-y-0.5 hover:bg-primary"
          >
            <CheckCircle2 className="size-4" /> Submit
          </button>
        </div>
      </div>

      {output && (
        <div className="border-t border-border bg-secondary/50 px-5 py-5">
          <p className="eyebrow">Console</p>
          <div
            className={cn(
              "mt-3 space-y-1.5 font-mono text-xs leading-relaxed",
              output.tone === "ok" && "text-success",
              output.tone === "warn" && "text-warning",
              output.tone === "err" && "text-destructive",
            )}
          >
            {output.lines.map((line, i) => (
              <p key={i} className="whitespace-pre-wrap break-words">
                {line}
              </p>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
