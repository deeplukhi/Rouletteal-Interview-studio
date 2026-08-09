import { useCallback, useEffect, useRef, useState } from "react";
import { motion } from "motion/react";
import { Dices, Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";
import type { Question, QuestionSummary } from "@/data/questions";

interface Props {
  /** Lightweight cards matching the active filters — used for the spin animation. */
  deck: QuestionSummary[];
  /** Number of questions matching the active filters (drives the empty state). */
  matchCount: number;
  /** True while the count/deck are being loaded from the database. */
  loading?: boolean;
  selected: Question | null;
  onSelect: (question: Question) => void;
  /** Draws the actual winner at the database level (random + filtered). */
  onDraw: () => Promise<Question | null>;
  /** Increment to trigger a spin from outside (e.g. "Draw again"). */
  spinToken?: number;
  /** Hide the built-in draw button so the parent can render its own actions. */
  hideFooterButton?: boolean;
}

const difficultyTone: Record<string, string> = {
  Easy: "text-success",
  Medium: "text-warning",
  Hard: "text-destructive",
};

export function Roulette({
  deck,
  matchCount,
  loading = false,
  selected,
  onSelect,
  onDraw,
  spinToken = 0,
  hideFooterButton = false,
}: Props) {
  const [spinning, setSpinning] = useState(false);
  const [display, setDisplay] = useState<Question | null>(null);
  const timeouts = useRef<ReturnType<typeof setTimeout>[]>([]);

  useEffect(() => {
    return () => timeouts.current.forEach(clearTimeout);
  }, []);

  useEffect(() => {
    if (!spinning) setDisplay(selected);
  }, [selected, spinning]);

  const spin = useCallback(async () => {
    if (spinning || matchCount === 0) return;
    timeouts.current.forEach(clearTimeout);
    timeouts.current = [];
    setSpinning(true);

    let winner: Question | null = null;
    try {
      winner = await onDraw();
    } catch {
      winner = null;
    }
    if (!winner) {
      setSpinning(false);
      setDisplay(selected);
      return;
    }

    setDisplay(winner);
    const delays: number[] = [];
    let delay = 55;
    for (let i = 0; i < 26; i++) delays.push(delay);
    while (delay < 420) {
      delay *= 1.28;
      delays.push(delay);
    }

    let elapsed = 0;
    delays.forEach((d, index) => {
      elapsed += d;
      timeouts.current.push(
        setTimeout(() => {
          const isLast = index === delays.length - 1;
          if (isLast) {
            setDisplay(winner);
            setSpinning(false);
            onSelect(winner!);
          } else {
            const flash = deck[Math.floor(Math.random() * deck.length)];
            setDisplay(flash ? { ...winner!, ...flash } : winner);
          }
        }, elapsed),
      );
    });
  }, [onSelect, onDraw, deck, selected, spinning, matchCount]);

  const spinRef = useRef(spin);
  spinRef.current = spin;
  useEffect(() => {
    if (spinToken > 0) spinRef.current();
  }, [spinToken]);

  const empty = matchCount === 0;
  const current = display ?? selected;

  return (
    <div className="flex w-full max-w-3xl flex-col items-center gap-10">
      <div className="relative w-full overflow-hidden rounded-[2.5rem] border border-border bg-card px-6 py-10 lift-shadow sm:px-14">
        <span className="pointer-events-none absolute left-8 top-8 h-8 w-px bg-border" />
        <span className="pointer-events-none absolute right-8 top-8 h-8 w-px bg-border" />
        <span className="pointer-events-none absolute bottom-8 left-8 h-8 w-px bg-border" />
        <span className="pointer-events-none absolute bottom-8 right-8 h-8 w-px bg-border" />

        <div className="flex min-h-[210px] flex-col items-center justify-center gap-5">
          {empty ? (
            <div className="max-w-md text-center">
              <p className="font-display text-2xl text-foreground sm:text-3xl">
                No questions match these filters.
              </p>
              <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
                Remove one filter, switch difficulty, or broaden the sheet/topic to refill the pool.
              </p>
            </div>
          ) : current ? (
            <motion.div
              key={`${current.id}-${spinning}`}
              initial={{ opacity: 0, y: spinning ? 8 : 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: spinning ? 0.08 : 0.55, ease: [0.16, 1, 0.3, 1] }}
              className="flex flex-col items-center gap-5 text-center"
            >
              <p className="eyebrow">
                {spinning ? "Drawing the next question…" : "Ready to practice"}
              </p>
              <div className="flex flex-wrap items-center justify-center gap-3 eyebrow">
                <span className={difficultyTone[current.difficulty]}>{current.difficulty}</span>
                <span className="opacity-30">—</span>
                <span>{current.category}</span>
                <span className="opacity-30">—</span>
                <span>{current.topics[0]}</span>
              </div>
              <h2 className="text-balance font-display text-3xl leading-[1.1] sm:text-5xl">
                {current.title}
              </h2>
              <div className="flex flex-wrap justify-center gap-2">
                {[...current.sheets.slice(0, 2), ...current.companies.slice(0, 2)].map((tag) => (
                  <span
                    key={tag}
                    className="rounded-full border border-border px-3.5 py-1 text-xs text-muted-foreground"
                  >
                    {tag}
                  </span>
                ))}
              </div>
            </motion.div>
          ) : (
            <div className="max-w-lg text-center">
              <p className="font-display text-3xl leading-tight text-foreground sm:text-5xl">
                Draw your next interview question.
              </p>
              <p className="mt-3 text-sm leading-relaxed text-muted-foreground sm:text-base">
                One filtered prompt, one focused answer, one clean solution path.
              </p>
            </div>
          )}
        </div>
      </div>

      {!hideFooterButton && (
        <motion.button
          onClick={() => spin()}
          disabled={spinning || empty || loading}
          whileHover={{ y: -2 }}
          whileTap={{ scale: 0.98 }}
          className={cn(
            "group inline-flex items-center gap-3 rounded-full bg-foreground px-9 py-4 text-base font-medium text-background transition-colors lift-shadow",
            "hover:bg-primary disabled:cursor-not-allowed disabled:opacity-40",
          )}
        >
          {spinning ? (
            <>
              <Loader2 className="size-5 animate-spin" />
              Drawing…
            </>
          ) : (
            <>
              <Dices className="size-5 transition-transform group-hover:rotate-12" />
              {selected ? "Draw again" : "Draw a question"}
            </>
          )}
        </motion.button>
      )}
    </div>
  );
}
