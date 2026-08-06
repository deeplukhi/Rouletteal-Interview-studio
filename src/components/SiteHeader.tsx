import { Link } from "@tanstack/react-router";
import { useState } from "react";
import { Menu, X } from "lucide-react";
import { AccountMenu } from "@/components/AccountMenu";
import type { Profile } from "@/lib/userData";

const NAV = [
  { to: "/", label: "Home" },
  { to: "/library", label: "Library" },
  { to: "/notes", label: "Notes" },
  { to: "/progress", label: "Progress" },
  { to: "/history", label: "History" },
  { to: "/profile", label: "Profile" },
] as const;


export function SiteHeader({ profile }: { profile: Profile | null }) {
  const [open, setOpen] = useState(false);

  return (
    <header className="sticky top-0 z-40 border-b border-border/70 bg-background/80 backdrop-blur-sm">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-6 px-6 py-5">
        <Link to="/" className="flex items-baseline gap-2.5">
          <span className="font-display text-xl tracking-tight">Rouletteal</span>
          <span className="hidden text-[11px] uppercase tracking-[0.22em] text-muted-foreground xl:inline">
            Interview studio
          </span>
        </Link>

        <nav className="hidden items-center gap-1 md:flex">
          {NAV.map((item) => (
            <Link
              key={item.to}
              to={item.to}
              activeOptions={{ exact: item.to === "/" }}
              className="rounded-full px-4 py-2 text-sm text-muted-foreground transition-colors hover:text-foreground"
              activeProps={{ className: "bg-secondary text-foreground" }}
            >
              {item.label}
            </Link>
          ))}
        </nav>

        <div className="flex items-center gap-2">
          <AccountMenu profile={profile} />
          <button
            onClick={() => setOpen((o) => !o)}
            aria-label="Toggle navigation"
            className="flex size-9 items-center justify-center rounded-full border border-border md:hidden"
          >
            {open ? <X className="size-4" /> : <Menu className="size-4" />}
          </button>
        </div>
      </div>

      {open && (
        <nav className="mx-auto flex max-w-6xl flex-col gap-1 px-6 pb-5 md:hidden">
          {NAV.map((item) => (
            <Link
              key={item.to}
              to={item.to}
              activeOptions={{ exact: item.to === "/" }}
              onClick={() => setOpen(false)}
              className="rounded-2xl px-4 py-2.5 text-sm text-muted-foreground transition-colors hover:text-foreground"
              activeProps={{ className: "bg-secondary text-foreground" }}
            >
              {item.label}
            </Link>
          ))}
        </nav>
      )}
    </header>
  );
}

export function SiteFooter() {
  return (
    <footer className="border-t border-border">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-6 py-12">
        <span className="font-display text-lg">Rouletteal</span>
        <span className="text-sm text-muted-foreground">
          Practice like it is the real loop — calmly.
        </span>
      </div>
    </footer>
  );
}

export function PageIntro({
  eyebrow,
  title,
  subtitle,
}: {
  eyebrow: string;
  title: string;
  subtitle: string;
}) {
  return (
    <div className="mx-auto flex max-w-6xl flex-col gap-4 px-6 pb-14 pt-20">
      <p className="eyebrow">{eyebrow}</p>
      <h1 className="max-w-3xl text-balance font-display text-5xl leading-[1.05] sm:text-6xl">
        {title}
      </h1>
      <p className="max-w-xl text-pretty text-lg leading-relaxed text-muted-foreground">
        {subtitle}
      </p>
    </div>
  );
}
