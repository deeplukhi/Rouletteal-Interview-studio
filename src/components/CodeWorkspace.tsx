import { lazy, Suspense, useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  CheckCircle2,
  Maximize2,
  Minimize2,
  Play,
  RotateCcw,
  StickyNote,
  Timer as TimerIcon,
  Wand2,
} from "lucide-react";
import { cn } from "@/lib/utils";
import type { Question } from "@/data/questions";

const MonacoEditor = lazy(() =>
  import("@monaco-editor/react").then((m) => ({ default: m.default })),
);

export interface SubmitPayload {
  timeSeconds: number;
  language: string;
  result: string;
}

interface Props {
  question: Question;
  solved: boolean;
  onSubmit: (payload: SubmitPayload) => void;
  initialNotes?: string;
  onSaveNotes?: (content: string) => void;
  /** Interview mode runs a timer; practice mode does not. */
  timerEnabled?: boolean;
  /** Changing this key re-hydrates the workspace (new session started/resumed). */
  sessionKey?: string | undefined;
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
  onSubmit,
  initialNotes = "",
  onSaveNotes,
  timerEnabled = true,
  sessionKey,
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
  const [running, setRunning] = useState(timerEnabled);
  const editorRef = useRef<{ getAction: (id: string) => { run: () => void } | null } | null>(null);
  const hydrationKey = sessionKey ?? question.id;

  // Restore the session draft (or any local draft) whenever the session changes.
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
    setRunning(timerEnabled);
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

  // Debounced persistence of the live session state.
  useEffect(() => {
    if (!onPersist) return;
    const id = setTimeout(() => onPersist({ code, language, seconds }), 1000);
    return () => clearTimeout(id);
  }, [code, language, seconds, onPersist]);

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
    if (!running || !timerEnabled) return;
    const id = setInterval(() => setSeconds((s) => s + 1), 1000);
    return () => clearInterval(id);
  }, [running, timerEnabled]);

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
      // eslint-disable-next-line no-new-func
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

  const submit = () => {
    setRunning(false);
    onSubmit({ timeSeconds: seconds, language, result: "Submitted" });
    setOutput({
      tone: "ok",
      lines: [
        timerEnabled ? `Submitted in ${clock}.` : "Submitted.",
        "Reference approach:",
        question.expected,
      ],
    });
  };

  const chip =
    "inline-flex items-center gap-2 rounded-full border border-border px-3.5 py-1.5 text-xs text-muted-foreground transition-colors hover:text-foreground";

  return (
    <div
      className={cn(
        "overflow-hidden rounded-[2rem] border border-border bg-card soft-shadow",
        fullscreen && "fixed inset-0 z-50 rounded-none border-0",
      )}
    >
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

        <div className="flex flex-wrap items-center gap-2">
          {timerEnabled && (
            <button
              onClick={() => setRunning((r) => !r)}
              className="inline-flex items-center gap-2 rounded-full border border-border px-3.5 py-1.5 font-mono text-xs tabular-nums"
            >
              <TimerIcon
                className={cn("size-3.5", running ? "text-accent" : "text-muted-foreground")}
              />
              {clock}
            </button>
          )}


          <select
            value={fontSize}
            onChange={(e) => setFontSize(Number(e.target.value))}
            aria-label="Font size"
            className="rounded-full border border-border bg-transparent px-3.5 py-1.5 font-mono text-xs text-muted-foreground outline-none"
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
            className="rounded-full border border-border bg-transparent px-3.5 py-1.5 text-xs text-muted-foreground outline-none"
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
              height={fullscreen ? "calc(100vh - 190px)" : "440px"}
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
