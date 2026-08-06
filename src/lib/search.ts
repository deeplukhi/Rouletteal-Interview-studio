import type { Question } from "@/data/questions";

/** Matches a question against a free-text query across name, topic, company, sheet and difficulty. */
export function matchesQuery(question: Question, query: string) {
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
