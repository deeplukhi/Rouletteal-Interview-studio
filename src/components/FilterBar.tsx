import { useState } from "react";
import { ChevronDown, X } from "lucide-react";
import { cn } from "@/lib/utils";
import {
  CATEGORIES,
  COMPANIES,
  DIFFICULTIES,
  SHEETS,
  TOPICS,
  type Filters,
} from "@/data/questions";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";

type Key = keyof Filters;

const GROUPS: { key: Key; label: string; options: string[] }[] = [
  { key: "categories", label: "Type", options: CATEGORIES },
  { key: "sheets", label: "Sheet", options: SHEETS },
  { key: "topics", label: "Topic", options: TOPICS },
  { key: "companies", label: "Company", options: COMPANIES },
  { key: "difficulties", label: "Difficulty", options: DIFFICULTIES },
];

interface Props {
  filters: Filters;
  onChange: (filters: Filters) => void;
  matchCount: number;
  loading?: boolean;
}

export function FilterBar({ filters, onChange, matchCount, loading = false }: Props) {
  const [open, setOpen] = useState<string | null>(null);

  const toggle = (key: Key, value: string) => {
    const current = filters[key] as string[];
    const next = current.includes(value) ? current.filter((v) => v !== value) : [...current, value];
    onChange({ ...filters, [key]: next } as Filters);
  };

  const activeCount = GROUPS.reduce((sum, g) => sum + (filters[g.key] as string[]).length, 0);

  return (
    <div className="flex w-full flex-col items-center gap-4">
      <div className="flex flex-wrap items-center justify-center gap-2.5">
        {GROUPS.map((group) => {
          const selected = filters[group.key] as string[];
          return (
            <Popover
              key={group.key}
              open={open === group.key}
              onOpenChange={(isOpen) => setOpen(isOpen ? group.key : null)}
            >
              <PopoverTrigger asChild>
                <button
                  className={cn(
                    "group inline-flex items-center gap-2 rounded-full border border-border bg-card px-5 py-2.5 text-sm transition-all duration-300",
                    "hover:-translate-y-0.5 hover:border-foreground/25 soft-shadow",
                    selected.length > 0 && "border-foreground/30 bg-foreground text-background",
                  )}
                >
                  {group.label}
                  {selected.length > 0 && (
                    <span className="rounded-full bg-background/20 px-1.5 text-xs tabular-nums">
                      {selected.length}
                    </span>
                  )}
                  <ChevronDown className="size-3.5 opacity-50 transition-transform group-data-[state=open]:rotate-180" />
                </button>
              </PopoverTrigger>
              <PopoverContent
                align="center"
                className="w-64 rounded-3xl border-border bg-popover p-2 lift-shadow"
              >
                <div className="max-h-64 space-y-0.5 overflow-y-auto pr-1">
                  {group.options.map((option) => {
                    const isOn = selected.includes(option);
                    return (
                      <button
                        key={option}
                        onClick={() => toggle(group.key, option)}
                        className={cn(
                          "flex w-full items-center justify-between rounded-2xl px-4 py-2.5 text-left text-sm transition-colors",
                          isOn
                            ? "bg-secondary text-foreground"
                            : "text-muted-foreground hover:bg-secondary/60 hover:text-foreground",
                        )}
                      >
                        {option}
                        <span
                          className={cn("size-1.5 rounded-full", isOn ? "bg-accent" : "bg-border")}
                        />
                      </button>
                    );
                  })}
                </div>
              </PopoverContent>
            </Popover>
          );
        })}
      </div>

      <div className="flex w-full flex-col items-center gap-3">
        <div className="flex flex-wrap items-center justify-center gap-2">
          {activeCount > 0 ? (
            GROUPS.flatMap((group) => {
              const selected = filters[group.key] as string[];
              return selected.map((value) => (
                <button
                  key={`${group.key}-${value}`}
                  onClick={() => toggle(group.key, value)}
                  className="inline-flex items-center gap-2 rounded-full border border-border bg-card px-4 py-2 text-xs text-muted-foreground transition-all hover:-translate-y-0.5 hover:border-foreground/25 hover:text-foreground"
                >
                  <span className="uppercase tracking-[0.18em] text-[10px] text-muted-foreground/80">
                    {group.label}
                  </span>
                  <span>{value}</span>
                  <X className="size-3" />
                </button>
              ));
            })
          ) : (
            <p className="text-center text-sm text-muted-foreground">
              Keep the pool broad or narrow it down with one filter at a time.
            </p>
          )}
        </div>

        <div className="flex flex-wrap items-center justify-center gap-4">
          {activeCount > 0 && (
            <button
              onClick={() =>
                onChange({
                  categories: [],
                  sheets: [],
                  topics: [],
                  companies: [],
                  difficulties: [],
                })
              }
              className="inline-flex items-center gap-1.5 rounded-full border border-border px-4 py-2 text-sm text-muted-foreground transition-all hover:-translate-y-0.5 hover:border-foreground/25 hover:text-foreground"
            >
              <X className="size-3.5" /> Clear all
            </button>
          )}
          <p className="eyebrow">
            {loading
              ? "Counting the pool…"
              : `${matchCount} question${matchCount === 1 ? "" : "s"} in the pool`}
          </p>
        </div>
      </div>
    </div>
  );
}
