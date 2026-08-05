import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import { motion } from "motion/react";
import { toast } from "sonner";
import { Camera, LogOut, ShieldCheck } from "lucide-react";
import { SiteFooter, SiteHeader, PageIntro } from "@/components/SiteHeader";
import { useUserData } from "@/hooks/useUserData";
import { useAuth } from "@/lib/auth";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/profile")({
  head: () => ({
    meta: [
      { title: "Profile — Your Rouletteal Account" },
      {
        name: "description",
        content:
          "Edit your avatar, username, bio and daily goal, and manage account settings for your interview practice studio.",
      },
      { property: "og:title", content: "Profile — Your Rouletteal Account" },
      {
        property: "og:description",
        content: "Avatar, username, bio, daily goal and account settings in one calm page.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: ProfilePage,
});

function ProfilePage() {
  const { user, signOut } = useAuth();
  const { signedIn, profile, updateProfile, savingProfile, uploadAvatar, uploadingAvatar } =
    useUserData();
  const fileRef = useRef<HTMLInputElement>(null);

  const [name, setName] = useState("");
  const [username, setUsername] = useState("");
  const [bio, setBio] = useState("");
  const [dailyGoal, setDailyGoal] = useState(3);
  const hydrated = useRef(false);

  useEffect(() => {
    if (!profile || hydrated.current) return;
    hydrated.current = true;
    setName(profile.name ?? "");
    setUsername(profile.username ?? "");
    setBio(profile.bio ?? "");
    setDailyGoal(profile.daily_goal ?? 3);
  }, [profile]);

  const save = async () => {
    try {
      await updateProfile({ name, username, bio, daily_goal: dailyGoal });
      toast.success("Profile updated");
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Could not save profile");
    }
  };

  const onAvatar = async (file?: File) => {
    if (!file) return;
    try {
      await uploadAvatar(file);
      toast.success("Avatar updated");
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Upload failed");
    }
  };

  const sendReset = async () => {
    if (!user?.email) return;
    const { error } = await supabase.auth.resetPasswordForEmail(user.email, {
      redirectTo: `${window.location.origin}/reset-password`,
    });
    if (error) toast.error(error.message);
    else toast.success("Password reset link sent");
  };

  return (
    <div className="min-h-screen overflow-x-hidden bg-background">
      <SiteHeader profile={profile} />
      <PageIntro
        eyebrow="Chapter 07 · Account"
        title="The details behind the practice."
        subtitle="Your name, your goal, your face — kept tidy and private."
      />

      <main className="mx-auto max-w-4xl px-6 pb-28">
        {!signedIn ? (
          <div className="flex flex-col items-center gap-3 rounded-[2rem] border border-border bg-card px-8 py-20 text-center soft-shadow">
            <h2 className="font-display text-3xl">Sign in to view your profile</h2>
            <Link
              to="/auth"
              search={{ mode: "signin" as const }}
              className="mt-3 rounded-full bg-foreground px-6 py-2.5 text-sm text-background transition-all hover:-translate-y-0.5 hover:bg-primary"
            >
              Sign in
            </Link>
          </div>
        ) : (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
            className="space-y-8"
          >
            <section className="flex flex-wrap items-center gap-7 rounded-[2rem] border border-border bg-card p-8 soft-shadow">
              <div className="relative">
                <div className="flex size-24 items-center justify-center overflow-hidden rounded-full border border-border bg-secondary font-display text-3xl">
                  {profile?.photo_url ? (
                    <img
                      src={profile.photo_url}
                      alt={`${profile?.name ?? "Your"} avatar`}
                      className="size-full object-cover"
                    />
                  ) : (
                    (profile?.name ?? user?.email ?? "?").slice(0, 1).toUpperCase()
                  )}
                </div>
                <button
                  onClick={() => fileRef.current?.click()}
                  disabled={uploadingAvatar}
                  aria-label="Upload avatar"
                  className="absolute -bottom-1 -right-1 flex size-9 items-center justify-center rounded-full border border-border bg-background transition-all hover:-translate-y-0.5 hover:border-foreground/30"
                >
                  <Camera className="size-4" />
                </button>
                <input
                  ref={fileRef}
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={(e) => void onAvatar(e.target.files?.[0])}
                />
              </div>
              <div className="min-w-0">
                <p className="font-display text-3xl">{profile?.name || "Your name"}</p>
                <p className="mt-1 text-muted-foreground">{profile?.email ?? user?.email}</p>
                <p className="mt-3 text-xs uppercase tracking-[0.18em] text-muted-foreground">
                  Member since{" "}
                  {profile?.created_at
                    ? new Date(profile.created_at).toLocaleDateString()
                    : "—"}{" "}
                  · Last login{" "}
                  {profile?.last_login ? new Date(profile.last_login).toLocaleDateString() : "—"}
                </p>
              </div>
            </section>

            <section className="space-y-6 rounded-[2rem] border border-border bg-card p-8 soft-shadow">
              <h2 className="font-display text-2xl">Edit profile</h2>
              <div className="grid gap-5 sm:grid-cols-2">
                <Field label="Name">
                  <input
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="w-full rounded-full border border-border bg-background px-5 py-2.5 text-sm outline-none focus:border-foreground/30"
                    placeholder="Ada Lovelace"
                  />
                </Field>
                <Field label="Username">
                  <input
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    className="w-full rounded-full border border-border bg-background px-5 py-2.5 text-sm outline-none focus:border-foreground/30"
                    placeholder="ada"
                  />
                </Field>
              </div>
              <Field label="Bio">
                <textarea
                  value={bio}
                  onChange={(e) => setBio(e.target.value)}
                  rows={4}
                  className="w-full resize-y rounded-3xl border border-border bg-background px-5 py-4 text-sm outline-none focus:border-foreground/30"
                  placeholder="Preparing for backend interviews. Graphs are my weak spot."
                />
              </Field>
              <Field label={`Daily goal — ${dailyGoal} question${dailyGoal === 1 ? "" : "s"}`}>
                <input
                  type="range"
                  min={1}
                  max={10}
                  value={dailyGoal}
                  onChange={(e) => setDailyGoal(Number(e.target.value))}
                  className="w-full accent-primary"
                />
              </Field>
              <button
                onClick={() => void save()}
                disabled={savingProfile}
                className="rounded-full bg-foreground px-7 py-2.5 text-sm text-background transition-all hover:-translate-y-0.5 hover:bg-primary disabled:opacity-60"
              >
                {savingProfile ? "Saving…" : "Save changes"}
              </button>
            </section>

            <section className="space-y-5 rounded-[2rem] border border-border bg-card p-8 soft-shadow">
              <h2 className="font-display text-2xl">Account settings</h2>
              <div className="flex flex-wrap items-center justify-between gap-4 border-t border-border pt-5">
                <div>
                  <p className="flex items-center gap-2 text-sm">
                    <ShieldCheck className="size-4" /> Password
                  </p>
                  <p className="mt-1 text-sm text-muted-foreground">
                    We'll email a secure reset link to {profile?.email ?? user?.email}.
                  </p>
                </div>
                <button
                  onClick={() => void sendReset()}
                  className="rounded-full border border-border px-5 py-2 text-sm transition-all hover:-translate-y-0.5 hover:border-foreground/30"
                >
                  Send reset link
                </button>
              </div>
              <div className="flex flex-wrap items-center justify-between gap-4 border-t border-border pt-5">
                <div>
                  <p className="flex items-center gap-2 text-sm">
                    <LogOut className="size-4" /> Sign out
                  </p>
                  <p className="mt-1 text-sm text-muted-foreground">
                    End this session on the current device.
                  </p>
                </div>
                <button
                  onClick={() => void signOut()}
                  className="rounded-full border border-border px-5 py-2 text-sm transition-all hover:-translate-y-0.5 hover:border-foreground/30"
                >
                  Sign out
                </button>
              </div>
            </section>
          </motion.div>
        )}
      </main>

      <SiteFooter />
    </div>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="block space-y-2">
      <span className="eyebrow">{label}</span>
      {children}
    </label>
  );
}
