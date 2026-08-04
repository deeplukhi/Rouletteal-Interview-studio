import { createFileRoute, Link, useNavigate, useSearch } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { motion } from "motion/react";
import { Loader2, Mail } from "lucide-react";
import { toast } from "sonner";
import { z } from "zod";
import { supabase } from "@/integrations/supabase/client";
import { lovable } from "@/integrations/lovable/index";
import { useAuth } from "@/lib/auth";

const searchSchema = z.object({
  mode: z.enum(["signin", "signup"]).optional(),
});

export const Route = createFileRoute("/auth")({
  validateSearch: searchSchema,
  head: () => ({
    meta: [
      { title: "Sign in — Rouletteal Interview Studio" },
      {
        name: "description",
        content:
          "Create your Rouletteal account to save notes, solved questions, voice recordings and your daily practice streak across devices.",
      },
      { property: "og:title", content: "Sign in — Rouletteal Interview Studio" },
      {
        property: "og:description",
        content: "Save your interview practice progress and streak across every device.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: AuthPage,
});

const credentials = z.object({
  email: z.string().trim().email("Enter a valid email address").max(255),
  password: z.string().min(8, "Password must be at least 8 characters").max(72),
});

function AuthPage() {
  const search = useSearch({ from: "/auth" });
  const navigate = useNavigate();
  const { user, loading } = useAuth();
  const [mode, setMode] = useState<"signin" | "signup">(search.mode ?? "signin");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(false);

  useEffect(() => {
    if (!loading && user) void navigate({ to: "/", replace: true });
  }, [user, loading, navigate]);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = credentials.safeParse({ email, password });
    if (!parsed.success) {
      toast.error(parsed.error.issues[0]?.message ?? "Check your details");
      return;
    }
    setBusy(true);
    try {
      if (mode === "signup") {
        const { data, error } = await supabase.auth.signUp({
          email: parsed.data.email,
          password: parsed.data.password,
          options: {
            emailRedirectTo: window.location.origin,
            data: { full_name: name.trim() || parsed.data.email.split("@")[0] },
          },
        });
        if (error) throw error;
        if (!data.session) {
          setSent(true);
          toast.success("Check your inbox to verify your email.");
          return;
        }
        toast.success("Welcome to Rouletteal");
      } else {
        const { error } = await supabase.auth.signInWithPassword({
          email: parsed.data.email,
          password: parsed.data.password,
        });
        if (error) throw error;
        toast.success("Signed in");
      }
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Something went wrong");
    } finally {
      setBusy(false);
    }
  };

  const google = async () => {
    setBusy(true);
    const result = await lovable.auth.signInWithOAuth("google", {
      redirect_uri: window.location.origin,
    });
    if (result.error) {
      setBusy(false);
      toast.error("Could not sign in with Google");
      return;
    }
    if (result.redirected) return;
    void navigate({ to: "/", replace: true });
  };

  const forgot = async () => {
    const parsed = z.string().trim().email().safeParse(email);
    if (!parsed.success) {
      toast.error("Enter your email address first");
      return;
    }
    const { error } = await supabase.auth.resetPasswordForEmail(parsed.data, {
      redirectTo: `${window.location.origin}/reset-password`,
    });
    if (error) toast.error(error.message);
    else toast.success("Password reset link sent");
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-6 py-20">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.7, ease: [0.16, 1, 0.3, 1] }}
        className="w-full max-w-md rounded-[2rem] border border-border bg-card p-9 soft-shadow sm:p-11"
      >
        <Link to="/" className="font-display text-xl tracking-tight">
          Rouletteal
        </Link>

        {sent ? (
          <div className="mt-8 space-y-4">
            <Mail className="size-6 text-accent" />
            <h1 className="font-display text-3xl leading-tight">Confirm your email</h1>
            <p className="leading-relaxed text-muted-foreground">
              We sent a verification link to <span className="text-foreground">{email}</span>. Open
              it to activate your account, then come back and sign in.
            </p>
            <button
              onClick={() => {
                setSent(false);
                setMode("signin");
              }}
              className="rounded-full border border-border px-6 py-2.5 text-sm transition-all hover:-translate-y-0.5 hover:border-foreground/30"
            >
              Back to sign in
            </button>
          </div>
        ) : (
          <>
            <h1 className="mt-7 font-display text-4xl leading-tight">
              {mode === "signin" ? "Welcome back." : "Start your streak."}
            </h1>
            <p className="mt-3 leading-relaxed text-muted-foreground">
              {mode === "signin"
                ? "Pick up your notes, solved questions and recordings on any device."
                : "Save every solved question, note and voice review to your account."}
            </p>

            <button
              onClick={google}
              disabled={busy}
              className="mt-8 flex w-full items-center justify-center gap-3 rounded-full border border-border px-6 py-3 text-sm transition-all hover:-translate-y-0.5 hover:border-foreground/30 disabled:opacity-50"
            >
              <GoogleMark />
              Continue with Google
            </button>

            <div className="my-7 flex items-center gap-4 text-[11px] uppercase tracking-[0.2em] text-muted-foreground">
              <span className="h-px flex-1 bg-border" /> or <span className="h-px flex-1 bg-border" />
            </div>

            <form onSubmit={submit} className="space-y-4">
              {mode === "signup" && (
                <Field
                  label="Name"
                  value={name}
                  onChange={setName}
                  type="text"
                  placeholder="Ada Lovelace"
                />
              )}
              <Field
                label="Email"
                value={email}
                onChange={setEmail}
                type="email"
                placeholder="you@example.com"
              />
              <Field
                label="Password"
                value={password}
                onChange={setPassword}
                type="password"
                placeholder="At least 8 characters"
              />

              <button
                type="submit"
                disabled={busy}
                className="flex w-full items-center justify-center gap-2 rounded-full bg-foreground px-6 py-3 text-sm font-medium text-background transition-all hover:-translate-y-0.5 hover:bg-primary disabled:opacity-50"
              >
                {busy && <Loader2 className="size-4 animate-spin" />}
                {mode === "signin" ? "Sign in" : "Create account"}
              </button>
            </form>

            <div className="mt-7 flex flex-wrap items-center justify-between gap-3 text-sm text-muted-foreground">
              <button
                onClick={() => setMode(mode === "signin" ? "signup" : "signin")}
                className="transition-colors hover:text-foreground"
              >
                {mode === "signin" ? "Create an account" : "I already have an account"}
              </button>
              {mode === "signin" && (
                <button onClick={forgot} className="transition-colors hover:text-foreground">
                  Forgot password?
                </button>
              )}
            </div>
          </>
        )}
      </motion.div>
    </div>
  );
}

function Field({
  label,
  value,
  onChange,
  type,
  placeholder,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  type: string;
  placeholder: string;
}) {
  return (
    <label className="block">
      <span className="eyebrow">{label}</span>
      <input
        type={type}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        maxLength={255}
        className="mt-2 w-full rounded-full border border-border bg-secondary/40 px-5 py-3 text-sm outline-none transition-colors placeholder:text-muted-foreground/70 focus:border-foreground/25"
      />
    </label>
  );
}

function GoogleMark() {
  return (
    <svg viewBox="0 0 24 24" className="size-4" aria-hidden="true">
      <path
        fill="#4285F4"
        d="M23.5 12.3c0-.8-.1-1.6-.2-2.3H12v4.5h6.5a5.6 5.6 0 0 1-2.4 3.7v3h3.9c2.3-2.1 3.5-5.2 3.5-8.9Z"
      />
      <path
        fill="#34A853"
        d="M12 24c3.2 0 5.9-1.1 7.9-2.9l-3.9-3c-1.1.7-2.4 1.1-4 1.1-3.1 0-5.7-2.1-6.6-4.9H1.4v3.1A12 12 0 0 0 12 24Z"
      />
      <path fill="#FBBC05" d="M5.4 14.3a7.2 7.2 0 0 1 0-4.6V6.6H1.4a12 12 0 0 0 0 10.8l4-3.1Z" />
      <path
        fill="#EA4335"
        d="M12 4.8c1.8 0 3.4.6 4.6 1.8l3.4-3.4A12 12 0 0 0 1.4 6.6l4 3.1C6.3 6.9 8.9 4.8 12 4.8Z"
      />
    </svg>
  );
}
