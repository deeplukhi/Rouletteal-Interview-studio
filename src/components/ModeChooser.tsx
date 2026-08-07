import { motion } from "motion/react";
import { Dices, Gauge, Timer } from "lucide-react";
import type { Question } from "@/data/questions";

interface Props {
  question: Question;
  onStart: (mode: "practice" | "interview") => void;
  onDrawAgain: () => void;
}

export function ModeChooser({ question, onStart, onDrawAgain }: Props) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
      className="w-full max-w-3xl space-y-8 rounded-[2rem] border border-border bg-card px-6 py-10 text-center soft-shadow sm:px-12"
    >
      <div className="space-y-3">
        <p className="eyebrow">Choose your mode</p>
        <h2 className="text-balance font-display text-3xl leading-tight sm:text-4xl">
          {question.title}
        </h2>
        <p className="text-sm text-muted-foreground">
          Nothing is saved yet — pick how you want to solve it.
        </p>
      </div>

      <div className="grid gap-5 text-left sm:grid-cols-2">
        <div className="flex flex-col gap-4 rounded-3xl border border-border bg-secondary/40 p-6">
          <p className="eyebrow text-success">Practice mode</p>
          <ul className="space-y-2 text-sm leading-relaxed text-muted-foreground">
            <li className="flex gap-3">
              <span className="text-success">—</span> Solve freely at your own pace
            </li>
            <li className="flex gap-3">
              <span className="text-success">—</span> No timer
            </li>
            <li className="flex gap-3">
              <span className="text-success">—</span> Change the question anytime before starting
            </li>
          </ul>
          <button
            onClick={() => onStart("practice")}
            className="mt-auto inline-flex items-center justify-center gap-2 rounded-full border border-border px-6 py-2.5 text-sm transition-all hover:-translate-y-0.5 hover:border-foreground/30"
          >
            <Gauge className="size-4" /> Start practice
          </button>
        </div>

        <div className="flex flex-col gap-4 rounded-3xl border border-border bg-secondary/40 p-6">
          <p className="eyebrow text-destructive">Interview mode</p>
          <ul className="space-y-2 text-sm leading-relaxed text-muted-foreground">
            <li className="flex gap-3">
              <span className="text-destructive">—</span> Real interview simulation
            </li>
            <li className="flex gap-3">
              <span className="text-destructive">—</span> Timer enabled
            </li>
            <li className="flex gap-3">
              <span className="text-destructive">—</span> Question locks after starting
            </li>
          </ul>
          <button
            onClick={() => onStart("interview")}
            className="mt-auto inline-flex items-center justify-center gap-2 rounded-full bg-foreground px-6 py-2.5 text-sm font-medium text-background transition-all hover:-translate-y-0.5 hover:bg-primary"
          >
            <Timer className="size-4" /> Start interview
          </button>
        </div>
      </div>

      <button
        onClick={onDrawAgain}
        className="inline-flex items-center gap-2 text-sm text-muted-foreground transition-colors hover:text-foreground"
      >
        <Dices className="size-4" /> Draw again
      </button>
    </motion.div>
  );
}
