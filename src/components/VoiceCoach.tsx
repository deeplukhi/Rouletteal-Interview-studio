import { useCallback, useRef, useState } from "react";
import { Loader2, Mic, Square, Sparkles, AlertCircle } from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import type { Question } from "@/data/questions";
import { evaluateExplanation, type VoiceFeedback } from "@/lib/interview.functions";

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
        const message = e instanceof Error ? e.message : "Something went wrong analysing your audio.";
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
          setError("That recording was too short — talk through your approach for at least a few seconds.");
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
    <div className="glass rounded-3xl p-6 sm:p-8">
      <div className="flex flex-wrap items-start justify-between gap-6">
        <div className="max-w-md space-y-2">
          <p className="flex items-center gap-2 font-mono text-[10px] uppercase tracking-[0.2em] text-primary">
            <Sparkles className="size-3.5" /> AI voice explanation
          </p>
          <h3 className="text-2xl font-semibold tracking-tight">Explain it out loud first</h3>
          <p className="text-sm leading-relaxed text-muted-foreground">
            Record how you would approach <span className="text-foreground">{question.title}</span> before
            you write code. We transcribe it, compare it against the expected solution and score your
            correctness, technical depth and English communication.
          </p>
        </div>

        <div className="flex flex-col items-center gap-3">
          <button
            onClick={recording ? stop : start}
            disabled={analyzing}
            className={cn(
              "flex size-20 items-center justify-center rounded-full transition-all duration-300 disabled:opacity-50",
              recording
                ? "animate-pulse-ring bg-destructive text-destructive-foreground"
                : "bg-aurora text-primary-foreground glow hover:scale-105",
            )}
          >
            {analyzing ? (
              <Loader2 className="size-7 animate-spin" />
            ) : recording ? (
              <Square className="size-6" />
            ) : (
              <Mic className="size-7" />
            )}
          </button>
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
        <div className="mt-6 flex items-start gap-2 rounded-2xl border border-destructive/40 bg-destructive/10 p-4 text-sm text-destructive">
          <AlertCircle className="mt-0.5 size-4 shrink-0" />
          {error}
        </div>
      )}

      {feedback && (
        <div className="mt-8 space-y-6 animate-rise-in">
          <div className="grid gap-3 sm:grid-cols-4">
            <Score label="Overall" value={feedback.overall} highlight />
            <Score label="Correctness" value={feedback.correctness} />
            <Score label="Technical" value={feedback.technical} />
            <Score label="Communication" value={feedback.communication} />
          </div>

          <p className="text-pretty text-sm leading-relaxed text-foreground/90">{feedback.verdict}</p>

          <div className="grid gap-4 lg:grid-cols-2">
            <div className="rounded-2xl border border-border bg-white/[0.03] p-5">
              <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-success">Strengths</p>
              <ul className="mt-3 space-y-2 text-sm text-muted-foreground">
                {feedback.strengths.map((s) => (
                  <li key={s} className="flex gap-2">
                    <span className="text-success">▸</span>
                    {s}
                  </li>
                ))}
              </ul>
            </div>
            <div className="rounded-2xl border border-border bg-white/[0.03] p-5">
              <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-accent">
                Improve next time
              </p>
              <ul className="mt-3 space-y-2 text-sm text-muted-foreground">
                {feedback.improvements.map((s) => (
                  <li key={s} className="flex gap-2">
                    <span className="text-accent">▸</span>
                    {s}
                  </li>
                ))}
              </ul>
            </div>
          </div>

          <details className="group rounded-2xl border border-border bg-white/[0.03] p-5">
            <summary className="cursor-pointer font-mono text-[10px] uppercase tracking-[0.2em] text-muted-foreground">
              Transcript
            </summary>
            <p className="mt-3 text-pretty text-sm leading-relaxed text-muted-foreground">
              {feedback.transcript}
            </p>
          </details>
        </div>
      )}
    </div>
  );
}

function Score({ label, value, highlight }: { label: string; value: number; highlight?: boolean }) {
  return (
    <div
      className={cn(
        "rounded-2xl border border-border p-4",
        highlight ? "bg-primary/10" : "bg-white/[0.03]",
      )}
    >
      <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-muted-foreground">{label}</p>
      <p className={cn("mt-2 text-3xl font-semibold tabular-nums", highlight && "text-gradient")}>
        {value.toFixed(1)}
        <span className="text-sm text-muted-foreground">/10</span>
      </p>
      <div className="mt-3 h-1 rounded-full bg-white/10">
        <div
          className="h-full rounded-full bg-aurora transition-all duration-700"
          style={{ width: `${value * 10}%` }}
        />
      </div>
    </div>
  );
}
