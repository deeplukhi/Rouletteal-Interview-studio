import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { motion } from "motion/react";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";
import { z } from "zod";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/reset-password")({
  head: () => ({
    meta: [
      { title: "Reset password — Rouletteal" },
      {
        name: "description",
        content: "Choose a new password for your Rouletteal interview practice account.",
      },
      { property: "og:title", content: "Reset password — Rouletteal" },
      {
        property: "og:description",
        content: "Choose a new password for your Rouletteal account.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: ResetPassword,
});

function ResetPassword() {
  const navigate = useNavigate();
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = z
      .string()
      .min(8, "Password must be at least 8 characters")
      .max(72)
      .safeParse(password);
    if (!parsed.success) {
      toast.error(parsed.error.issues[0]?.message ?? "Invalid password");
      return;
    }
    setBusy(true);
    const { error } = await supabase.auth.updateUser({ password: parsed.data });
    setBusy(false);
    if (error) {
      toast.error(error.message);
      return;
    }
    toast.success("Password updated");
    void navigate({ to: "/", replace: true });
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-6 py-20">
      <motion.form
        onSubmit={submit}
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.7, ease: [0.16, 1, 0.3, 1] }}
        className="w-full max-w-md space-y-6 rounded-[2rem] border border-border bg-card p-9 soft-shadow sm:p-11"
      >
        <h1 className="font-display text-4xl leading-tight">Set a new password</h1>
        <p className="leading-relaxed text-muted-foreground">
          Choose something at least 8 characters long. You will stay signed in afterwards.
        </p>
        <label className="block">
          <span className="eyebrow">New password</span>
          <input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="At least 8 characters"
            className="mt-2 w-full rounded-full border border-border bg-secondary/40 px-5 py-3 text-sm outline-none transition-colors placeholder:text-muted-foreground/70 focus:border-foreground/25"
          />
        </label>
        <button
          type="submit"
          disabled={busy}
          className="flex w-full items-center justify-center gap-2 rounded-full bg-foreground px-6 py-3 text-sm font-medium text-background transition-all hover:-translate-y-0.5 hover:bg-primary disabled:opacity-50"
        >
          {busy && <Loader2 className="size-4 animate-spin" />}
          Update password
        </button>
      </motion.form>
    </div>
  );
}
