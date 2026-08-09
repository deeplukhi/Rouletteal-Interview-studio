export type Difficulty = "Easy" | "Medium" | "Hard";

export type Category = "DSA" | "HR" | "Behavioral" | "Interview";

export interface Example {
  input: string;
  output: string;
  note?: string;
}

/** Lightweight question view used by listings and the roulette animation deck. */
export interface QuestionSummary {
  id: string;
  title: string;
  category: Category;
  difficulty: Difficulty;
  topics: string[];
  sheets: string[];
  companies: string[];
}

export interface Question extends QuestionSummary {
  prompt: string;
  examples: Example[];
  constraints: string[];
  starter: string;
  expected: string;
}

export const SHEETS = [
  "NeetCode 150",
  "Blind 75",
  "Striver A2Z",
  "Striver SDE",
  "Love Babbar 450",
  "Grind 169",
  "Top Interview 150",
];

export const TOPICS = [
  "Array",
  "String",
  "Hash Table",
  "Linked List",
  "Stack",
  "Queue",
  "Tree",
  "Graph",
  "Dynamic Programming",
  "Greedy",
  "Binary Search",
  "Heap",
  "Design",
  "Culture Fit",
  "Ownership",
  "Communication",
];

export const COMPANIES = [
  "Google",
  "Amazon",
  "Meta",
  "Microsoft",
  "Apple",
  "Netflix",
  "Uber",
  "Stripe",
  "Atlassian",
];

export const CATEGORIES: Category[] = ["DSA", "HR", "Behavioral", "Interview"];

export const DIFFICULTIES: Difficulty[] = ["Easy", "Medium", "Hard"];

export interface Filters {
  categories: Category[];
  sheets: string[];
  topics: string[];
  companies: string[];
  difficulties: Difficulty[];
}

export const emptyFilters: Filters = {
  categories: [],
  sheets: [],
  topics: [],
  companies: [],
  difficulties: [],
};
