import { useCallback, useEffect, useRef, useState } from "react";
import { Dices, Sparkles } from "lucide-react";
import { cn } from "@/lib/utils";
import type { Question } from "@/data/questions";

interface Props {
  pool: Question[];
  selected: Question | null;
  onSelect: (question: Question) => void;
}

const difficultyTone: Record<string, string> = {
  Easy: "text-success",
  Medium: "text-warning",
  Hard: "text-destructive",
};

export function Roulette({ pool, selected, onSelect }: Props) {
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
    // Slot-machine easing: fast constant ticks, then exponentially slowing.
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

  const empty = pool.length === 0;
  const current = display ?? selected;

  return (
    <div className="flex w-full max-w-3xl flex-col items-center gap-8">
      <div className="glass-strong relative w-full overflow-hidden rounded-3xl panel-shadow">
        <div className="pointer-events-none absolute inset-x-0 top-0 h-16 bg-gradient-to-b from-background/90 to-transparent" />
        <div className="pointer-events-none absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-background/90 to-transparent" />
        <div
          className={cn(
            "pointer-events-none absolute inset-y-1/2 left-0 h-px w-8 -translate-y-1/2 bg-primary/60 transition-opacity",
            spinning ? "opacity-100" : "opacity-30",
          )}
        />
        <div
          className={cn(
            "pointer-events-none absolute inset-y-1/2 right-0 h-px w-8 -translate-y-1/2 bg-primary/60 transition-opacity",
            spinning ? "opacity-100" : "opacity-30",
          )}
        />

        <div className="flex min-h-[220px] flex-col items-center justify-center gap-4 px-6 py-12 sm:px-12">
          {empty ? (
            <p className="text-center text-muted-foreground">
              No questions match these filters. Loosen them to fill the roulette.
            </p>
          ) : current ? (
            <div
              key={`${current.id}-${spinning}`}
              className={cn(
                "flex flex-col items-center gap-4 text-center",
                spinning ? "opacity-90 blur-[0.4px]" : "animate-rise-in",
              )}
            >
              <div className="flex flex-wrap items-center justify-center gap-2 font-mono text-[11px] uppercase tracking-[0.18em] text-muted-foreground">
                <span className={difficultyTone[current.difficulty]}>{current.difficulty}</span>
                <span className="opacity-40">/</span>
                <span>{current.category}</span>
                <span className="opacity-40">/</span>
                <span>{current.topics[0]}</span>
              </div>
              <h2 className="text-balance text-3xl font-semibold leading-tight tracking-tight sm:text-5xl">
                {current.title}
              </h2>
              <div className="flex flex-wrap justify-center gap-2">
                {current.sheets.slice(0, 2).map((sheet) => (
                  <span
                    key={sheet}
                    className="rounded-full border border-border bg-white/5 px-3 py-1 text-xs text-muted-foreground"
                  >
                    {sheet}
                  </span>
                ))}
                {current.companies.slice(0, 2).map((company) => (
                  <span
                    key={company}
                    className="rounded-full border border-border bg-white/5 px-3 py-1 text-xs text-muted-foreground"
                  >
                    {company}
                  </span>
                ))}
              </div>
            </div>
          ) : (
            <p className="text-center text-lg text-muted-foreground">
              Pull the roulette to draw your next interview question.
            </p>
          )}
        </div>
      </div>

      <button
        onClick={spin}
        disabled={spinning || empty}
        className={cn(
          "group relative inline-flex items-center gap-3 rounded-full bg-aurora px-8 py-4 text-base font-semibold text-primary-foreground transition-all duration-300",
          "hover:scale-[1.03] active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:scale-100",
          !spinning && !empty && "glow",
        )}
      >
        {spinning ? (
          <>
            <Sparkles className="size-5 animate-spin" />
            Rolling…
          </>
        ) : (
          <>
            <Dices className="size-5 transition-transform group-hover:rotate-12" />
            {selected ? "Roll again" : "Roll the roulette"}
          </>
        )}
      </button>
    </div>
  );
}
