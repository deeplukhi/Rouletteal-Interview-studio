export type Difficulty = "Easy" | "Medium" | "Hard";

export type Category = "DSA" | "HR" | "Behavioral" | "Interview";

export interface Question {
  id: string;
  title: string;
  category: Category;
  difficulty: Difficulty;
  topics: string[];
  sheets: string[];
  companies: string[];
  prompt: string;
  examples?: { input: string; output: string; note?: string }[];
  constraints?: string[];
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

const js = (name: string, args: string) =>
  `/**\n * @param {${args}}\n */\nfunction ${name}(${args.replace(/[^a-zA-Z, ]/g, "")}) {\n  // Explain your approach out loud first, then code it here.\n}\n`;

export const QUESTIONS: Question[] = [
  {
    id: "two-sum",
    title: "Two Sum",
    category: "DSA",
    difficulty: "Easy",
    topics: ["Array", "Hash Table"],
    sheets: ["Blind 75", "NeetCode 150", "Grind 169", "Top Interview 150", "Striver A2Z"],
    companies: ["Google", "Amazon", "Microsoft", "Apple"],
    prompt:
      "Given an array of integers `nums` and an integer `target`, return the indices of the two numbers such that they add up to `target`. Each input has exactly one solution, and you may not use the same element twice.",
    examples: [
      { input: "nums = [2,7,11,15], target = 9", output: "[0,1]", note: "nums[0] + nums[1] === 9" },
      { input: "nums = [3,2,4], target = 6", output: "[1,2]" },
    ],
    constraints: ["2 <= nums.length <= 10^4", "-10^9 <= nums[i] <= 10^9", "Exactly one valid answer exists"],
    starter: js("twoSum", "nums, target"),
    expected:
      "Single pass hash map storing value -> index. For each number check if target - num was already seen; if yes return the pair of indices. O(n) time, O(n) space.",
  },
  {
    id: "longest-substring",
    title: "Longest Substring Without Repeating Characters",
    category: "DSA",
    difficulty: "Medium",
    topics: ["String", "Hash Table"],
    sheets: ["Blind 75", "NeetCode 150", "Top Interview 150", "Striver SDE"],
    companies: ["Amazon", "Meta", "Uber", "Stripe"],
    prompt:
      "Given a string `s`, find the length of the longest substring without repeating characters.",
    examples: [
      { input: 's = "abcabcbb"', output: "3", note: 'The answer is "abc"' },
      { input: 's = "bbbbb"', output: "1" },
    ],
    constraints: ["0 <= s.length <= 5 * 10^4", "s consists of English letters, digits, symbols and spaces"],
    starter: js("lengthOfLongestSubstring", "s"),
    expected:
      "Sliding window with a set or last-seen index map. Expand the right pointer, and when a duplicate appears move the left pointer past its previous occurrence. Track the max window size. O(n) time, O(min(n, charset)) space.",
  },
  {
    id: "merge-intervals",
    title: "Merge Intervals",
    category: "DSA",
    difficulty: "Medium",
    topics: ["Array", "Greedy"],
    sheets: ["Blind 75", "NeetCode 150", "Top Interview 150", "Grind 169"],
    companies: ["Google", "Meta", "Atlassian"],
    prompt:
      "Given an array of `intervals` where intervals[i] = [start_i, end_i], merge all overlapping intervals and return an array of the non-overlapping intervals that cover all the intervals in the input.",
    examples: [{ input: "intervals = [[1,3],[2,6],[8,10],[15,18]]", output: "[[1,6],[8,10],[15,18]]" }],
    constraints: ["1 <= intervals.length <= 10^4", "intervals[i].length == 2"],
    starter: js("merge", "intervals"),
    expected:
      "Sort intervals by start. Iterate and either extend the last merged interval's end when the current start overlaps, or push a new interval. O(n log n) time from the sort, O(n) space for output.",
  },
  {
    id: "reverse-linked-list",
    title: "Reverse Linked List",
    category: "DSA",
    difficulty: "Easy",
    topics: ["Linked List"],
    sheets: ["Blind 75", "NeetCode 150", "Striver A2Z", "Love Babbar 450"],
    companies: ["Microsoft", "Amazon", "Apple"],
    prompt: "Given the head of a singly linked list, reverse the list and return the new head.",
    examples: [{ input: "head = [1,2,3,4,5]", output: "[5,4,3,2,1]" }],
    constraints: ["0 <= list length <= 5000"],
    starter: js("reverseList", "head"),
    expected:
      "Iterative three-pointer reversal: keep prev, curr, next; on each step point curr.next at prev and advance. Return prev. O(n) time, O(1) space. Recursion is O(n) stack.",
  },
  {
    id: "valid-parentheses",
    title: "Valid Parentheses",
    category: "DSA",
    difficulty: "Easy",
    topics: ["Stack", "String"],
    sheets: ["Blind 75", "NeetCode 150", "Grind 169", "Love Babbar 450"],
    companies: ["Amazon", "Google", "Netflix"],
    prompt:
      "Given a string `s` containing just the characters '()[]{}', determine if the input string is valid — brackets must close in the correct order.",
    examples: [
      { input: 's = "()[]{}"', output: "true" },
      { input: 's = "(]"', output: "false" },
    ],
    constraints: ["1 <= s.length <= 10^4"],
    starter: js("isValid", "s"),
    expected:
      "Push opening brackets on a stack; on a closing bracket pop and compare against the matching opener. Valid only if every pop matches and the stack ends empty. O(n) time, O(n) space.",
  },
  {
    id: "course-schedule",
    title: "Course Schedule",
    category: "DSA",
    difficulty: "Medium",
    topics: ["Graph"],
    sheets: ["NeetCode 150", "Blind 75", "Striver SDE"],
    companies: ["Google", "Amazon", "Uber"],
    prompt:
      "There are `numCourses` courses labeled 0..numCourses-1 and a list of prerequisite pairs. Return true if you can finish all courses.",
    examples: [{ input: "numCourses = 2, prerequisites = [[1,0]]", output: "true" }],
    constraints: ["1 <= numCourses <= 2000", "0 <= prerequisites.length <= 5000"],
    starter: js("canFinish", "numCourses, prerequisites"),
    expected:
      "Cycle detection on a directed graph: Kahn's topological sort with in-degrees, or DFS with visiting/visited states. Answer is true when every node can be ordered. O(V + E) time and space.",
  },
  {
    id: "climbing-stairs",
    title: "Climbing Stairs",
    category: "DSA",
    difficulty: "Easy",
    topics: ["Dynamic Programming"],
    sheets: ["Grind 169", "Striver A2Z", "Top Interview 150"],
    companies: ["Amazon", "Apple"],
    prompt:
      "You are climbing a staircase with `n` steps. Each time you can climb 1 or 2 steps. In how many distinct ways can you reach the top?",
    examples: [{ input: "n = 3", output: "3" }],
    constraints: ["1 <= n <= 45"],
    starter: js("climbStairs", "n"),
    expected:
      "Fibonacci recurrence dp[i] = dp[i-1] + dp[i-2], computed bottom-up with two rolling variables. O(n) time, O(1) space.",
  },
  {
    id: "coin-change",
    title: "Coin Change",
    category: "DSA",
    difficulty: "Medium",
    topics: ["Dynamic Programming", "Array"],
    sheets: ["NeetCode 150", "Blind 75", "Striver SDE"],
    companies: ["Amazon", "Meta", "Stripe"],
    prompt:
      "Given coins of different denominations and a total `amount`, return the fewest number of coins needed to make up that amount, or -1 if impossible.",
    examples: [{ input: "coins = [1,2,5], amount = 11", output: "3", note: "11 = 5 + 5 + 1" }],
    constraints: ["1 <= coins.length <= 12", "0 <= amount <= 10^4"],
    starter: js("coinChange", "coins, amount"),
    expected:
      "Unbounded knapsack DP: dp[a] = min over coins of dp[a - coin] + 1, initialised to Infinity with dp[0] = 0. O(amount * coins) time, O(amount) space.",
  },
  {
    id: "binary-search",
    title: "Search in Rotated Sorted Array",
    category: "DSA",
    difficulty: "Medium",
    topics: ["Binary Search", "Array"],
    sheets: ["Blind 75", "NeetCode 150", "Top Interview 150"],
    companies: ["Meta", "Microsoft", "Uber"],
    prompt:
      "Given a rotated sorted array of distinct integers and a target, return its index or -1. The algorithm must run in O(log n).",
    examples: [{ input: "nums = [4,5,6,7,0,1,2], target = 0", output: "4" }],
    constraints: ["1 <= nums.length <= 5000", "All values are unique"],
    starter: js("search", "nums, target"),
    expected:
      "Modified binary search: at each mid decide which half is sorted, then check whether the target lies inside that sorted half and narrow accordingly. O(log n) time, O(1) space.",
  },
  {
    id: "lru-cache",
    title: "LRU Cache",
    category: "DSA",
    difficulty: "Hard",
    topics: ["Design", "Hash Table", "Linked List"],
    sheets: ["Striver SDE", "NeetCode 150", "Top Interview 150"],
    companies: ["Amazon", "Google", "Netflix", "Stripe"],
    prompt:
      "Design a data structure that follows the constraints of a Least Recently Used (LRU) cache with O(1) `get` and `put`.",
    examples: [{ input: "capacity = 2, put(1,1), put(2,2), get(1), put(3,3)", output: "get(2) === -1" }],
    constraints: ["1 <= capacity <= 3000", "At most 2 * 10^5 calls"],
    starter: `class LRUCache {\n  constructor(capacity) {\n    // Explain your approach out loud first, then code it here.\n  }\n\n  get(key) {}\n\n  put(key, value) {}\n}\n`,
    expected:
      "Hash map from key to node plus a doubly linked list ordered by recency. get moves the node to the head; put inserts at head and evicts the tail when over capacity. Both O(1).",
  },
  {
    id: "serialize-tree",
    title: "Serialize and Deserialize Binary Tree",
    category: "DSA",
    difficulty: "Hard",
    topics: ["Tree", "Design"],
    sheets: ["NeetCode 150", "Striver SDE"],
    companies: ["Meta", "Google"],
    prompt:
      "Design an algorithm to serialize a binary tree to a string and deserialize that string back to the original tree structure.",
    examples: [{ input: "root = [1,2,3,null,null,4,5]", output: '"1,2,#,#,3,4,#,#,5,#,#"' }],
    constraints: ["0 <= nodes <= 10^4"],
    starter: js("serialize", "root"),
    expected:
      "Preorder DFS writing values and a sentinel for null children, then rebuild by consuming the token stream in the same preorder with an index pointer. O(n) time and space. BFS with a queue works equally well.",
  },
  {
    id: "kth-largest",
    title: "Kth Largest Element in an Array",
    category: "DSA",
    difficulty: "Medium",
    topics: ["Heap", "Array"],
    sheets: ["NeetCode 150", "Grind 169", "Love Babbar 450"],
    companies: ["Amazon", "Apple", "Atlassian"],
    prompt: "Given an integer array `nums` and an integer `k`, return the kth largest element in the array.",
    examples: [{ input: "nums = [3,2,1,5,6,4], k = 2", output: "5" }],
    constraints: ["1 <= k <= nums.length <= 10^5"],
    starter: js("findKthLargest", "nums, k"),
    expected:
      "Min-heap of size k giving O(n log k), or Quickselect with random pivot giving average O(n). Explain the tradeoff between the two.",
  },
  {
    id: "queue-two-stacks",
    title: "Implement Queue using Stacks",
    category: "DSA",
    difficulty: "Easy",
    topics: ["Queue", "Stack", "Design"],
    sheets: ["Love Babbar 450", "Striver A2Z", "Grind 169"],
    companies: ["Microsoft", "Amazon"],
    prompt: "Implement a FIFO queue using only two stacks, supporting push, pop, peek and empty.",
    examples: [{ input: "push(1), push(2), peek()", output: "1" }],
    constraints: ["All operations are valid", "Amortized O(1) required"],
    starter: `class MyQueue {\n  constructor() {\n    // Explain your approach out loud first, then code it here.\n  }\n}\n`,
    expected:
      "Keep an input stack and an output stack. Push to input; when popping, move everything to output if it is empty. Each element moves at most twice, so amortized O(1).",
  },
  {
    id: "tell-me-about-yourself",
    title: "Tell me about yourself",
    category: "HR",
    difficulty: "Easy",
    topics: ["Communication", "Culture Fit"],
    sheets: ["Top Interview 150"],
    companies: ["Google", "Amazon", "Meta", "Microsoft", "Stripe"],
    prompt:
      "Give a 90-second introduction covering who you are as an engineer, the work you are proudest of, and why this role is the natural next step.",
    constraints: ["Keep it under 2 minutes", "Lead with present, then past, then future"],
    starter: `// Notes / talking points\n// 1. Present role and scope\n// 2. Signature project + impact\n// 3. Why this company, why now\n`,
    expected:
      "A present-past-future structure: current role and scope, one concrete high-impact project with measurable outcome, then a specific, researched reason for wanting this role. Concise, no life story, no jargon dumping.",
  },
  {
    id: "why-leaving",
    title: "Why are you leaving your current job?",
    category: "HR",
    difficulty: "Medium",
    topics: ["Communication", "Culture Fit"],
    sheets: ["Top Interview 150"],
    companies: ["Microsoft", "Atlassian", "Netflix"],
    prompt:
      "Explain your motivation for moving without disparaging your current employer, and connect it to what this role offers.",
    constraints: ["Stay positive", "Be specific about growth"],
    starter: `// Notes / talking points\n`,
    expected:
      "Frame the move around growth and fit rather than grievances: what you have outgrown, what you want next, and why this role provides it. No blame, no salary-only framing.",
  },
  {
    id: "conflict-teammate",
    title: "Tell me about a conflict with a teammate",
    category: "Behavioral",
    difficulty: "Medium",
    topics: ["Communication", "Ownership"],
    sheets: ["Top Interview 150"],
    companies: ["Amazon", "Google", "Uber"],
    prompt:
      "Describe a disagreement you had with a teammate, how you resolved it, and what changed afterwards. Use the STAR structure.",
    constraints: ["Situation, Task, Action, Result", "Own your part of the conflict"],
    starter: `// STAR notes\n// Situation:\n// Task:\n// Action:\n// Result:\n`,
    expected:
      "A clean STAR narrative: concrete situation, your specific responsibility, the actions you personally took to de-escalate and align, and a measurable or observable result plus a lesson applied since.",
  },
  {
    id: "failure-story",
    title: "Describe a time you failed",
    category: "Behavioral",
    difficulty: "Hard",
    topics: ["Ownership", "Communication"],
    sheets: ["Top Interview 150"],
    companies: ["Amazon", "Meta", "Stripe"],
    prompt:
      "Walk through a project that failed or shipped badly. What was your role, what did you miss, and what did you change in how you work?",
    constraints: ["Pick a real failure with real stakes", "Focus on the correction"],
    starter: `// STAR notes\n`,
    expected:
      "Honest ownership of a genuine failure with stakes, a clear-eyed root cause (not blaming others), the corrective action taken at the time, and a durable process change you now apply.",
  },
  {
    id: "system-design-url",
    title: "Design a URL shortener",
    category: "Interview",
    difficulty: "Hard",
    topics: ["Design", "Hash Table"],
    sheets: ["Striver SDE", "Top Interview 150"],
    companies: ["Google", "Meta", "Uber", "Stripe"],
    prompt:
      "Design a URL shortening service. Cover the API, key generation, storage schema, read scaling, and analytics.",
    constraints: ["100M new URLs/month", "Read heavy: 100:1", "Latency < 50ms p99"],
    starter: `// Design notes\n// API:\n// Key generation:\n// Storage:\n// Caching:\n// Scaling:\n`,
    expected:
      "Base62 encoding of a distributed counter or hash with collision handling, a KV/relational store keyed by short code, an aggressive read cache (CDN + Redis) given the 100:1 read ratio, and async analytics via a queue. Discuss custom aliases, expiry, and hot-key handling.",
  },
  {
    id: "explain-complexity",
    title: "Walk me through the complexity of your last solution",
    category: "Interview",
    difficulty: "Medium",
    topics: ["Communication", "Design"],
    sheets: ["Top Interview 150"],
    companies: ["Google", "Microsoft", "Apple"],
    prompt:
      "Explain the time and space complexity of a solution you recently wrote, including why the bound holds and what would change it.",
    constraints: ["Justify the bound, do not just state it"],
    starter: `// Talking points\n`,
    expected:
      "State the bound, derive it from the loop/recursion structure, name the dominant operation, and describe the input shape that would degrade it plus the optimisation that removes the bottleneck.",
  },
  {
    id: "debug-production",
    title: "How do you debug a production incident?",
    category: "Interview",
    difficulty: "Medium",
    topics: ["Ownership", "Design"],
    sheets: ["Top Interview 150"],
    companies: ["Netflix", "Stripe", "Atlassian"],
    prompt:
      "A critical endpoint's error rate jumps to 40% at 2am and you are on call. Walk through your process end to end.",
    constraints: ["Mitigation before root cause", "Mention comms"],
    starter: `// Incident playbook notes\n`,
    expected:
      "Acknowledge and communicate, stop the bleeding (rollback/feature flag/scale), then diagnose from dashboards, logs, and recent deploys. Root cause after mitigation, followed by a blameless postmortem and a guardrail so it cannot recur.",
  },
];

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

const matchesAny = (values: string[], selected: string[]) =>
  selected.length === 0 || values.some((value) => selected.includes(value));

export function filterQuestions(filters: Filters): Question[] {
  return QUESTIONS.filter(
    (question) =>
      matchesAny([question.category], filters.categories) &&
      matchesAny(question.sheets, filters.sheets) &&
      matchesAny(question.topics, filters.topics) &&
      matchesAny(question.companies, filters.companies) &&
      matchesAny([question.difficulty], filters.difficulties),
  );
}
