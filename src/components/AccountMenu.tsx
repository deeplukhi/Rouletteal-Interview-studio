import { Link } from "@tanstack/react-router";
import { BarChart3, LogOut, Pencil, Settings, User as UserIcon } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { useAuth } from "@/lib/auth";
import { effectiveStreak, type Profile } from "@/lib/userData";

export function AccountMenu({ profile }: { profile: Profile | null }) {
  const { user, signOut } = useAuth();
  const queryClient = useQueryClient();
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);

  // Close on any outside click (including navigation items) and on Escape.
  useEffect(() => {
    if (!open) return;
    const onPointerDown = (event: MouseEvent | TouchEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) setOpen(false);
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    document.addEventListener("mousedown", onPointerDown);
    document.addEventListener("touchstart", onPointerDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onPointerDown);
      document.removeEventListener("touchstart", onPointerDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  if (!user) {
    return (
      <Link
        to="/auth"
        search={{ mode: "signin" as const }}
        className="rounded-full bg-foreground px-5 py-2 text-sm font-medium text-background transition-all hover:-translate-y-0.5 hover:bg-primary"
      >
        Sign in
      </Link>
    );
  }

  const photo = profile?.photo_url;
  const streak = effectiveStreak(profile);
  const totalSolved = profile?.total_solved ?? 0;

  const handleSignOut = async () => {
    await queryClient.cancelQueries();
    queryClient.clear();
    await signOut();
    setOpen(false);
  };

  const shortcut =
    "flex items-center gap-2.5 rounded-full border border-border px-4 py-2 text-sm text-muted-foreground transition-colors hover:border-foreground/30 hover:text-foreground";

  return (
    <div className="relative" ref={rootRef}>
      <button
        onClick={() => setOpen((o) => !o)}
        aria-label="Account menu"
        aria-expanded={open}
        className="flex size-10 items-center justify-center overflow-hidden rounded-full border border-border transition-all hover:-translate-y-0.5 hover:border-foreground/30"
      >
        {photo ? (
          <img src={photo} alt="" className="size-full object-cover" />
        ) : (
          <UserIcon className="size-4" />
        )}
      </button>

      {open && (
        <div className="absolute right-0 z-50 mt-3 w-72 rounded-3xl border border-border bg-card p-5 soft-shadow">
          <p className="truncate text-sm">{profile?.name ?? "Practitioner"}</p>
          <p className="truncate text-xs text-muted-foreground">{user.email}</p>

          <div className="mt-4 grid grid-cols-2 gap-3">
            <div className="rounded-2xl border border-border px-4 py-3">
              <p className="text-[11px] uppercase tracking-[0.18em] text-muted-foreground">Streak</p>
              <p className="mt-1 font-display text-2xl tabular-nums">{streak}</p>
            </div>
            <div className="rounded-2xl border border-border px-4 py-3">
              <p className="text-[11px] uppercase tracking-[0.18em] text-muted-foreground">Solved</p>
              <p className="mt-1 font-display text-2xl tabular-nums">{totalSolved}</p>
            </div>
          </div>

          <dl className="mt-4 space-y-1.5 border-t border-border pt-4 text-xs text-muted-foreground">
            <div className="flex justify-between">
              <dt>Member since</dt>
              <dd className="tabular-nums">
                {profile?.created_at ? new Date(profile.created_at).toLocaleDateString() : "—"}
              </dd>
            </div>
            <div className="flex justify-between">
              <dt>Last login</dt>
              <dd className="tabular-nums">
                {profile?.last_login ? new Date(profile.last_login).toLocaleDateString() : "—"}
              </dd>
            </div>
          </dl>

          <div className="mt-5 flex flex-col gap-2">
            <Link to="/profile" onClick={() => setOpen(false)} className={shortcut}>
              <Pencil className="size-3.5" /> Edit profile
            </Link>
            <Link to="/progress" onClick={() => setOpen(false)} className={shortcut}>
              <BarChart3 className="size-3.5" /> Progress
            </Link>
            <Link
              to="/profile"
              hash="settings"
              onClick={() => setOpen(false)}
              className={shortcut}
            >
              <Settings className="size-3.5" /> Settings
            </Link>
            <button
              onClick={handleSignOut}
              className="mt-1 flex items-center justify-center gap-2 rounded-full bg-foreground px-5 py-2 text-sm text-background transition-all hover:-translate-y-0.5 hover:bg-primary"
            >
              <LogOut className="size-3.5" /> Sign out
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
