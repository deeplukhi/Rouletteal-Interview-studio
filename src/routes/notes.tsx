import { createFileRoute, Link } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { motion } from "motion/react";
import { Pencil, Plus, Save, Search, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { SiteFooter, SiteHeader, PageIntro } from "@/components/SiteHeader";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { useUserData } from "@/hooks/useUserData";
import { cn } from "@/lib/utils";
import type { NoteRow } from "@/lib/userData";

export const Route = createFileRoute("/notes")({
  head: () => ({
    meta: [
      { title: "Notes — Your Notebook" },
      {
        name: "description",
        content:
          "A quiet, private notebook for your interview prep — capture ideas, approaches and reflections without distraction.",
      },
      { property: "og:title", content: "Notes — Your Notebook" },
      {
        property: "og:description",
        content: "A simple, calm place to keep your own notes.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: NotesPage,
});

function NotesPage() {
  const { signedIn, profile, notes, saveNote, deleteNote } = useUserData();

  const [activeId, setActiveId] = useState<string | null>(null);
  const [query, setQuery] = useState("");
  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [editing, setEditing] = useState(false);
  const [status, setStatus] = useState<"idle" | "saving" | "saved">("idle");
  const [deleteOpen, setDeleteOpen] = useState(false);

  const activeNote = useMemo(
    () => notes.find((n) => n.question_id === activeId) ?? null,
    [notes, activeId],
  );

  const isDraft = activeId !== null && !activeNote;

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return notes;
    return notes.filter(
      (n) =>
        (n.title ?? "").toLowerCase().includes(q) || (n.content ?? "").toLowerCase().includes(q),
    );
  }, [notes, query]);

  const openNote = (note: NoteRow) => {
    setActiveId(note.question_id);
    setTitle(note.title ?? "Untitled note");
    setContent(note.content);
    setEditing(false);
    setStatus("idle");
  };

  const createNote = () => {
    setActiveId(crypto.randomUUID());
    setTitle("Untitled note");
    setContent("");
    setEditing(true);
    setStatus("idle");
  };

  const cancelEditing = () => {
    if (isDraft) {
      setActiveId(null);
      setTitle("");
      setContent("");
      setEditing(false);
      setStatus("idle");
      return;
    }
    setTitle(activeNote?.title ?? "Untitled note");
    setContent(activeNote?.content ?? "");
    setEditing(false);
    setStatus("idle");
  };

  const save = () => {
    if (!activeId || !signedIn) return;
    setStatus("saving");
    saveNote(
      { questionId: activeId, title, content },
      {
        onSuccess: () => {
          setStatus("saved");
          setEditing(false);
        },
        onError: () => {
          setStatus("idle");
          toast.error("Could not save your note");
        },
      },
    );
  };

  const confirmDelete = () => {
    if (!activeId || !signedIn) return;
    deleteNote(activeId, {
      onSuccess: () => {
        setDeleteOpen(false);
        setActiveId(null);
        setTitle("");
        setContent("");
        setEditing(false);
        setStatus("idle");
        const next = notes.find((n) => n.question_id !== activeId);
        if (next) openNote(next);
      },
      onError: () => {
        setDeleteOpen(false);
        toast.error("Could not delete your note");
      },
    });
  };

  const actionButton =
    "inline-flex items-center gap-2 rounded-full bg-foreground px-5 py-2.5 text-sm text-background transition-all hover:-translate-y-0.5 hover:bg-primary disabled:opacity-60";
  const newNoteButton =
    "group inline-flex items-center justify-center gap-2.5 rounded-full bg-foreground px-5 py-3 text-sm font-medium text-background transition-all duration-300 hover:-translate-y-0.5 hover:bg-primary hover:lift-shadow disabled:opacity-60";
  const ghostButton =
    "inline-flex items-center gap-2 rounded-full border border-border px-4 py-2 text-sm transition-colors hover:border-foreground/30";
  const mutedButton =
    "inline-flex items-center gap-2 rounded-full border border-border px-4 py-2 text-sm text-muted-foreground transition-colors hover:border-foreground/30 hover:text-foreground";

  return (
    <div className="min-h-screen overflow-x-hidden bg-background">
      <SiteHeader profile={profile} />
      <PageIntro
        eyebrow="Chapter 06 · Notebook"
        title="A notebook in your own words."
        subtitle="A quiet, private workspace — write freely, tag lightly, search anytime."
      />

      <main className="mx-auto max-w-6xl px-6 pb-28 lg:px-10">
        {!signedIn ? (
          <div className="flex flex-col items-center gap-3 rounded-[2rem] border border-border bg-card px-8 py-20 text-center soft-shadow">
            <h2 className="font-display text-3xl">Sign in to open your notebook</h2>
            <p className="max-w-md text-pretty leading-relaxed text-muted-foreground">
              Notes are saved to your account so they follow you across devices.
            </p>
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
          >
            {notes.length === 0 ? (
              <div className="flex flex-col items-center justify-center gap-4 rounded-[2rem] border border-border bg-card px-8 py-24 text-center soft-shadow">
                <p className="font-display text-3xl">No notes yet</p>
                <p className="max-w-sm text-pretty leading-relaxed text-muted-foreground">
                  Create your first note to get started.
                </p>
                <button onClick={createNote} className={cn(newNoteButton, "mt-3 px-6")}>
                  <Plus className="size-4 transition-transform duration-300 group-hover:rotate-90" />{" "}
                  New Note
                </button>
              </div>
            ) : (
              <div className="grid gap-6 lg:grid-cols-[22rem_1fr]">
                <aside className="flex flex-col gap-5 rounded-[2rem] border border-border bg-card p-6 soft-shadow">
                  <div className="flex items-center gap-3">
                    <div className="relative flex-1">
                      <Search className="pointer-events-none absolute left-4 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
                      <input
                        value={query}
                        onChange={(e) => setQuery(e.target.value)}
                        placeholder="Search notes"
                        className="w-full rounded-full border border-border bg-background py-2.5 pl-11 pr-4 text-sm outline-none focus:border-foreground/30"
                      />
                    </div>
                    <button onClick={createNote} className={cn(newNoteButton, "h-10 px-4")}>
                      <Plus className="size-4 transition-transform duration-300 group-hover:rotate-90" />{" "}
                      New Note
                    </button>
                  </div>

                  <p className="eyebrow pt-1">
                    {filtered.length} note{filtered.length === 1 ? "" : "s"}
                  </p>

                  <ul className="max-h-[22rem] space-y-2 overflow-y-auto pr-1">
                    {filtered.length === 0 && (
                      <li className="py-6 text-center text-sm text-muted-foreground">
                        No notes match your search.
                      </li>
                    )}
                    {filtered.map((n) => (
                      <li key={n.question_id}>
                        <button
                          onClick={() => openNote(n)}
                          className={cn(
                            "w-full rounded-2xl border border-border px-4 py-3 text-left transition-colors hover:border-foreground/30",
                            activeId === n.question_id && "bg-secondary",
                          )}
                        >
                          <p className="truncate text-sm">{n.title || "Untitled note"}</p>
                          <p className="mt-1 text-xs text-muted-foreground">
                            {new Date(n.updated_at).toLocaleDateString()}
                          </p>
                        </button>
                      </li>
                    ))}
                  </ul>
                </aside>

                <section className="flex flex-col rounded-[2rem] border border-border bg-card p-8 soft-shadow">
                  {!activeId ? (
                    <div className="flex min-h-[24rem] flex-1 flex-col items-center justify-center gap-3 text-center">
                      <p className="font-display text-2xl">Pick a note</p>
                      <p className="max-w-md text-pretty leading-relaxed text-muted-foreground">
                        Choose a note from your list, or start something new.
                      </p>
                    </div>
                  ) : editing ? (
                    <div className="flex flex-1 flex-col">
                      <div className="flex flex-wrap items-center justify-between gap-3">
                        <input
                          value={title}
                          onChange={(e) => setTitle(e.target.value)}
                          placeholder="Untitled note"
                          className="min-w-0 flex-1 border-none bg-transparent font-display text-3xl outline-none placeholder:text-muted-foreground/60"
                        />
                        <div className="flex items-center gap-2">
                          <button onClick={cancelEditing} className={ghostButton}>
                            Cancel
                          </button>
                          <button
                            onClick={save}
                            disabled={status === "saving"}
                            className={actionButton}
                          >
                            <Save className="size-4" /> Save
                          </button>
                        </div>
                      </div>
                      <textarea
                        value={content}
                        onChange={(e) => setContent(e.target.value)}
                        placeholder="Write anything — an approach, an idea, a reflection…"
                        className="mt-6 min-h-[20rem] w-full flex-1 resize-y rounded-3xl border border-border bg-background p-6 text-sm leading-relaxed outline-none focus:border-foreground/30"
                      />
                    </div>
                  ) : (
                    <div className="flex flex-1 flex-col">
                      <div className="flex flex-wrap items-center justify-between gap-3">
                        <h2 className="min-w-0 flex-1 font-display text-3xl">{title}</h2>
                        <div className="flex items-center gap-2">
                          {status === "saved" && (
                            <span className="text-[11px] uppercase tracking-[0.18em] text-muted-foreground">
                              Saved
                            </span>
                          )}
                          <button onClick={() => setEditing(true)} className={ghostButton}>
                            <Pencil className="size-3.5" /> Edit
                          </button>
                          <button onClick={() => setDeleteOpen(true)} className={mutedButton}>
                            <Trash2 className="size-3.5" /> Delete
                          </button>
                        </div>
                      </div>
                      <div className="mt-6 min-h-[20rem] flex-1 whitespace-pre-wrap text-[0.95rem] leading-relaxed">
                        {content || (
                          <span className="text-muted-foreground">This note is empty.</span>
                        )}
                      </div>
                    </div>
                  )}
                </section>
              </div>
            )}
          </motion.div>
        )}
      </main>

      <AlertDialog open={deleteOpen} onOpenChange={setDeleteOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete this note?</AlertDialogTitle>
            <AlertDialogDescription>
              {activeId
                ? `"${title}" will be permanently deleted. This cannot be undone.`
                : "This note will be permanently deleted. This cannot be undone."}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel className="rounded-full">Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={confirmDelete}
              className="rounded-full bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <SiteFooter />
    </div>
  );
}
