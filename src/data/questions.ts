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
  /** Canonical URL of the original problem statement, when known. */
  sourceUrl?: string | null;
  /** Curated model answer for HR / behavioral / interview questions. */
  modelAnswer?: string | null;
}

export const SHEETS = [
  "NeetCode 150",
  "Blind 75",
  "Striver A2Z",
  "Striver SDE",
  "Love Babbar 450",
  "Grind 169",
  "Top Interview 150",
  "HR",
  "Behavioral",
  "Interview",
];

export const TOPICS = [
  "Array",
  "Backtracking",
  "Basics",
  "Binary Search",
  "Binary Search Tree",
  "Binary Tree",
  "Bit Manipulation",
  "Communication",
  "Culture Fit",
  "Design",
  "Dynamic Programming",
  "Graph",
  "Greedy",
  "Hash Table",
  "Heap",
  "Intervals",
  "Linked List",
  "Math",
  "Matrix",
  "Ownership",
  "Queue",
  "Recursion",
  "Searching and Sorting",
  "Sliding Window",
  "Sorting",
  "Stack",
  "String",
  "Tree",
  "Trie",
  "Two Pointers",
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
