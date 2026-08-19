import { supabase } from "@/integrations/supabase/client";
import type { Category, Difficulty, Filters, Question, QuestionSummary } from "@/data/questions";

/**
 * Supabase-backed question bank data layer. Filtering, counting and random
 * selection all happen at the database level via RPCs — the client only ever
 * receives the lightweight cards it needs for the roulette animation and the
 * single full question that was drawn.
 */

interface QuestionJson {
  id: string;
  title: string;
  description: string | null;
  type: string;
  difficulty: string;
  prompt: string;
  examples: Question["examples"];
  constraints: string[];
  starter: string;
  expected: string;
  tags: string[];
  companies: string[];
  topics: string[];
  sheets: string[];
  source_slug?: string | null;
  source_url?: string | null;
  source_type?: string | null;
  model_answer?: string | null;
}

interface CardRow {
  id: string;
  title: string;
  type: string;
  difficulty: string;
  topics: string[] | null;
  companies: string[] | null;
  sheets: string[] | null;
}

function toCategory(type: string): Category {
  return (["DSA", "HR", "Behavioral", "Interview"] as Category[]).includes(type as Category)
    ? (type as Category)
    : "DSA";
}

function toDifficulty(difficulty: string): Difficulty {
  return difficulty === "Easy" || difficulty === "Medium" || difficulty === "Hard"
    ? difficulty
    : "Easy";
}

function toSummary(row: CardRow): QuestionSummary {
  return {
    id: row.id,
    title: row.title,
    category: toCategory(row.type),
    difficulty: toDifficulty(row.difficulty),
    topics: row.topics ?? [],
    companies: row.companies ?? [],
    sheets: row.sheets ?? [],
  };
}

function toQuestion(json: QuestionJson): Question {
  return {
    id: json.id,
    title: json.title,
    category: toCategory(json.type),
    difficulty: toDifficulty(json.difficulty),
    topics: json.topics ?? [],
    companies: json.companies ?? [],
    sheets: json.sheets ?? [],
    prompt: json.prompt,
    examples: json.examples ?? [],
    constraints: json.constraints ?? [],
    starter: json.starter,
    expected: json.expected,
    modelAnswer: json.model_answer ?? null,
    sourceUrl: json.source_url ?? null,
  };
}

/** Maps the UI filter state to the RPC arguments. */
export function filtersToArgs(filters: Filters) {
  return {
    _categories: filters.categories,
    _sheets: filters.sheets,
    _topics: filters.topics,
    _companies: filters.companies,
    _difficulties: filters.difficulties,
  };
}

/** Number of active questions matching the given filters. */
export async function fetchMatchingCount(filters: Filters): Promise<number> {
  const { data, error } = await supabase.rpc("count_matching_questions", filtersToArgs(filters));
  if (error) throw error;
  return Number(data ?? 0);
}

/** Draw one random active question matching the filters. Returns null when nothing matches. */
export async function drawQuestion(filters: Filters): Promise<Question | null> {
  const { data, error } = await supabase.rpc("draw_question", filtersToArgs(filters));
  if (error) throw error;
  if (!data) return null;
  return toQuestion(data as unknown as QuestionJson);
}

/**
 * Lightweight question cards. When `ids` is given it resolves those ids
 * regardless of active status (so historical solves/notes/favorites still
 * resolve); otherwise it returns active questions matching the filters.
 */
export async function fetchQuestionCards(
  filters: Filters,
  options?: { ids?: string[]; limit?: number; offset?: number; random?: boolean },
): Promise<QuestionSummary[]> {
  const ids = options?.ids?.filter(Boolean) ?? [];
  const { data, error } = await supabase.rpc("list_question_cards", {
    ...filtersToArgs(filters),
    _ids: ids.length > 0 ? ids : null,
    _limit: options?.limit ?? 40,
    _offset: options?.offset ?? 0,
    _random: options?.random ?? true,
  });
  if (error) throw error;
  return ((data ?? []) as CardRow[]).map(toSummary);
}

/** Fetch one full question by id (deep links such as /?q=<id>). */
export async function fetchQuestionById(id: string): Promise<Question | null> {
  const { data, error } = await supabase.rpc("get_question", { _id: id });
  if (error) throw error;
  if (!data) return null;
  return toQuestion(data as unknown as QuestionJson);
}
