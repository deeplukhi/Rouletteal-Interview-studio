import { useCallback, useRef, useState } from "react";
import { Loader2, Mic, Square, AlertCircle } from "lucide-react";
import { motion } from "motion/react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import type { Question } from "@/data/questions";
import { evaluateExplanation, type VoiceFeedback } from "@/lib/ai.functions";

interface Props {
  question: Question;
  feedback: VoiceFeedback | null;
  onFeedback: (feedback: VoiceFeedback) => void;
}

const blobToBase64 = (blob: Blob) =>
  new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error("Could not read the recording."));
    reader.onload = () => {
      const result = String(reader.result);
      resolve(result.slice(result.indexOf(",") + 1));
    };
    reader.readAsDataURL(blob);
  });

export function VoiceCoach({ question, feedback, onFeedback }: Props) {
  const [recording, setRecording] = useState(false);
  const [analyzing, setAnalyzing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [elapsed, setElapsed] = useState(0);
  const recorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const tickRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const analyze = useCallback(
    async (blob: Blob) => {
      setAnalyzing(true);
      setError(null);
      try {
        const audioBase64 = await blobToBase64(blob);
        const result = await evaluateExplanation({
          data: {
            audioBase64,
            mimeType: blob.type || "audio/webm",
            questionTitle: question.title,
            questionPrompt: question.prompt,
            expectedSolution: question.expected,
          },
        });
        onFeedback(result);
        toast.success("Explanation reviewed");
      } catch (e) {
        const message =
          e instanceof Error ? e.message : "Something went wrong analysing your audio.";
        setError(message);
        toast.error(message);
      } finally {
        setAnalyzing(false);
      }
    },
    [onFeedback, question],
  );

  const start = async () => {
    setError(null);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const recorder = new MediaRecorder(stream);
      chunksRef.current = [];
      recorder.ondataavailable = (e) => {
        if (e.data.size > 0) chunksRef.current.push(e.data);
      };
      recorder.onstop = () => {
        stream.getTracks().forEach((t) => t.stop());
        const blob = new Blob(chunksRef.current, { type: recorder.mimeType || "audio/webm" });
        if (blob.size < 2048) {
          setError(
            "That recording was too short — talk through your approach for at least a few seconds.",
          );
          return;
        }
        void analyze(blob);
      };
      recorder.start();
      recorderRef.current = recorder;
      setRecording(true);
      setElapsed(0);
      tickRef.current = setInterval(() => setElapsed((s) => s + 1), 1000);
    } catch {
      setError("Microphone access is needed to record your explanation.");
    }
  };

  const stop = () => {
    recorderRef.current?.stop();
    recorderRef.current = null;
    setRecording(false);
    if (tickRef.current) clearInterval(tickRef.current);
  };

  return (
    <div className="rounded-[2rem] border border-border bg-card p-8 soft-shadow sm:p-12">
      <div className="flex flex-wrap items-center justify-between gap-10">
        <div className="max-w-lg space-y-4">
          <p className="eyebrow">AI voice explanation</p>
          <h3 className="font-display text-3xl leading-tight">Explain it out loud first</h3>
          <p className="leading-relaxed text-muted-foreground">
            Record how you would approach <span className="text-foreground">{question.title}</span>{" "}
            before you write code. We transcribe it, compare it against the expected solution and
            score your correctness, technical depth and English communication.
          </p>
        </div>

        <div className="flex flex-col items-center gap-4">
          <motion.button
            onClick={recording ? stop : start}
            disabled={analyzing}
            whileHover={{ scale: analyzing ? 1 : 1.04 }}
            whileTap={{ scale: 0.97 }}
            className={cn(
              "flex size-24 items-center justify-center rounded-full transition-colors disabled:opacity-50",
              recording
                ? "animate-pulse-ring bg-destructive text-destructive-foreground"
                : "bg-foreground text-background lift-shadow hover:bg-primary",
            )}
          >
            {analyzing ? (
              <Loader2 className="size-7 animate-spin" />
            ) : recording ? (
              <Square className="size-6" />
            ) : (
              <Mic className="size-7" />
            )}
          </motion.button>
          <span className="font-mono text-xs tabular-nums text-muted-foreground">
            {analyzing
              ? "Analysing…"
              : recording
                ? `${Math.floor(elapsed / 60)}:${(elapsed % 60).toString().padStart(2, "0")}`
                : "Tap to record"}
          </span>
        </div>
      </div>

      {error && (
        <div className="mt-8 flex items-start gap-2 rounded-3xl border border-destructive/30 bg-destructive/5 p-5 text-sm text-destructive">
          <AlertCircle className="mt-0.5 size-4 shrink-0" />
          {error}
        </div>
      )}

      {feedback && (
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
          className="mt-12 space-y-8"
        >
          <div className="grid gap-4 sm:grid-cols-4">
            <Score label="Overall" value={feedback.overall} highlight />
            <Score label="Correctness" value={feedback.correctness} />
            <Score label="Technical" value={feedback.technical} />
            <Score label="Communication" value={feedback.communication} />
          </div>

          <p className="max-w-3xl text-pretty text-lg leading-relaxed">{feedback.verdict}</p>

          <div className="grid gap-5 lg:grid-cols-2">
            <div className="rounded-3xl border border-border bg-secondary/40 p-6">
              <p className="eyebrow text-success">Strengths</p>
              <ul className="mt-4 space-y-2.5 text-sm leading-relaxed text-muted-foreground">
                {feedback.strengths.map((s) => (
                  <li key={s} className="flex gap-3">
                    <span className="text-success">—</span>
                    {s}
                  </li>
                ))}
              </ul>
            </div>
            <div className="rounded-3xl border border-border bg-secondary/40 p-6">
              <p className="eyebrow text-accent">Improve next time</p>
              <ul className="mt-4 space-y-2.5 text-sm leading-relaxed text-muted-foreground">
                {feedback.improvements.map((s) => (
                  <li key={s} className="flex gap-3">
                    <span className="text-accent">—</span>
                    {s}
                  </li>
                ))}
              </ul>
            </div>
          </div>

          <details className="group rounded-3xl border border-border p-6">
            <summary className="cursor-pointer eyebrow">Transcript</summary>
            <p className="mt-4 text-pretty leading-relaxed text-muted-foreground">
              {feedback.transcript}
            </p>
          </details>
        </motion.div>
      )}
    </div>
  );
}

function Score({ label, value, highlight }: { label: string; value: number; highlight?: boolean }) {
  return (
    <div
      className={cn(
        "rounded-3xl border border-border p-6",
        highlight ? "bg-foreground text-background" : "bg-secondary/40",
      )}
    >
      <p className={cn("eyebrow", highlight && "text-background/70")}>{label}</p>
      <p className="mt-3 font-display text-4xl tabular-nums">
        {value.toFixed(1)}
        <span className={cn("text-sm", highlight ? "text-background/60" : "text-muted-foreground")}>
          /10
        </span>
      </p>
      <div className={cn("mt-4 h-1 rounded-full", highlight ? "bg-background/25" : "bg-border")}>
        <div
          className={cn(
            "h-full rounded-full transition-all duration-700",
            highlight ? "bg-background" : "bg-accent",
          )}
          style={{ width: `${value * 10}%` }}
        />
      </div>
    </div>
  );
}
