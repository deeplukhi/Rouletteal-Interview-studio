import { Link } from "@tanstack/react-router";
import { LogOut, User as UserIcon } from "lucide-react";
import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { useAuth } from "@/lib/auth";
import type { Profile } from "@/lib/userData";

export function AccountMenu({ profile }: { profile: Profile | null }) {
  const { user, signOut } = useAuth();
  const queryClient = useQueryClient();
  const [open, setOpen] = useState(false);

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

  const label = profile?.name ?? user.email ?? "Account";
  const photo = profile?.photo_url;

  const handleSignOut = async () => {
    await queryClient.cancelQueries();
    queryClient.clear();
    await signOut();
    setOpen(false);
  };

  return (
    <div className="relative">
      <button
        onClick={() => setOpen((o) => !o)}
        className="flex items-center gap-2.5 rounded-full border border-border py-1.5 pl-1.5 pr-4 text-sm transition-all hover:-translate-y-0.5 hover:border-foreground/30"
      >
        {photo ? (
          <img src={photo} alt="" className="size-7 rounded-full object-cover" />
        ) : (
          <span className="flex size-7 items-center justify-center rounded-full bg-secondary">
            <UserIcon className="size-3.5" />
          </span>
        )}
        <span className="max-w-[10rem] truncate">{label}</span>
      </button>

      {open && (
        <div className="absolute right-0 z-50 mt-3 w-64 rounded-3xl border border-border bg-card p-5 soft-shadow">
          <p className="truncate text-sm">{profile?.name ?? "Practitioner"}</p>
          <p className="truncate text-xs text-muted-foreground">{user.email}</p>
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
          <button
            onClick={handleSignOut}
            className="mt-5 flex w-full items-center justify-center gap-2 rounded-full border border-border px-5 py-2 text-sm transition-colors hover:border-foreground/30"
          >
            <LogOut className="size-3.5" /> Sign out
          </button>
        </div>
      )}
    </div>
  );
}
