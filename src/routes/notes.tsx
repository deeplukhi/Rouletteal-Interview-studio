import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useMemo, useRef, useState } from "react";
import { motion } from "motion/react";
import { Eye, FolderPlus, Pencil, Plus, Search, Trash2 } from "lucide-react";
import { SiteFooter, SiteHeader, PageIntro } from "@/components/SiteHeader";
import { useUserData } from "@/hooks/useUserData";
import { useCollections } from "@/lib/collections";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/notes")({
  head: () => ({
    meta: [
      { title: "Notes — Markdown Interview Notebook" },
      {
        name: "description",
        content:
          "A calm markdown notebook for your interview prep: search, folder organisation and autosave across devices.",
      },
      { property: "og:title", content: "Notes — Markdown Interview Notebook" },
      {
        property: "og:description",
        content: "Write markdown notes per question, organise them in folders and search instantly.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: NotesPage,
});

/** Minimal markdown renderer — headings, emphasis, code, lists and links. */
function renderMarkdown(src: string) {
  const escape = (s: string) =>
    s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
  const inline = (s: string) =>
    escape(s)
      .replace(/`([^`]+)`/g, '<code class="rounded bg-secondary px-1.5 py-0.5 font-mono text-[0.85em]">$1</code>')
      .replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>")
      .replace(/\*([^*]+)\*/g, "<em>$1</em>")
      .replace(/\[([^\]]+)\]\(([^)]+)\)/g, '<a class="underline" href="$2">$1</a>');

  const out: string[] = [];
  let list = false;
  for (const raw of src.split("\n")) {
    const line = raw.trimEnd();
    const bullet = /^\s*[-*]\s+(.*)$/.exec(line);
    if (bullet) {
      if (!list) {
        out.push('<ul class="my-3 list-disc space-y-1 pl-5">');
        list = true;
      }
      out.push(`<li>${inline(bullet[1] ?? "")}</li>`);
      continue;
    }
    if (list) {
      out.push("</ul>");
      list = false;
    }
    const heading = /^(#{1,3})\s+(.*)$/.exec(line);
    if (heading) {
      const sizes = ["text-3xl", "text-2xl", "text-xl"];
      const level = (heading[1] ?? "#").length;
      out.push(
        `<h${level} class="mt-6 font-display ${sizes[level - 1]}">${inline(heading[2] ?? "")}</h${level}>`,
      );
      continue;
    }
    if (!line) continue;
    out.push(`<p class="mt-3 leading-relaxed">${inline(line)}</p>`);
  }
  if (list) out.push("</ul>");
  return out.join("");
}

function NotesPage() {
  const { signedIn, profile, notes, saveNote, deleteNote } = useUserData();
  const store = useCollections();

  const [activeId, setActiveId] = useState<string | null>(null);
  const [query, setQuery] = useState("");
  const [folderFilter, setFolderFilter] = useState("All");
  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [preview, setPreview] = useState(false);
  const [status, setStatus] = useState<"idle" | "saving" | "saved">("idle");
  const [newFolder, setNewFolder] = useState("");
  const loadedFor = useRef<string | null>(null);

  const active = useMemo(
    () => notes.find((n) => n.question_id === activeId) ?? null,
    [notes, activeId],
  );

  useEffect(() => {
    if (!activeId || loadedFor.current === activeId) return;
    loadedFor.current = activeId;
    setTitle(active?.title ?? "Untitled note");
    setContent(active?.content ?? "");
  }, [activeId, active]);

  // Autosave with a gentle debounce.
  useEffect(() => {
    if (!activeId || !signedIn || loadedFor.current !== activeId) return;
    if ((active?.content ?? "") === content && (active?.title ?? "") === title) return;
    setStatus("saving");
    const t = window.setTimeout(() => {
      saveNote({ questionId: activeId, title, content });
      setStatus("saved");
    }, 700);
    return () => window.clearTimeout(t);
  }, [content, title, activeId, signedIn, active, saveNote]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return notes.filter((n) => {
      const folder = store.noteFolders[n.question_id] ?? "Inbox";
      if (folderFilter !== "All" && folder !== folderFilter) return false;
      if (!q) return true;
      return (
        (n.title ?? "").toLowerCase().includes(q) || (n.content ?? "").toLowerCase().includes(q)
      );
    });
  }, [notes, query, folderFilter, store.noteFolders]);

  const createNote = () => {
    const id = `note-${Date.now()}`;
    loadedFor.current = id;
    setActiveId(id);
    setTitle("Untitled note");
    setContent("");
    saveNote({ questionId: id, title: "Untitled note", content: "" });
    store.setNoteFolder(id, folderFilter === "All" ? "Inbox" : folderFilter);
  };

  return (
    <div className="min-h-screen overflow-x-hidden bg-background">
      <SiteHeader profile={profile} />
      <PageIntro
        eyebrow="Chapter 06 · Notebook"
        title="Notes that stay quiet until you need them."
        subtitle="Markdown, folders, instant search and autosave — a notebook that keeps pace with your practice."
      />

      <main className="mx-auto max-w-6xl px-6 pb-28">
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
            className="grid gap-6 lg:grid-cols-[22rem_1fr]"
          >
            <aside className="space-y-5 rounded-[2rem] border border-border bg-card p-6 soft-shadow">
              <div className="relative">
                <Search className="pointer-events-none absolute left-4 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
                <input
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Search notes"
                  className="w-full rounded-full border border-border bg-background py-2.5 pl-11 pr-4 text-sm outline-none focus:border-foreground/30"
                />
              </div>

              <div className="flex flex-wrap gap-2">
                {["All", ...store.folders].map((f) => (
                  <button
                    key={f}
                    onClick={() => setFolderFilter(f)}
                    className={cn(
                      "rounded-full border border-border px-4 py-1.5 text-xs transition-colors hover:border-foreground/30",
                      folderFilter === f && "border-transparent bg-foreground text-background",
                    )}
                  >
                    {f}
                  </button>
                ))}
              </div>

              <div className="flex gap-2">
                <input
                  value={newFolder}
                  onChange={(e) => setNewFolder(e.target.value)}
                  placeholder="New folder"
                  className="min-w-0 flex-1 rounded-full border border-border bg-background px-4 py-2 text-xs outline-none focus:border-foreground/30"
                />
                <button
                  onClick={() => {
                    store.addFolder(newFolder);
                    setNewFolder("");
                  }}
                  aria-label="Add folder"
                  className="flex size-9 shrink-0 items-center justify-center rounded-full border border-border transition-colors hover:border-foreground/30"
                >
                  <FolderPlus className="size-4" />
                </button>
              </div>

              <button
                onClick={createNote}
                className="flex w-full items-center justify-center gap-2 rounded-full bg-foreground px-5 py-2.5 text-sm text-background transition-all hover:-translate-y-0.5 hover:bg-primary"
              >
                <Plus className="size-4" /> New note
              </button>

              <ul className="max-h-[26rem] space-y-2 overflow-y-auto pr-1">
                {filtered.length === 0 && (
                  <li className="py-6 text-center text-sm text-muted-foreground">No notes found.</li>
                )}
                {filtered.map((n) => (
                  <li key={n.question_id}>
                    <button
                      onClick={() => setActiveId(n.question_id)}
                      className={cn(
                        "w-full rounded-2xl border border-border px-4 py-3 text-left transition-colors hover:border-foreground/30",
                        activeId === n.question_id && "bg-secondary",
                      )}
                    >
                      <p className="truncate text-sm">{n.title || "Untitled note"}</p>
                      <p className="mt-1 truncate text-xs text-muted-foreground">
                        {store.noteFolders[n.question_id] ?? "Inbox"} ·{" "}
                        {new Date(n.updated_at).toLocaleDateString()}
                      </p>
                    </button>
                  </li>
                ))}
              </ul>
            </aside>

            <section className="rounded-[2rem] border border-border bg-card p-8 soft-shadow">
              {!activeId ? (
                <div className="flex h-full min-h-[24rem] flex-col items-center justify-center gap-3 text-center">
                  <h2 className="font-display text-3xl">Pick a note, or start a new one</h2>
                  <p className="max-w-md text-pretty leading-relaxed text-muted-foreground">
                    Everything you write here autosaves as you type.
                  </p>
                </div>
              ) : (
                <>
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <input
                      value={title}
                      onChange={(e) => setTitle(e.target.value)}
                      className="min-w-0 flex-1 border-none bg-transparent font-display text-3xl outline-none"
                      placeholder="Note title"
                    />
                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => setPreview((p) => !p)}
                        className="flex items-center gap-2 rounded-full border border-border px-4 py-1.5 text-xs transition-colors hover:border-foreground/30"
                      >
                        {preview ? <Pencil className="size-3.5" /> : <Eye className="size-3.5" />}
                        {preview ? "Edit" : "Preview"}
                      </button>
                      <button
                        onClick={() => {
                          deleteNote(activeId);
                          setActiveId(null);
                          loadedFor.current = null;
                        }}
                        className="flex items-center gap-2 rounded-full border border-border px-4 py-1.5 text-xs text-muted-foreground transition-colors hover:border-foreground/30 hover:text-foreground"
                      >
                        <Trash2 className="size-3.5" /> Delete
                      </button>
                    </div>
                  </div>

                  <div className="mt-4 flex flex-wrap items-center gap-2 border-b border-border pb-5">
                    <span className="eyebrow">Folder</span>
                    {store.folders.map((f) => (
                      <button
                        key={f}
                        onClick={() => store.setNoteFolder(activeId, f)}
                        className={cn(
                          "rounded-full border border-border px-3.5 py-1 text-xs transition-colors hover:border-foreground/30",
                          (store.noteFolders[activeId] ?? "Inbox") === f &&
                            "border-transparent bg-foreground text-background",
                        )}
                      >
                        {f}
                      </button>
                    ))}
                    <span className="ml-auto font-mono text-[11px] uppercase tracking-[0.18em] text-muted-foreground">
                      {status === "saving" ? "Saving…" : status === "saved" ? "Saved" : "Autosave on"}
                    </span>
                  </div>

                  {preview ? (
                    <div
                      className="mt-6 min-h-[22rem] text-[0.95rem]"
                      dangerouslySetInnerHTML={{ __html: renderMarkdown(content) }}
                    />
                  ) : (
                    <textarea
                      value={content}
                      onChange={(e) => setContent(e.target.value)}
                      placeholder={"# Approach\n\n- Start with the brute force\n- Then optimise with a hash map"}
                      className="mt-6 min-h-[22rem] w-full resize-y rounded-3xl border border-border bg-background p-6 font-mono text-sm leading-relaxed outline-none focus:border-foreground/30"
                    />
                  )}
                </>
              )}
            </section>
          </motion.div>
        )}
      </main>

      <SiteFooter />
    </div>
  );
}
