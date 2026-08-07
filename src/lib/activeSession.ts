import { useSyncExternalStore } from "react";

export type SessionMode = "practice" | "interview";

export type SessionStatus =
  | "preview"
  | "practice"
  | "practice-completed"
  | "in-progress"
  | "completed"
  | "discarded"
  | "abandoned";

export interface ActiveSession {
  id: string;
  mode: SessionMode;
  status: SessionStatus;
  questionId: string;
  questionTitle: string;
  code: string;
  language: string;
  notes: string;
  seconds: number;
  hasRecording: boolean;
  transcript: string | null;
  startedAt: string;
  updatedAt: string;
}

const KEY = "rouletteal.activeSession.v1";

let cached: ActiveSession | null = null;
let cachedRaw: string | null = null;
const listeners = new Set<() => void>();

function read(): ActiveSession | null {
  if (typeof window === "undefined") return null;
  let raw: string | null = null;
  try {
    raw = window.localStorage.getItem(KEY);
  } catch {
    raw = null;
  }
  if (raw === cachedRaw) return cached;
  cachedRaw = raw;
  try {
    cached = raw ? (JSON.parse(raw) as ActiveSession) : null;
  } catch {
    cached = null;
  }
  return cached;
}

function emit() {
  listeners.forEach((l) => l());
}

function write(next: ActiveSession | null) {
  try {
    if (next) window.localStorage.setItem(KEY, JSON.stringify(next));
    else window.localStorage.removeItem(KEY);
  } catch {
    /* storage unavailable */
  }
  cachedRaw = next ? JSON.stringify(next) : null;
  cached = next;
  emit();
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  const onStorage = (e: StorageEvent) => {
    if (e.key === KEY) {
      cachedRaw = null;
      emit();
    }
  };
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", onStorage);
  };
}

export function useActiveSession() {
  return useSyncExternalStore(subscribe, read, () => null);
}

export function getActiveSession() {
  return read();
}

export function startSession(input: {
  mode: SessionMode;
  questionId: string;
  questionTitle: string;
  code: string;
  language?: string;
}): ActiveSession {
  const now = new Date().toISOString();
  const session: ActiveSession = {
    id: `${input.questionId}-${Date.now()}`,
    mode: input.mode,
    status: input.mode === "interview" ? "in-progress" : "practice",
    questionId: input.questionId,
    questionTitle: input.questionTitle,
    code: input.code,
    language: input.language ?? "javascript",
    notes: "",
    seconds: 0,
    hasRecording: false,
    transcript: null,
    startedAt: now,
    updatedAt: now,
  };
  write(session);
  return session;
}

export function patchSession(patch: Partial<ActiveSession>) {
  const current = read();
  if (!current) return;
  const next = { ...current, ...patch, updatedAt: new Date().toISOString() };
  if (JSON.stringify({ ...next, updatedAt: "" }) === JSON.stringify({ ...current, updatedAt: "" })) {
    return;
  }
  write(next);
}

export function clearSession() {
  write(null);
}

export function relativeTime(iso: string) {
  const diff = Date.now() - new Date(iso).getTime();
  const mins = Math.round(diff / 60000);
  if (mins < 1) return "just now";
  if (mins < 60) return `${mins} minute${mins === 1 ? "" : "s"} ago`;
  const hours = Math.round(mins / 60);
  if (hours < 24) return `${hours} hour${hours === 1 ? "" : "s"} ago`;
  const days = Math.round(hours / 24);
  return `${days} day${days === 1 ? "" : "s"} ago`;
}
