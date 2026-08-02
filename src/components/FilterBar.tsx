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
}

export function FilterBar({ filters, onChange, matchCount }: Props) {
  const [open, setOpen] = useState<string | null>(null);

  const toggle = (key: Key, value: string) => {
    const current = filters[key] as string[];
    const next = current.includes(value)
      ? current.filter((v) => v !== value)
      : [...current, value];
    onChange({ ...filters, [key]: next } as Filters);
  };

  const activeCount = GROUPS.reduce((sum, g) => sum + (filters[g.key] as string[]).length, 0);

  return (
    <div className="flex w-full flex-col items-center gap-3">
      <div className="flex flex-wrap items-center justify-center gap-2">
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
                    "glass group inline-flex items-center gap-2 rounded-full px-4 py-2 text-sm font-medium transition-all duration-300",
                    "hover:border-primary/50 hover:text-primary",
                    selected.length > 0 && "border-primary/60 text-primary",
                  )}
                >
                  {group.label}
                  {selected.length > 0 && (
                    <span className="rounded-full bg-primary/15 px-1.5 text-xs tabular-nums">
                      {selected.length}
                    </span>
                  )}
                  <ChevronDown className="size-3.5 opacity-60 transition-transform group-data-[state=open]:rotate-180" />
                </button>
              </PopoverTrigger>
              <PopoverContent
                align="center"
                className="glass-strong w-64 rounded-2xl p-2 panel-shadow"
              >
                <div className="max-h-64 space-y-0.5 overflow-y-auto pr-1">
                  {group.options.map((option) => {
                    const isOn = selected.includes(option);
                    return (
                      <button
                        key={option}
                        onClick={() => toggle(group.key, option)}
                        className={cn(
                          "flex w-full items-center justify-between rounded-xl px-3 py-2 text-left text-sm transition-colors",
                          isOn
                            ? "bg-primary/15 text-primary"
                            : "text-muted-foreground hover:bg-white/5 hover:text-foreground",
                        )}
                      >
                        {option}
                        <span
                          className={cn(
                            "size-2 rounded-full",
                            isOn ? "bg-primary" : "bg-white/15",
                          )}
                        />
                      </button>
                    );
                  })}
                </div>
              </PopoverContent>
            </Popover>
          );
        })}

        {activeCount > 0 && (
          <button
            onClick={() => onChange({ categories: [], sheets: [], topics: [], companies: [], difficulties: [] })}
            className="inline-flex items-center gap-1.5 rounded-full px-3 py-2 text-sm text-muted-foreground transition-colors hover:text-destructive"
          >
            <X className="size-3.5" /> Clear
          </button>
        )}
      </div>

      <p className="font-mono text-xs tracking-wide text-muted-foreground">
        {matchCount} question{matchCount === 1 ? "" : "s"} in the pool
      </p>
    </div>
  );
}
