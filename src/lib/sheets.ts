import { supabase } from "@/integrations/supabase/client";
import type { Category, Difficulty } from "@/data/questions";

/**
 * Sheet exploration data layer. All reads go through the read-only RPCs
 * backed by question_sheets — the app never hardcodes a sheet list. Progress
 * (solved_count / solved flags) is computed in the database from
 * solved_questions for the passed _user_id; nothing is stored on the sheet.
 */

export interface SheetSummary {
  id: string;
  name: string;
  slug: string | null;
  description: string | null;
  category: string | null;
  questionCount: number;
  topicCount: number;
  solvedCount: number;
}

export interface SheetTopic {
  name: string;
  questionCount: number;
  solvedCount: number;
}

export interface SheetDetail {
  id: string;
  name: string;
  slug: string | null;
  description: string | null;
  category: string | null;
  questionCount: number;
  topicCount: number;
  solvedCount: number;
  topics: SheetTopic[];
}

export interface SheetQuestion {
  pos: number | null;
  id: string;
  title: string;
  type: Category;
  difficulty: Difficulty;
  topics: string[];
  companies: string[];
  sourceUrl: string | null;
  /** Curated model answer for HR / behavioral / interview questions. */
  modelAnswer: string | null;
  solved: boolean;
  /** Total number of rows matching the active filters (for pagination). */
  total: number;
}

export interface SheetQuestionFilters {
  search?: string;
  difficulties?: Difficulty[];
  topics?: string[];
  solved?: boolean | null;
  limit?: number;
  offset?: number;
}

interface RpcSheetSummary {
  id: string;
  name: string;
  slug: string | null;
  description: string | null;
  category: string | null;
  question_count: number;
  topic_count: number;
  solved_count: number;
}

interface RpcSheetDetail {
  id: string;
  name: string;
  slug: string | null;
  description: string | null;
  category: string | null;
  question_count: number;
  topic_count: number;
  solved_count: number;
  topics: { name: string; question_count: number; solved_count: number }[];
}

interface RpcSheetQuestion {
  pos: number | null;
  id: string;
  title: string;
  type: string;
  difficulty: string;
  topics: string[] | null;
  companies: string[] | null;
  source_url: string | null;
  model_answer: string | null;
  solved: boolean;
  total: number;
}

function toCategory(value: string): Category {
  return (["DSA", "HR", "Behavioral", "Interview"] as Category[]).includes(value as Category)
    ? (value as Category)
    : "DSA";
}

function toDifficulty(value: string): Difficulty {
  return value === "Easy" || value === "Medium" || value === "Hard" ? value : "Medium";
}

function toSummary(row: RpcSheetSummary): SheetSummary {
  return {
    id: row.id,
    name: row.name,
    slug: row.slug,
    description: row.description,
    category: row.category,
    questionCount: Number(row.question_count),
    topicCount: Number(row.topic_count),
    solvedCount: Number(row.solved_count),
  };
}

function toDetail(json: RpcSheetDetail): SheetDetail {
  return {
    id: json.id,
    name: json.name,
    slug: json.slug,
    description: json.description,
    category: json.category,
    questionCount: Number(json.question_count),
    topicCount: Number(json.topic_count),
    solvedCount: Number(json.solved_count),
    topics: (json.topics ?? []).map((t) => ({
      name: t.name,
      questionCount: Number(t.question_count),
      solvedCount: Number(t.solved_count),
    })),
  };
}

/** All sheets with per-sheet counts, ordered by size. Pass the user id to include progress. */
export async function fetchSheets(userId?: string | null): Promise<SheetSummary[]> {
  const { data, error } = await supabase.rpc("list_sheets", { _user_id: userId ?? null });
  if (error) throw error;
  return ((data ?? []) as RpcSheetSummary[]).map(toSummary);
}

/** One sheet with counts and a per-topic breakdown. Null when the slug is unknown. */
export async function fetchSheetBySlug(
  slug: string,
  userId?: string | null,
): Promise<SheetDetail | null> {
  const { data, error } = await supabase.rpc("get_sheet", {
    _slug: slug,
    _user_id: userId ?? null,
  });
  if (error) throw error;
  if (!data) return null;
  return toDetail(data as unknown as RpcSheetDetail);
}

/** Paged question rows for a sheet. Every row carries the filtered `total`. */
export async function fetchSheetQuestions(
  slug: string,
  filters: SheetQuestionFilters = {},
  userId?: string | null,
): Promise<SheetQuestion[]> {
  const { data, error } = await supabase.rpc("list_sheet_questions", {
    _slug: slug,
    _search: filters.search?.trim() || null,
    _difficulties: filters.difficulties ?? [],
    _topics: filters.topics ?? [],
    _solved: filters.solved ?? null,
    _user_id: userId ?? null,
    _limit: filters.limit ?? 25,
    _offset: filters.offset ?? 0,
  });
  if (error) throw error;
  return ((data ?? []) as RpcSheetQuestion[]).map((row) => ({
    pos: row.pos,
    id: row.id,
    title: row.title,
    type: toCategory(row.type),
    difficulty: toDifficulty(row.difficulty),
    topics: row.topics ?? [],
    companies: row.companies ?? [],
    sourceUrl: row.source_url ?? null,
    modelAnswer: row.model_answer ?? null,
    solved: row.solved,
    total: Number(row.total),
  }));
}
