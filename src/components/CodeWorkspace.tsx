import { lazy, Suspense, useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  CheckCircle2,
  Clock,
  Maximize2,
  Minimize2,
  Play,
  RotateCcw,
  StickyNote,
  Wand2,
} from "lucide-react";
import { cn } from "@/lib/utils";
import type { Question } from "@/data/questions";

const MonacoEditor = lazy(() =>
  import("@monaco-editor/react").then((m) => ({ default: m.default })),
);

export interface SolvePayload {
  timeSeconds: number;
  language: string;
  result: string;
}

interface Props {
  question: Question;
  solved: boolean;
  onSolved: (payload: SolvePayload) => void;
  initialNotes?: string;
  onSaveNotes?: (content: string) => void;
  initialCode?: string | undefined;
  initialLanguage?: string | undefined;
  initialSeconds?: number | undefined;
  onPersist?: (state: { code: string; language: string; seconds: number }) => void;
}

const LANGUAGES = ["javascript", "typescript", "python", "java", "cpp"] as const;
const FONT_SIZES = [12, 13, 14, 16, 18] as const;
const THEMES = [
  { id: "vs", label: "Light" },
  { id: "vs-dark", label: "Dark" },
] as const;

const draftKey = (id: string) => `rouletteal.draft.${id}`;

export function CodeWorkspace({
  question,
  solved,
  onSolved,
  initialNotes = "",
  onSaveNotes,
  initialCode,
  initialLanguage,
  initialSeconds = 0,
  onPersist,
}: Props) {
  const [code, setCode] = useState(initialCode ?? question.starter);
  const [language, setLanguage] = useState<(typeof LANGUAGES)[number]>(
    (initialLanguage as (typeof LANGUAGES)[number] | undefined) ?? "javascript",
  );
  const [fontSize, setFontSize] = useState<number>(13);
  const [theme, setTheme] = useState<(typeof THEMES)[number]["id"]>("vs");
  const [fullscreen, setFullscreen] = useState(false);
  const [savedAt, setSavedAt] = useState<string | null>(null);
  const [output, setOutput] = useState<{ tone: "ok" | "warn" | "err"; lines: string[] } | null>(
    null,
  );
  const [notes, setNotes] = useState(initialNotes);
  const [showNotes, setShowNotes] = useState(false);
  const [seconds, setSeconds] = useState(initialSeconds);
  const editorRef = useRef<{ getAction: (id: string) => { run: () => void } | null } | null>(null);
  const hasEditedNoteRef = useRef(false);
  const hydrationKey = question.id;

  // Restore the saved draft (or any local draft) whenever the question changes.
  useEffect(() => {
    let restored: string | null = initialCode ?? null;
    if (!restored) {
      try {
        restored = window.localStorage.getItem(draftKey(question.id));
      } catch {
        restored = null;
      }
    }
    setCode(restored ?? question.starter);
    if (initialLanguage) setLanguage(initialLanguage as (typeof LANGUAGES)[number]);
    setOutput(null);
    setSavedAt(null);
    setSeconds(initialSeconds);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [hydrationKey]);

  // Debounced autosave of the code draft.
  useEffect(() => {
    const id = setTimeout(() => {
      try {
        window.localStorage.setItem(draftKey(question.id), code);
        setSavedAt(new Date().toLocaleTimeString());
      } catch {
        /* storage unavailable */
      }
    }, 800);
    return () => clearTimeout(id);
  }, [code, question.id]);

  // Debounced persistence of the live draft state.
  useEffect(() => {
    if (!onPersist) return;
    const id = setTimeout(() => onPersist({ code, language, seconds }), 1000);
    return () => clearTimeout(id);
  }, [code, language, seconds, onPersist]);

  useEffect(() => {
    hasEditedNoteRef.current = false;
    setNotes(initialNotes);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [question.id]);

  useEffect(() => {
    if (!hasEditedNoteRef.current) {
      setNotes(initialNotes);
    }
  }, [initialNotes]);

  // Debounced autosave of the scratchpad.
  useEffect(() => {
    if (!onSaveNotes || notes === initialNotes) return;
    const id = setTimeout(() => onSaveNotes(notes), 900);
    return () => clearTimeout(id);
  }, [notes, initialNotes, onSaveNotes]);

  // Quietly track time spent on this question so it can be saved to history.
  useEffect(() => {
    const id = setInterval(() => setSeconds((s) => s + 1), 1000);
    return () => clearInterval(id);
  }, []);

  useEffect(() => {
    if (!fullscreen) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setFullscreen(false);
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [fullscreen]);

  const clock = useMemo(() => {
    const m = Math.floor(seconds / 60)
      .toString()
      .padStart(2, "0");
    const s = (seconds % 60).toString().padStart(2, "0");
    return `${m}:${s}`;
  }, [seconds]);

  const format = useCallback(() => {
    editorRef.current?.getAction("editor.action.formatDocument")?.run();
  }, []);

  const run = () => {
    if (language !== "javascript" && language !== "typescript") {
      setOutput({
        tone: "warn",
        lines: [
          `Local execution supports JavaScript only. Switch language to dry-run ${language} logic mentally.`,
        ],
      });
      return;
    }
    const logs: string[] = [];
    try {
      const sandboxConsole = { log: (...args: unknown[]) => logs.push(args.map(String).join(" ")) };

      const fn = new Function("console", `"use strict";\n${code}`);
      fn(sandboxConsole);
      setOutput({
        tone: "ok",
        lines: logs.length
          ? logs
          : ["Compiled with no runtime errors. Add console.log calls to inspect output."],
      });
      return true;
    } catch (error) {
      setOutput({ tone: "err", lines: [String(error)] });
      return false;
    }
  };

  const markSolved = () => {
    onSolved({ timeSeconds: seconds, language, result: "Practice · Completed" });
    setOutput({
      tone: "ok",
      lines: ["Marked as solved.", "Reference approach:", question.expected],
    });
  };

  const chip =
    "inline-flex items-center gap-2 rounded-full border border-border px-3.5 py-1.5 text-xs text-muted-foreground transition-colors hover:text-foreground";
  const notesPanel = (
    <div
      className={cn(
        "min-w-0 p-5",
        fullscreen ? "h-full min-h-0 overflow-y-auto lg:border-l" : "border-b border-border",
      )}
    >
      <p className="eyebrow">Scratchpad</p>
      <textarea
        value={notes}
        onChange={(e) => {
          hasEditedNoteRef.current = true;
          setNotes(e.target.value);
        }}
        placeholder="Edge cases, complexity, follow-up questions…"
        className="mt-4 h-[380px] w-full max-w-full resize-none rounded-lg border border-border bg-secondary/40 p-5 font-mono text-xs leading-relaxed outline-none transition-colors placeholder:text-muted-foreground/70 focus:border-foreground/25"
      />
    </div>
  );

  return (
    <div
      className={cn(
        "overflow-hidden rounded-lg border border-border bg-card soft-shadow",
        fullscreen && "fixed inset-0 z-50 flex flex-col rounded-none border-0",
      )}
    >
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border px-5 py-4">
        <div className="flex flex-wrap items-center gap-1.5">
          {LANGUAGES.map((lang) => (
            <button
              key={lang}
              onClick={() => setLanguage(lang)}
              className={cn(
                "rounded-md px-3.5 py-1.5 font-mono text-xs transition-colors",
                language === lang
                  ? "bg-foreground text-background"
                  : "text-muted-foreground hover:bg-secondary hover:text-foreground",
              )}
            >
              {lang}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <span
            className="inline-flex items-center gap-2 rounded-md border border-border px-3.5 py-1.5 font-mono text-xs tabular-nums text-muted-foreground"
            title="Time spent on this question"
          >
            <Clock className="size-3.5 text-accent" />
            {clock}
          </span>

          <select
            value={fontSize}
            onChange={(e) => setFontSize(Number(e.target.value))}
            aria-label="Font size"
            className="rounded-md border border-border bg-transparent px-3.5 py-1.5 font-mono text-xs text-muted-foreground outline-none"
          >
            {FONT_SIZES.map((size) => (
              <option key={size} value={size}>
                {size}px
              </option>
            ))}
          </select>

          <select
            value={theme}
            onChange={(e) => setTheme(e.target.value as (typeof THEMES)[number]["id"])}
            aria-label="Editor theme"
            className="rounded-md border border-border bg-transparent px-3.5 py-1.5 text-xs text-muted-foreground outline-none"
          >
            {THEMES.map((t) => (
              <option key={t.id} value={t.id}>
                {t.label}
              </option>
            ))}
          </select>

          <button onClick={format} className={chip}>
            <Wand2 className="size-3.5" /> Format
          </button>

          <button
            onClick={() => setShowNotes((s) => !s)}
            aria-pressed={showNotes}
            className={cn(chip, showNotes && "bg-secondary text-foreground")}
          >
            <StickyNote className="size-3.5" /> Notes
          </button>

          <button
            onClick={() => setFullscreen((f) => !f)}
            className={chip}
            aria-label="Toggle fullscreen"
          >
            {fullscreen ? <Minimize2 className="size-3.5" /> : <Maximize2 className="size-3.5" />}
            {fullscreen ? "Exit" : "Fullscreen"}
          </button>

          <button onClick={() => setCode(question.starter)} className={chip}>
            <RotateCcw className="size-3.5" /> Reset
          </button>
        </div>
      </div>

      {!fullscreen && showNotes && notesPanel}

      <div
        className={cn(
          fullscreen
            ? showNotes
              ? "grid flex-1 min-h-0 overflow-y-auto overflow-x-hidden lg:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]"
              : "flex-1 min-h-0 overflow-y-auto overflow-x-hidden"
            : "grid grid-cols-1",
        )}
      >
        <div
          className={cn(
            "min-w-0 border-border",
            fullscreen ? "h-full min-h-0 lg:border-r" : "min-h-[380px] lg:border-r",
          )}
        >
          <Suspense
            fallback={
              <div className="flex h-[380px] items-center justify-center text-sm text-muted-foreground">
                Loading editor…
              </div>
            }
          >
            <MonacoEditor
              height={fullscreen ? "100%" : "440px"}
              theme={theme}
              language={language}
              value={code}
              onChange={(value) => setCode(value ?? "")}
              onMount={(editor) => {
                editorRef.current = editor as unknown as typeof editorRef.current;
              }}
              options={{
                fontSize,
                fontFamily: "IBM Plex Mono, monospace",
                minimap: { enabled: false },
                scrollBeyondLastLine: false,
                padding: { top: 22, bottom: 22 },
                smoothScrolling: true,
                roundedSelection: false,
                automaticLayout: true,
                renderLineHighlight: "none",
              }}
            />
          </Suspense>
        </div>

        {fullscreen && showNotes && notesPanel}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border px-5 py-4">
        <div className="flex flex-wrap items-center gap-3">
          <span className="eyebrow">{solved ? "Marked as solved" : "Unsolved"}</span>
          {savedAt && (
            <span className="text-[11px] text-muted-foreground">Autosaved {savedAt}</span>
          )}
        </div>
        <div className="flex gap-2">
          <button
            onClick={run}
            className="inline-flex items-center gap-2 rounded-full border border-border px-6 py-2.5 text-sm transition-all hover:-translate-y-0.5 hover:border-foreground/30"
          >
            <Play className="size-4" /> Run
          </button>
          <button
            onClick={markSolved}
            className="inline-flex items-center gap-2 rounded-full bg-foreground px-6 py-2.5 text-sm font-medium text-background transition-all hover:-translate-y-0.5 hover:bg-primary"
          >
            <CheckCircle2 className="size-4" /> Mark as solved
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
