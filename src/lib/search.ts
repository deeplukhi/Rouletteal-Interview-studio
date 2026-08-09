import type { Question, QuestionSummary } from "@/data/questions";

type Searchable = Pick<
  QuestionSummary | Question,
  "title" | "difficulty" | "category" | "topics" | "companies" | "sheets"
>;

/** Matches a question against a free-text query across name, topic, company, sheet and difficulty. */
export function matchesQuery(question: Searchable, query: string) {
  const term = query.trim().toLowerCase();
  if (!term) return true;
  const haystack = [
    question.title,
    question.difficulty,
    question.category,
    ...question.topics,
    ...question.companies,
    ...question.sheets,
  ]
    .join(" ")
    .toLowerCase();
  return term.split(/\s+/).every((word) => haystack.includes(word));
}
