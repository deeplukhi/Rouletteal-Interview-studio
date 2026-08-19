/**
 * Builds the canonical question bank bundle.
 *
 * Reads the normalized sheet files in ./sheets and merges them into a single
 * deduplicated list of questions (scripts/data/questions.json) that can be fed
 * to scripts/import-questions.mjs.
 *
 * Deduplication happens on the LeetCode slug where one exists, otherwise on the
 * normalized title. Every occurrence of a problem across sheets contributes its
 * sheet membership, and metadata (difficulty, topics, source URL) is merged with
 * the most reliable source winning. The 20 hand-curated questions seeded in
 * supabase/migrations/20260809000002_seed_question_bank.sql are intentionally
 * left out so their rich prompts/examples are never overwritten by a generic
 * bundle row.
 */
import { readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = dirname(fileURLToPath(import.meta.url));
const SHEETS_DIR = join(__dirname, "sheets");
const OUT = join(__dirname, "questions.json");

const read = (f) => JSON.parse(readFileSync(join(SHEETS_DIR, f), "utf8"));

/** The 20 curated ids seeded by migration 20260809000002 — keep them untouched. */
const CURATED_IDS = new Set([
  "two-sum",
  "longest-substring",
  "merge-intervals",
  "reverse-linked-list",
  "valid-parentheses",
  "course-schedule",
  "climbing-stairs",
  "coin-change",
  "binary-search",
  "lru-cache",
  "serialize-tree",
  "kth-largest",
  "queue-two-stacks",
  "tell-me-about-yourself",
  "why-leaving",
  "conflict-teammate",
  "failure-story",
  "system-design-url",
  "explain-complexity",
  "debug-production",
]);

const NEETCODE_PATTERN_TOPICS = {
  "Arrays & Hashing": ["Array", "Hash Table"],
  "Two Pointers": ["Two Pointers"],
  Stack: ["Stack"],
  "Binary Search": ["Binary Search"],
  "Sliding Window": ["Sliding Window"],
  "Linked List": ["Linked List"],
  Trees: ["Tree"],
  Tries: ["Trie"],
  "Heap / Priority Queue": ["Heap"],
  Backtracking: ["Backtracking"],
  Graphs: ["Graph"],
  "Advanced Graphs": ["Graph"],
  "1-D Dynamic Programming": ["Dynamic Programming"],
  "2-D Dynamic Programming": ["Dynamic Programming"],
  Greedy: ["Greedy"],
  Intervals: ["Intervals"],
  "Math & Geometry": ["Math"],
  "Bit Manipulation": ["Bit Manipulation"],
  "Divide & Conquer": ["Divide and Conquer"],
  Design: ["Design"],
  "Topological Sort": ["Graph", "Topological Sort"],
  JavaScript: ["JavaScript"],
};

/** Sheet section names → canonical topic names. Unmapped names pass through. */
const SHEET_TOPIC_MAP = {
  Array: "Array",
  Arrays: "Array",
  Matrix: "Matrix",
  String: "String",
  Strings: "String",
  "Searching and Sorting": "Searching and Sorting",
  "Searching & Sorting": "Searching and Sorting",
  Searching: "Searching",
  Sorting: "Sorting",
  "Sorting Techniques": "Sorting",
  "Linked List": "Linked List",
  "Linked Lists": "Linked List",
  LinkedList: "Linked List",
  Tree: "Tree",
  Trees: "Tree",
  "Binary Tree": "Binary Tree",
  "Binary Trees": "Binary Tree",
  "Binary Search Tree": "Binary Search Tree",
  "Binary Search Trees": "Binary Search Tree",
  BST: "Binary Search Tree",
  Greedy: "Greedy",
  "Greedy Algorithms": "Greedy",
  Backtracking: "Backtracking",
  BackTracking: "Backtracking",
  "Back Tracking": "Backtracking",
  Stack: "Stack",
  Queue: "Queue",
  "Stack and Queues": "Stack",
  "Stacks and Queues": "Stack",
  "Stacks & Queues": "Stack",
  Heap: "Heap",
  Heaps: "Heap",
  Graph: "Graph",
  Graphs: "Graph",
  Trie: "Trie",
  Tries: "Trie",
  "Dynamic Programming": "Dynamic Programming",
  "Bit Manipulation": "Bit Manipulation",
  Recursion: "Recursion",
  "Binary Search": "Binary Search",
  "Learn the basics": "Basics",
  Basics: "Basics",
  "Sliding Window": "Sliding Window",
  "Sliding Window and Two Pointer": "Sliding Window",
  "Two Pointers": "Two Pointers",
  Math: "Math",
  Maths: "Math",
};

/** Striver A2Z category names → canonical topic names (exact category match). */
const A2Z_CATEGORY_TOPICS = {
  "Learn the basics": "Basics",
  "Learn Important Sorting Techniques": "Sorting",
  "Solve Problems on Arrays [Easy -> Medium -> Hard]": "Array",
  "Binary Search [1D, 2D Arrays, Search Space]": "Binary Search",
  "Strings [Basic and Medium]": "String",
  "Learn LinkedList [Single LL, Double LL, Medium, Hard Problems]": "Linked List",
  "Recursion [PatternWise]": "Recursion",
  "Bit Manipulation [Concepts & Problems]": "Bit Manipulation",
  "Stack and Queues [Learning, Pre-In-Post-fix, Monotonic Stack, Implementation]": "Stack",
  "Sliding Window & Two Pointer Combined Problems": ["Sliding Window", "Two Pointers"],
  "Heaps [Learning, Medium, Hard Problems]": "Heap",
  "Greedy Algorithms [Easy, Medium/Hard]": "Greedy",
  "Binary Trees [Traversals, Medium and Hard Problems]": "Binary Tree",
  "Binary Search Trees [Concept and Problems]": "Binary Search Tree",
  "Graphs [Concepts & Problems]": "Graph",
  "Dynamic Programming [Patterns and Problems]": "Dynamic Programming",
  Tries: "Trie",
  Strings: "String",
};

/** Striver SDE section names → canonical topic names (exact section match). */
const SDE_SECTION_TOPICS = {
  Arrays: "Array",
  "Arrays Part-II": "Array",
  "Arrays Part-III": "Array",
  "Arrays Part-IV": "Array",
  "Linked List": "Linked List",
  "Linked List Part-II": "Linked List",
  "Linked List and Arrays": ["Linked List", "Array"],
  "Greedy Algorithm": "Greedy",
  Recursion: "Recursion",
  "Recursion and Backtracking": ["Recursion", "Backtracking"],
  "Binary Search": "Binary Search",
  Heaps: "Heap",
  "Stack and Queue": "Stack",
  "Stack and Queue Part-II": "Stack",
  String: "String",
  "String Part-II": "String",
  "Binary Tree": "Binary Tree",
  "Binary Tree part-II": "Binary Tree",
  "Binary Tree part-III": "Binary Tree",
  "Binary Trees[Miscellaneous]": "Binary Tree",
  "Binary Search Tree": "Binary Search Tree",
  "Binary Search Tree Part-II": "Binary Search Tree",
  Graph: "Graph",
  "Graph Part-II": "Graph",
  "Dynamic Programming": "Dynamic Programming",
  "Dynamic Programming Part-II": "Dynamic Programming",
  Trie: "Trie",
};

/** Canonical topic names that should never survive (unmapped leftovers). */
const JUNK_TOPIC =
  /[\[\]<>]|Part-|->|^(Theory|Concepts|Problems|Easy|Medium|Hard|Learning|Practice Problems|Interview Problems|Implementation Problems)$/i;

const mapTopic = (mapper, raw) => {
  const mapped = mapper(raw);
  const list = Array.isArray(mapped) ? mapped : [mapped];
  return list.filter((t) => t && !JUNK_TOPIC.test(t));
};

/**
 * Topics for well-known problems that carry no topic info in any sheet source
 * (Grind 169 / Top Interview 150 problems absent from the neetcode dataset).
 * Keyed by LeetCode slug.
 */
const SLUG_TOPIC_FALLBACK = {
  "3sum-closest": ["Array", "Two Pointers"],
  "average-of-levels-in-binary-tree": ["Binary Tree"],
  "basic-calculator": ["Stack", "Math"],
  "factorial-trailing-zeroes": ["Math"],
  "find-k-pairs-with-smallest-sums": ["Heap"],
  "first-bad-version": ["Binary Search"],
  "h-index": ["Array"],
  "insert-delete-getrandom": ["Design", "Array", "Hash Table"],
  "longest-valid-parentheses": ["Stack", "Dynamic Programming"],
  "minimum-absolute-difference-in-bst": ["Binary Search Tree"],
  "minimum-genetic-mutation": ["Graph"],
  "palindrome-pairs": ["Trie", "Array", "String"],
  "path-sum-ii": ["Binary Tree", "Backtracking"],
  "path-sum-iii": ["Binary Tree"],
  "populating-next-right-pointers-in-each-node-ii": ["Binary Tree"],
  "pow-x-n": ["Math", "Recursion"],
  "remove-duplicates-from-sorted-list-ii": ["Linked List"],
  "shortest-path-to-get-food": ["Graph"],
  "single-number-ii": ["Bit Manipulation"],
  "sqrt-x": ["Binary Search", "Math"],
  "substring-with-concatenation-of-all-words": ["Sliding Window", "Hash Table"],
  "summary-ranges": ["Array"],
  "the-game-of-life": ["Array", "Matrix"],
  "top-k-frequent-words": ["Heap", "Trie"],
};

/** Well-known Love Babbar (GFG) titles → their exact LeetCode problem. */
const BABBAR_TO_LEETCODE = [
  ["find largest sum contiguous subarray", "maximum-subarray"],
  ["merge 2 sorted arrays without using extra space", "merge-sorted-array"],
  ["find duplicate in an array of n+1 integers", "find-the-duplicate-number"],
  ["best time to buy and sell stocks", "best-time-to-buy-and-sell-stock"],
  ["trapping rain water", "trapping-rain-water"],
  ["longest consecutive subsequence", "longest-consecutive-sequence"],
  ["next permutation", "next-permutation"],
  ["merge intervals", "merge-intervals"],
  ["reverse a string", "reverse-string"],
  ["check if string is palindrome", "valid-palindrome"],
  ["longest common subsequence", "longest-common-subsequence"],
  ["valid sudoku", "valid-sudoku"],
  ["rat in a maze", "rat-in-a-maze"],
  ["sudoku solver", "sudoku-solver"],
  ["n-queens problem", "n-queens"],
  ["word break", "word-break"],
  ["egg dropping puzzle", "super-egg-drop"],
  ["edit distance", "edit-distance"],
  ["find whether an array is subset of another array", "check-if-array-is-sorted-and-rotated"],
  ["kth smallest element", "kth-smallest-element-in-a-sorted-matrix"],
  ["count all possible paths from top left to bottom right", "unique-paths"],
  ["check if a linked list is a palindrome", "palindrome-linked-list"],
  ["detect and remove loop in a linked list", "linked-list-cycle-ii"],
  ["clone a linked list with next and random pointer", "copy-list-with-random-pointer"],
  ["find the middle element of a linked list", "middle-of-the-linked-list"],
  ["reverse a linked list in groups of given size", "reverse-nodes-in-k-group"],
  ["kadane algorithm", "maximum-subarray"],
  [
    "longest substring without repeating characters",
    "longest-substring-without-repeating-characters",
  ],
  ["longest palindromic substring", "longest-palindromic-substring"],
  ["group anagrams", "group-anagrams"],
  ["top k frequent elements", "top-k-frequent-elements"],
  ["task scheduler", "task-scheduler"],
  ["longest common prefix", "longest-common-prefix"],
  ["median of two sorted arrays", "median-of-two-sorted-arrays"],
  ["search in rotated sorted array", "search-in-rotated-sorted-array"],
  ["find minimum in rotated sorted array", "find-minimum-in-rotated-sorted-array"],
  ["contains duplicate", "contains-duplicate"],
  ["maximum depth of binary tree", "maximum-depth-of-binary-tree"],
  ["diameter of a binary tree", "diameter-of-binary-tree"],
  ["level order traversal in spiral form", "binary-tree-zigzag-level-order-traversal"],
  ["lowest common ancestor in a binary tree", "lowest-common-ancestor-of-a-binary-tree"],
  ["maximum width of a binary tree", "maximum-width-of-binary-tree"],
  ["word ladder", "word-ladder"],
  ["number of islands", "number-of-islands"],
  ["rotting oranges", "rotten-oranges"],
  ["clone graph", "clone-graph"],
  ["alien dictionary", "alien-dictionary"],
  ["course schedule", "course-schedule"],
  ["flatten binary tree to linked list", "flatten-binary-tree-to-linked-list"],
  [
    "construct binary tree from string with bracket representation",
    "construct-string-from-binary-tree",
  ],
  ["populating next right pointers in each node", "populating-next-right-pointers-in-each-node"],
  ["check if tree is bst or not", "validate-binary-search-tree"],
  ["lowest common ancestor in a bst", "lowest-common-ancestor-of-a-binary-search-tree"],
  ["print bst elements in given range", "range-sum-of-bst"],
  ["convert bst to min heap", "kth-smallest-element-in-a-bst"],
  ["find kth smallest element in bst", "kth-smallest-element-in-a-bst"],
  ["merge two bsts", "merge-two-sorted-lists"],
  ["largest bst in a binary tree", "largest-bst-subtree"],
  ["count inversions in an array", "count-inversions"],
  [
    "partition a set into two subsets such that the difference of subset sums is minimum",
    "partition-array-into-two-arrays-to-minimize-sum-difference",
  ],
  ["subset sum problem", "partition-equal-subset-sum"],
  ["0-1 knapsack problem", "ones-and-zeroes"],
  ["maximum profit in job scheduling", "maximum-profit-in-job-scheduling"],
  ["painters partition problem", "split-array-largest-sum"],
  ["minimum number of coins", "coin-change"],
  ["word wrap problem", "text-justification"],
  ["matrix chain multiplication", "minimum-cost-to-cut-a-stick"],
  ["maximum sum increasing subsequence", "best-time-to-buy-and-sell-stock-iv"],
  ["coin game winner where every player has three choices", "stone-game"],
  ["minimum jumps to reach end", "jump-game-ii"],
  ["find the maximum and minimum element in an array", "find-the-maximum-and-minimum-element"],
  ["two city scheduling", "two-city-scheduling"],
  [
    "minimum swaps required to bring all elements less than or equal to k together",
    "minimize-maximum-pair-sum-in-array",
  ],
  ["number of subarrays with given xor k", "subarray-sums-divisible-by-k"],
  ["maximize the cut segments", "partition-array-for-maximum-sum"],
];

const slugify = (s) =>
  s
    .toLowerCase()
    .replace(/\[.*?\]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "")
    .trim();

const normTitle = (s) =>
  s
    .toLowerCase()
    .replace(/\[.*?\]/g, "")
    .replace(/[^\w\s]/g, " ")
    .replace(/\s+/g, " ")
    .trim();

function detectSourceType(url) {
  if (!url) return null;
  if (url.includes("leetcode.com")) return "leetcode";
  if (url.includes("geeksforgeeks.org")) return "gfg";
  if (url.includes("takeuforward.org")) return "takeuforward";
  if (url.includes("codingninjas.com")) return "codingninjas";
  return "other";
}

function sheetTopicMapper(sheetId) {
  switch (sheetId) {
    case "neetcode-150":
    case "blind-75":
    case "grind-169":
    case "top-interview-150":
      return (t) => NEETCODE_PATTERN_TOPICS[t] ?? t;
    case "striver-a2z":
      return (t) => A2Z_CATEGORY_TOPICS[t] ?? SHEET_TOPIC_MAP[t] ?? t;
    case "striver-sde":
      return (t) => SDE_SECTION_TOPICS[t] ?? SHEET_TOPIC_MAP[t] ?? t;
    case "love-babbar-450":
      return (t) => SHEET_TOPIC_MAP[t] ?? t;
    default:
      return (t) => t;
  }
}

function build() {
  const sheetFiles = [
    "neetcode-150",
    "blind-75",
    "grind-169",
    "top-interview-150",
    "striver-a2z",
    "striver-sde",
    "love-babbar-450",
    "hr",
    "behavioral",
    "interview",
  ];
  const sheets = sheetFiles.map((id) => ({ ...read(`${id}.json`), id }));
  const sheetNameById = new Map(sheets.map((s) => [s.id, s.name]));

  // A lookup of every known LeetCode slug → the canonical question we build.
  // Seeded from the LeetCode-keyed sheets so GFG-only problems can be merged
  // into their LeetCode equivalent by slug.
  const bySlug = new Map();
  const byNormTitle = new Map();

  const getOrCreateBySlug = (slug) => {
    let q = bySlug.get(slug);
    if (!q) {
      q = {
        id: slug,
        title: null,
        slug,
        leetcodeId: null,
        difficulty: null,
        topics: [],
        sheets: new Set(),
        sourceUrl: null,
        sourceSlug: slug,
        sourceType: null,
      };
      bySlug.set(slug, q);
    }
    return q;
  };

  const mergeItem = (q, item, sheetName, topicMapper) => {
    if (!q.title || item.title.length < q.title.length) q.title = item.title;
    if (item.difficulty && !q.difficulty) q.difficulty = item.difficulty;
    if (item.leetcodeId && !q.leetcodeId) q.leetcodeId = item.leetcodeId;
    if (item.sourceUrl && !q.sourceUrl) q.sourceUrl = item.sourceUrl;
    if (item.sourceUrl && item.sourceUrl.includes("leetcode.com")) {
      q.sourceSlug = item.slug || q.sourceSlug;
      q.sourceType = "leetcode";
    }
    for (const raw of item.topics ?? []) {
      for (const t of mapTopic(topicMapper, raw)) {
        if (!q.topics.includes(t)) q.topics.push(t);
      }
    }
    if (sheetName) q.sheets.add(sheetName);
  };

  // Pass 1: LeetCode-keyed sheets (they always carry a slug).
  const leetcodeSheets = sheets.filter((s) => s.id !== "love-babbar-450");
  for (const sheet of leetcodeSheets) {
    const topicMapper = sheetTopicMapper(sheet.id);
    for (const item of sheet.items) {
      if (!item.slug) continue;
      const q = getOrCreateBySlug(item.slug);
      mergeItem(q, item, sheet.name, topicMapper);
    }
  }

  // Register normalized-title lookup for exact-title merging.
  for (const q of bySlug.values()) {
    if (q.title) {
      const key = normTitle(q.title);
      if (!byNormTitle.has(key)) byNormTitle.set(key, q);
    }
  }

  // Manual babbar→leetcode slug map (only when the target exists in the bundle).
  const babbarSlugMap = new Map();
  for (const [babbarTitle, lcSlug] of BABBAR_TO_LEETCODE) {
    if (bySlug.has(lcSlug)) babbarSlugMap.set(normTitle(babbarTitle), lcSlug);
  }

  // Pass 2: slug-less items across the GFG/takeuforward-keyed sheets plus the
  // curated HR/behavioral/interview sheets.
  const pass2SheetIds = [
    "striver-a2z",
    "striver-sde",
    "love-babbar-450",
    "hr",
    "behavioral",
    "interview",
  ];
  const curatedSheetIds = new Set(["hr", "behavioral", "interview"]);
  const orphanKey = new Set();
  for (const sheetId of pass2SheetIds) {
    const sheet = sheets.find((s) => s.id === sheetId);
    const topicMapper = sheetTopicMapper(sheetId);
    const isCurated = curatedSheetIds.has(sheetId);
    for (const item of sheet.items) {
      if (item.slug && bySlug.has(item.slug)) {
        mergeItem(bySlug.get(item.slug), item, sheet.name, topicMapper);
        continue;
      }
      // Curated HR/behavioral/interview questions always become standalone
      // rows — they must never merge into a DSA question via title match.
      if (!isCurated) {
        const nTitle = normTitle(item.title);
        // 1) Exact title match against a LeetCode question already in the bundle.
        const exact = byNormTitle.get(nTitle);
        if (exact) {
          mergeItem(exact, item, sheet.name, topicMapper);
          continue;
        }
        // 2) Curated babbar→leetcode mapping.
        const mappedSlug = babbarSlugMap.get(nTitle);
        if (mappedSlug) {
          mergeItem(bySlug.get(mappedSlug), item, sheet.name, topicMapper);
          continue;
        }
      }
      // 3) A GFG/takeuforward-native problem with no LeetCode equivalent.
      const baseId = item.extra?.id || slugify(item.title);
      let id = baseId;
      let n = 2;
      while (bySlug.has(id) || orphanKey.has(id)) id = `${baseId}-${n++}`;
      orphanKey.add(id);
      const q = {
        id,
        title: item.title,
        slug: null,
        leetcodeId: null,
        difficulty: item.difficulty || null,
        type: item.extra?.type || "DSA",
        prompt: item.extra?.prompt || null,
        topics: item.topics.flatMap((raw) => mapTopic(topicMapper, raw)),
        sheets: new Set([sheet.name]),
        sourceUrl: item.sourceUrl,
        sourceSlug: id,
        sourceType: detectSourceType(item.sourceUrl),
      };
      bySlug.set(id, q);
    }
  }

  // Build the final rows, skipping curated ids and any HR/behavioral leftovers.
  const rows = [];
  let skipped = 0;
  for (const q of bySlug.values()) {
    if (CURATED_IDS.has(q.id)) {
      skipped += 1;
      continue;
    }
    if (q.topics.length === 0 && SLUG_TOPIC_FALLBACK[q.id]) {
      q.topics.push(...SLUG_TOPIC_FALLBACK[q.id]);
    }
    const topics = [...new Set(q.topics)];
    const sheetsArr = [...q.sheets];
    if (sheetsArr.length === 0) {
      skipped += 1;
      continue;
    }
    const difficulty = q.difficulty ?? null;
    const sourceUrl = q.sourceUrl;
    rows.push({
      id: q.id,
      title: q.title,
      description: `Featured in ${sheetsArr.join(", ")}.`,
      type: q.type ?? "DSA",
      difficulty,
      prompt: q.prompt ?? buildPrompt(q, topics, sheetsArr),
      examples: [],
      constraints: [],
      starter: "",
      expected: "",
      tags: topics.map((t) => t.toLowerCase()),
      companies: [],
      topics,
      sheets: sheetsArr,
      source_slug: q.sourceSlug,
      source_url: sourceUrl,
      source_type: detectSourceType(sourceUrl) ?? q.sourceType,
    });
  }

  rows.sort((a, b) => a.id.localeCompare(b.id));

  writeFileSync(OUT, JSON.stringify(rows, null, 2), "utf8");

  const allTopics = [...new Set(rows.flatMap((r) => r.topics))].sort();
  const bySource = {};
  for (const r of rows)
    bySource[r.source_type ?? "none"] = (bySource[r.source_type ?? "none"] ?? 0) + 1;

  console.log(`Bundle: ${rows.length} questions (skipped ${skipped} curated/existing ids)`);
  console.log(`Source split: ${JSON.stringify(bySource)}`);
  console.log(`Questions with source_url: ${rows.filter((r) => r.source_url).length}`);
  console.log(
    `Difficulty split: ${JSON.stringify(rows.reduce((a, r) => ((a[r.difficulty ?? "null"] = (a[r.difficulty ?? "null"] ?? 0) + 1), a), {}))}`,
  );
  console.log(
    `\nCanonical topics (${allTopics.length}):\n${allTopics.map((t) => `  ${t}`).join("\n")}`,
  );
}

function buildPrompt(q, topics, sheetsArr) {
  const topicLine = topics.length > 0 ? ` Relevant topics: ${topics.join(", ")}.` : "";
  const sourceLine = q.sourceUrl
    ? ` Open the full problem statement (examples, constraints and expected output) at ${q.sourceUrl}.`
    : "";
  return (
    `Solve the classic interview problem "${q.title}"` +
    `${q.difficulty ? ` (${q.difficulty})` : ""} from ${sheetsArr.join(", ")}.` +
    sourceLine +
    `\n\nWork through it as you would in a live interview: restate the problem in your own words, ask any clarifying questions, propose a brute-force solution, then an optimized one, and explain the time and space complexity.` +
    topicLine
  );
}

build();
