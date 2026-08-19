import { BookOpenCheck } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import type { Category } from "@/data/questions";

interface Props {
  title: string;
  answer: string;
  category?: Category;
  /** Renders the trigger as a compact icon-only control (for dense list rows). */
  compact?: boolean;
}

/**
 * "View answer" option for HR / behavioral / interview questions. Opens a
 * dialog with the curated model answer. The answer is written to be adapted —
 * the dialog reminds the candidate to swap the bracketed placeholders for
 * their own experience.
 */
export function AnswerView({ title, answer, category, compact }: Props) {
  return (
    <Dialog>
      <DialogTrigger
        onClick={(e) => e.stopPropagation()}
        className={
          compact
            ? "inline-flex size-9 shrink-0 items-center justify-center rounded-full border border-border text-muted-foreground transition-all hover:-translate-y-0.5 hover:border-foreground/30 hover:text-foreground"
            : "inline-flex items-center justify-center gap-2 rounded-full border border-border bg-card px-5 py-2.5 text-sm transition-all hover:-translate-y-0.5 hover:border-foreground/30"
        }
      >
        <BookOpenCheck className="size-4" />
        {!compact && <span>View answer</span>}
      </DialogTrigger>
      <DialogContent className="max-w-2xl p-0">
        <DialogHeader className="border-b border-border px-6 pb-4 pt-6 text-left">
          <p className="eyebrow">{category ? `${category} · Model answer` : "Model answer"}</p>
          <DialogTitle className="pr-8 text-2xl font-display leading-tight">{title}</DialogTitle>
        </DialogHeader>
        <div className="max-h-[62vh] overflow-y-auto px-6 pb-6">
          <div className="whitespace-pre-wrap text-pretty text-[15px] leading-relaxed text-foreground/85">
            {answer}
          </div>
          <p className="mt-6 rounded-2xl border border-border bg-secondary/40 px-5 py-4 text-xs leading-relaxed text-muted-foreground">
            Make it yours: replace the bracketed details — [Company], [project], [numbers] — with
            your own experience and rehearse it out loud so it sounds like you, not a script.
          </p>
        </div>
      </DialogContent>
    </Dialog>
  );
}
