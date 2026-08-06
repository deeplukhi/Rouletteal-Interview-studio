import { Bookmark, BookmarkCheck, Heart, RotateCcw } from "lucide-react";
import { useCollections } from "@/lib/collections";
import { cn } from "@/lib/utils";

/**
 * Single source of truth for per-question actions (favorite / bookmark / revision).
 * Used by both the practice flow and the Library so state always stays in sync.
 */
export function QuestionActions({
  questionId,
  size = "sm",
  className,
}: {
  questionId: string;
  size?: "sm" | "lg";
  className?: string;
}) {
  const { favorites, bookmarks, revision, toggleFavorite, toggleBookmark, toggleRevision } =
    useCollections();

  const isBookmarked = bookmarks.includes(questionId);

  return (
    <div className={cn("flex items-center gap-2", className)}>
      <Action
        active={favorites.includes(questionId)}
        onClick={() => toggleFavorite(questionId)}
        label="Favorite"
        size={size}
        icon={<Heart className={size === "lg" ? "size-4" : "size-4"} />}
      />
      <Action
        active={isBookmarked}
        onClick={() => toggleBookmark(questionId)}
        label={isBookmarked ? "Bookmarked" : "Bookmark"}
        size={size}
        icon={
          isBookmarked ? <BookmarkCheck className="size-4" /> : <Bookmark className="size-4" />
        }
      />
      <Action
        active={revision.includes(questionId)}
        onClick={() => toggleRevision(questionId)}
        label="Revision"
        size={size}
        icon={<RotateCcw className="size-4" />}
      />
    </div>
  );
}

function Action({
  active,
  onClick,
  label,
  icon,
  size,
}: {
  active: boolean;
  onClick: () => void;
  label: string;
  icon: React.ReactNode;
  size: "sm" | "lg";
}) {
  return (
    <button
      onClick={onClick}
      aria-label={label}
      aria-pressed={active}
      title={label}
      className={cn(
        "inline-flex items-center gap-2 rounded-full border border-border text-sm text-muted-foreground transition-all hover:-translate-y-0.5 hover:border-foreground/30 hover:text-foreground",
        size === "lg" ? "px-5 py-2.5" : "size-9 justify-center",
        active && "border-transparent bg-foreground text-background hover:text-background",
      )}
    >
      {icon}
      {size === "lg" && <span>{label}</span>}
    </button>
  );
}
