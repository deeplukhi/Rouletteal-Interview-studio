import { Link } from "@tanstack/react-router";
import { useState } from "react";
import { Menu, X } from "lucide-react";
import { AccountMenu } from "@/components/AccountMenu";
import type { Profile } from "@/lib/userData";

const NAV = [
  { to: "/", label: "Home" },
  { to: "/sheets", label: "Sheets" },
  { to: "/library", label: "Library" },
  { to: "/notes", label: "Notes" },
  { to: "/progress", label: "Progress" },
  { to: "/history", label: "History" },
  { to: "/profile", label: "Profile" },
] as const;

export function SiteHeader({ profile }: { profile: Profile | null }) {
  const [open, setOpen] = useState(false);

  return (
    <header className="fixed inset-x-0 top-0 z-40 border-b border-border/70 bg-background/80 backdrop-blur-sm">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-6 px-6 py-5 lg:px-10">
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

const FOOTER_COLUMNS = [
  {
    title: "Explore",
    links: [
      { to: "/sheets", label: "Sheets", hash: undefined, search: undefined },
      { to: "/library", label: "Library", hash: undefined, search: undefined },
      { to: "/notes", label: "Notes", hash: undefined, search: undefined },
      { to: "/progress", label: "Progress", hash: undefined, search: undefined },
      { to: "/history", label: "History", hash: undefined, search: undefined },
    ] as const,
  },
  {
    title: "Practice",
    links: [
      { to: "/", label: "Draw a question", hash: undefined, search: undefined },
      { to: "/sheets", label: "Question sheets", hash: undefined, search: undefined },
      { to: "/library", label: "Browse the pool", hash: undefined, search: undefined },
      { to: "/progress", label: "Streaks & readiness", hash: undefined, search: undefined },
      { to: "/history", label: "Past practice", hash: undefined, search: undefined },
    ] as const,
  },
  {
    title: "Account",
    links: [
      { to: "/profile", label: "Profile", hash: undefined, search: undefined },
      { to: "/profile", label: "Settings", hash: "settings", search: undefined },
      { to: "/auth", label: "Sign in", hash: undefined, search: { mode: "signin" as const } },
      {
        to: "/auth",
        label: "Create an account",
        hash: undefined,
        search: { mode: "signup" as const },
      },
    ] as const,
  },
];

export function SiteFooter() {
  return (
    <footer className="relative overflow-hidden border-t border-border">
      <div className="mx-auto max-w-6xl px-6 pt-16 lg:px-10">
        <div className="grid gap-12 md:grid-cols-[1.6fr_1fr_1fr_1fr]">
          <div className="max-w-sm space-y-5">
            <Link to="/" className="flex items-baseline gap-2.5">
              <span className="font-display text-xl tracking-tight">Rouletteal</span>
              <span className="text-[11px] uppercase tracking-[0.22em] text-muted-foreground">
                Interview studio
              </span>
            </Link>
            <p className="text-sm leading-relaxed text-muted-foreground">
              Practice like it is the real loop — calmly. Draw one question, explain your reasoning
              out loud, then write the solution in an unhurried, editorial workspace.
            </p>
            <p className="eyebrow">Issue 01 · Practice, unhurried</p>
          </div>

          {FOOTER_COLUMNS.map((col) => (
            <div key={col.title}>
              <p className="text-[11px] uppercase tracking-[0.22em] text-muted-foreground">
                {col.title}
              </p>
              <ul className="mt-4 space-y-2.5">
                {col.links.map((link) => (
                  <li key={link.label}>
                    <Link
                      to={link.to}
                      {...(link.hash !== undefined ? { hash: link.hash } : {})}
                      {...(link.search !== undefined ? { search: link.search } : {})}
                      className="text-sm text-muted-foreground transition-colors hover:text-foreground"
                    >
                      {link.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>

        <div className="mt-14 flex flex-wrap items-center justify-between gap-4 border-t border-border pt-6 pb-16 text-xs text-muted-foreground">
          <p>© {new Date().getFullYear()} Rouletteal. All rights reserved.</p>
          <p className="flex items-center gap-1.5">Practice like it is the real loop — calmly.</p>
        </div>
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
    <div className="mx-auto flex max-w-6xl flex-col gap-4 px-6 pb-14 pt-28 lg:px-10">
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
