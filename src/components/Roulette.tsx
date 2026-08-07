import { useCallback, useEffect, useRef, useState } from "react";
import { motion } from "motion/react";
import { Dices, Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";
import type { Question } from "@/data/questions";

interface Props {
  pool: Question[];
  selected: Question | null;
  onSelect: (question: Question) => void;
  /** Increment to trigger a spin from outside (e.g. "Draw again"). */
  spinToken?: number;
}

const difficultyTone: Record<string, string> = {
  Easy: "text-success",
  Medium: "text-warning",
  Hard: "text-destructive",
};

export function Roulette({ pool, selected, onSelect, spinToken = 0 }: Props) {
  const [spinning, setSpinning] = useState(false);
  const [display, setDisplay] = useState<Question | null>(null);
  const timeouts = useRef<ReturnType<typeof setTimeout>[]>([]);

  useEffect(() => {
    return () => timeouts.current.forEach(clearTimeout);
  }, []);

  useEffect(() => {
    if (!spinning) setDisplay(selected);
  }, [selected, spinning]);

  const spin = useCallback(() => {
    if (spinning || pool.length === 0) return;
    timeouts.current.forEach(clearTimeout);
    timeouts.current = [];
    setSpinning(true);

    const winner = pool[Math.floor(Math.random() * pool.length)]!;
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
            onSelect(winner);
          } else {
            setDisplay(pool[Math.floor(Math.random() * pool.length)] ?? null);
          }
        }, elapsed),
      );
    });
  }, [onSelect, pool, spinning]);

  const spinRef = useRef(spin);
  spinRef.current = spin;
  useEffect(() => {
    if (spinToken > 0) spinRef.current();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [spinToken]);


  const empty = pool.length === 0;
  const current = display ?? selected;

  return (
    <div className="flex w-full max-w-3xl flex-col items-center gap-10">
      <div className="relative w-full overflow-hidden rounded-[2.5rem] border border-border bg-card px-6 py-16 lift-shadow sm:px-14">
        <span className="pointer-events-none absolute left-8 top-8 h-8 w-px bg-border" />
        <span className="pointer-events-none absolute right-8 top-8 h-8 w-px bg-border" />
        <span className="pointer-events-none absolute bottom-8 left-8 h-8 w-px bg-border" />
        <span className="pointer-events-none absolute bottom-8 right-8 h-8 w-px bg-border" />

        <div className="flex min-h-[200px] flex-col items-center justify-center gap-6">
          {empty ? (
            <p className="max-w-sm text-center text-muted-foreground">
              No questions match these filters. Loosen them to fill the roulette.
            </p>
          ) : current ? (
            <motion.div
              key={`${current.id}-${spinning}`}
              initial={{ opacity: 0, y: spinning ? 8 : 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: spinning ? 0.08 : 0.55, ease: [0.16, 1, 0.3, 1] }}
              className="flex flex-col items-center gap-5 text-center"
            >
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
            <p className="max-w-md text-balance text-center font-display text-2xl text-muted-foreground sm:text-3xl">
              Draw your next interview question.
            </p>
          )}
        </div>
      </div>

      <motion.button
        onClick={spin}
        disabled={spinning || empty}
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
    </div>
  );
}
