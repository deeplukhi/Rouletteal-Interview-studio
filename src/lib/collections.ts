import { useCallback, useSyncExternalStore } from "react";

/**
 * Lightweight client-side store for library organisation that lives on the device:
 * bookmarks, favourites, revision flags, note folders and custom collections.
 */
export interface CollectionsState {
  bookmarks: string[];
  favorites: string[];
  revision: string[];
  collections: { id: string; name: string; questionIds: string[] }[];
  noteFolders: Record<string, string>;
  folders: string[];
}

const KEY = "rouletteal.collections.v1";

const empty: CollectionsState = {
  bookmarks: [],
  favorites: [],
  revision: [],
  collections: [],
  noteFolders: {},
  folders: ["Inbox"],
};

let state: CollectionsState = empty;
let hydrated = false;
const listeners = new Set<() => void>();

function read(): CollectionsState {
  if (typeof window === "undefined") return empty;
  try {
    const raw = window.localStorage.getItem(KEY);
    if (!raw) return empty;
    return { ...empty, ...(JSON.parse(raw) as Partial<CollectionsState>) };
  } catch {
    return empty;
  }
}

function emit() {
  listeners.forEach((l) => l());
}

function subscribe(listener: () => void) {
  if (!hydrated) {
    hydrated = true;
    state = read();
  }
  listeners.add(listener);
  return () => listeners.delete(listener);
}

function getSnapshot() {
  if (!hydrated && typeof window !== "undefined") {
    hydrated = true;
    state = read();
  }
  return state;
}

const getServerSnapshot = () => empty;

export function setCollections(update: (prev: CollectionsState) => CollectionsState) {
  state = update(getSnapshot());
  try {
    window.localStorage.setItem(KEY, JSON.stringify(state));
  } catch {
    /* storage unavailable — keep in-memory only */
  }
  emit();
}

const toggleIn = (list: string[], id: string) =>
  list.includes(id) ? list.filter((x) => x !== id) : [...list, id];

export function useCollections() {
  const snapshot = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);

  const toggleBookmark = useCallback(
    (id: string) => setCollections((p) => ({ ...p, bookmarks: toggleIn(p.bookmarks, id) })),
    [],
  );
  const toggleFavorite = useCallback(
    (id: string) => setCollections((p) => ({ ...p, favorites: toggleIn(p.favorites, id) })),
    [],
  );
  const toggleRevision = useCallback(
    (id: string) => setCollections((p) => ({ ...p, revision: toggleIn(p.revision, id) })),
    [],
  );
  const createCollection = useCallback(
    (name: string) =>
      setCollections((p) => ({
        ...p,
        collections: [
          ...p.collections,
          { id: `${Date.now()}`, name: name.trim() || "Untitled", questionIds: [] },
        ],
      })),
    [],
  );
  const removeCollection = useCallback(
    (id: string) =>
      setCollections((p) => ({ ...p, collections: p.collections.filter((c) => c.id !== id) })),
    [],
  );
  const toggleInCollection = useCallback(
    (collectionId: string, questionId: string) =>
      setCollections((p) => ({
        ...p,
        collections: p.collections.map((c) =>
          c.id === collectionId ? { ...c, questionIds: toggleIn(c.questionIds, questionId) } : c,
        ),
      })),
    [],
  );
  const addFolder = useCallback(
    (name: string) =>
      setCollections((p) =>
        p.folders.includes(name) || !name.trim()
          ? p
          : { ...p, folders: [...p.folders, name.trim()] },
      ),
    [],
  );
  const setNoteFolder = useCallback(
    (noteId: string, folder: string) =>
      setCollections((p) => ({ ...p, noteFolders: { ...p.noteFolders, [noteId]: folder } })),
    [],
  );

  return {
    ...snapshot,
    toggleBookmark,
    toggleFavorite,
    toggleRevision,
    createCollection,
    removeCollection,
    toggleInCollection,
    addFolder,
    setNoteFolder,
  };
}
