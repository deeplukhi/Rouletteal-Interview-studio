import { useState } from "react";
import { motion } from "motion/react";
import { Check, Circle } from "lucide-react";
import { relativeTime, type ActiveSession } from "@/lib/activeSession";

interface Props {
  session: ActiveSession;
  coding: boolean;
  submitted: boolean;
  onResume: () => void;
  onEnd: () => void;
}

export function ResumeCard({ session, coding, submitted, onResume, onEnd }: Props) {
  const [confirming, setConfirming] = useState(false);
  const interview = session.mode === "interview";

  const steps = [
    { label: "Question viewed", done: true },
    { label: "Voice explanation", done: session.hasRecording },
    { label: "Coding", done: coding },
    { label: "Submit", done: submitted },
  ];

  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
      className="w-full max-w-3xl space-y-6 rounded-[2rem] border border-border bg-card px-6 py-8 soft-shadow sm:px-10"
    >
      <div className="space-y-2">
        <p className="eyebrow">{interview ? "Resume interview" : "Resume practice"}</p>
        <h2 className="text-balance font-display text-3xl leading-tight">{session.questionTitle}</h2>
        <p className="text-sm text-muted-foreground">
          {interview
            ? `Started ${relativeTime(session.startedAt)}`
            : `Last edited ${relativeTime(session.updatedAt)}`}
        </p>
      </div>

      {interview && (
        <div className="grid gap-2 sm:grid-cols-2">
          {steps.map((step) => (
            <div key={step.label} className="flex items-center gap-3 text-sm text-muted-foreground">
              {step.done ? (
                <Check className="size-4 text-success" />
              ) : (
                <Circle className="size-4 opacity-40" />
              )}
              <span className={step.done ? "text-foreground" : undefined}>{step.label}</span>
            </div>
          ))}
        </div>
      )}

      {confirming ? (
        <div className="space-y-4 rounded-3xl border border-border bg-secondary/40 p-6">
          <p className="font-display text-xl">
            {interview ? "Abandon interview?" : "Discard practice?"}
          </p>
          <p className="text-sm leading-relaxed text-muted-foreground">
            {interview
              ? "Your interview progress will be archived."
              : "Your current practice progress will be deleted."}
          </p>
          <div className="flex flex-wrap gap-2">
            <button
              onClick={() => setConfirming(false)}
              className="rounded-full bg-foreground px-6 py-2.5 text-sm font-medium text-background transition-all hover:-translate-y-0.5 hover:bg-primary"
            >
              {interview ? "Continue interview" : "Continue practice"}
            </button>
            <button
              onClick={onEnd}
              className="rounded-full border border-border px-6 py-2.5 text-sm text-destructive transition-all hover:-translate-y-0.5 hover:border-destructive/40"
            >
              {interview ? "Abandon" : "Discard"}
            </button>
          </div>
        </div>
      ) : (
        <div className="flex flex-wrap gap-2">
          <button
            onClick={onResume}
            className="rounded-full bg-foreground px-6 py-2.5 text-sm font-medium text-background transition-all hover:-translate-y-0.5 hover:bg-primary"
          >
            {interview ? "Resume interview" : "Resume practice"}
          </button>
          <button
            onClick={() => setConfirming(true)}
            className="rounded-full border border-border px-6 py-2.5 text-sm transition-all hover:-translate-y-0.5 hover:border-foreground/30"
          >
            {interview ? "Abandon interview" : "Discard practice"}
          </button>
        </div>
      )}
    </motion.div>
  );
}
