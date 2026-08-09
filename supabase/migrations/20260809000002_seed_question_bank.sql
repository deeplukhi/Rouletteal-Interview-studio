-- Seed the question bank with the 20 questions previously shipped in
-- src/data/questions.ts. Topics and sheets are upserted (idempotent), and the
-- many-to-many links are derived from their names so nothing is duplicated if
-- this migration is ever replayed.

INSERT INTO public.topics (name) VALUES
  ('Array'), ('String'), ('Hash Table'), ('Linked List'), ('Stack'), ('Queue'),
  ('Tree'), ('Graph'), ('Dynamic Programming'), ('Greedy'), ('Binary Search'),
  ('Heap'), ('Design'), ('Culture Fit'), ('Ownership'), ('Communication')
ON CONFLICT (name) DO NOTHING;

INSERT INTO public.question_sheets (name) VALUES
  ('NeetCode 150'), ('Blind 75'), ('Striver A2Z'), ('Striver SDE'),
  ('Love Babbar 450'), ('Grind 169'), ('Top Interview 150')
ON CONFLICT (name) DO NOTHING;

INSERT INTO public.questions (
  id, title, description, type, difficulty, prompt, examples, constraints,
  starter, expected, tags, companies
) VALUES
(
  'two-sum', 'Two Sum', NULL, 'DSA', 'Easy',
  $$Given an array of integers `nums` and an integer `target`, return the indices of the two numbers such that they add up to `target`. Each input has exactly one solution, and you may not use the same element twice.$$,
  $$[{"input":"nums = [2,7,11,15], target = 9","output":"[0,1]","note":"nums[0] + nums[1] === 9"},{"input":"nums = [3,2,4], target = 6","output":"[1,2]"}]$$,
  $$["2 <= nums.length <= 10^4","-10^9 <= nums[i] <= 10^9","Exactly one valid answer exists"]$$,
  $$/**
 * @param {nums, target}
 */
function twoSum(nums, target) {
  // Explain your approach out loud first, then code it here.
}
$$,
  $$Single pass hash map storing value -> index. For each number check if target - num was already seen; if yes return the pair of indices. O(n) time, O(n) space.$$,
  ARRAY[]::text[],
  ARRAY['Google','Amazon','Microsoft','Apple']
),
(
  'longest-substring', 'Longest Substring Without Repeating Characters', NULL, 'DSA', 'Medium',
  $$Given a string `s`, find the length of the longest substring without repeating characters.$$,
  $$[{"input":"s = \"abcabcbb\"","output":"3","note":"The answer is \"abc\""},{"input":"s = \"bbbbb\"","output":"1"}]$$,
  $$["0 <= s.length <= 5 * 10^4","s consists of English letters, digits, symbols and spaces"]$$,
  $$/**
 * @param {s}
 */
function lengthOfLongestSubstring(s) {
  // Explain your approach out loud first, then code it here.
}
$$,
  $$Sliding window with a set or last-seen index map. Expand the right pointer, and when a duplicate appears move the left pointer past its previous occurrence. Track the max window size. O(n) time, O(min(n, charset)) space.$$,
  ARRAY[]::text[],
  ARRAY['Amazon','Meta','Uber','Stripe']
),
(
  'merge-intervals', 'Merge Intervals', NULL, 'DSA', 'Medium',
  $$Given an array of `intervals` where intervals[i] = [start_i, end_i], merge all overlapping intervals and return an array of the non-overlapping intervals that cover all the intervals in the input.$$,
  $$[{"input":"intervals = [[1,3],[2,6],[8,10],[15,18]]","output":"[[1,6],[8,10],[15,18]]"}]$$,
  $$["1 <= intervals.length <= 10^4","intervals[i].length == 2"]$$,
  $$/**
 * @param {intervals}
 */
function merge(intervals) {
  // Explain your approach out loud first, then code it here.
}
$$,
  $$Sort intervals by start. Iterate and either extend the last merged interval's end when the current start overlaps, or push a new interval. O(n log n) time from the sort, O(n) space for output.$$,
  ARRAY[]::text[],
  ARRAY['Google','Meta','Atlassian']
),
(
  'reverse-linked-list', 'Reverse Linked List', NULL, 'DSA', 'Easy',
  $$Given the head of a singly linked list, reverse the list and return the new head.$$,
  $$[{"input":"head = [1,2,3,4,5]","output":"[5,4,3,2,1]"}]$$,
  $$["0 <= list length <= 5000"]$$,
  $$/**
 * @param {head}
 */
function reverseList(head) {
  // Explain your approach out loud first, then code it here.
}
$$,
  $$Iterative three-pointer reversal: keep prev, curr, next; on each step point curr.next at prev and advance. Return prev. O(n) time, O(1) space. Recursion is O(n) stack.$$,
  ARRAY[]::text[],
  ARRAY['Microsoft','Amazon','Apple']
),
(
  'valid-parentheses', 'Valid Parentheses', NULL, 'DSA', 'Easy',
  $$Given a string `s` containing just the characters '()[]{}', determine if the input string is valid — brackets must close in the correct order.$$,
  $$[{"input":"s = \"()[]{}\"","output":"true"},{"input":"s = \"(]\"","output":"false"}]$$,
  $$["1 <= s.length <= 10^4"]$$,
  $$/**
 * @param {s}
 */
function isValid(s) {
  // Explain your approach out loud first, then code it here.
}
$$,
  $$Push opening brackets on a stack; on a closing bracket pop and compare against the matching opener. Valid only if every pop matches and the stack ends empty. O(n) time, O(n) space.$$,
  ARRAY[]::text[],
  ARRAY['Amazon','Google','Netflix']
),
(
  'course-schedule', 'Course Schedule', NULL, 'DSA', 'Medium',
  $$There are `numCourses` courses labeled 0..numCourses-1 and a list of prerequisite pairs. Return true if you can finish all courses.$$,
  $$[{"input":"numCourses = 2, prerequisites = [[1,0]]","output":"true"}]$$,
  $$["1 <= numCourses <= 2000","0 <= prerequisites.length <= 5000"]$$,
  $$/**
 * @param {numCourses, prerequisites}
 */
function canFinish(numCourses, prerequisites) {
  // Explain your approach out loud first, then code it here.
}
$$,
  $$Cycle detection on a directed graph: Kahn's topological sort with in-degrees, or DFS with visiting/visited states. Answer is true when every node can be ordered. O(V + E) time and space.$$,
  ARRAY[]::text[],
  ARRAY['Google','Amazon','Uber']
),
(
  'climbing-stairs', 'Climbing Stairs', NULL, 'DSA', 'Easy',
  $$You are climbing a staircase with `n` steps. Each time you can climb 1 or 2 steps. In how many distinct ways can you reach the top?$$,
  $$[{"input":"n = 3","output":"3"}]$$,
  $$["1 <= n <= 45"]$$,
  $$/**
 * @param {n}
 */
function climbStairs(n) {
  // Explain your approach out loud first, then code it here.
}
$$,
  $$Fibonacci recurrence dp[i] = dp[i-1] + dp[i-2], computed bottom-up with two rolling variables. O(n) time, O(1) space.$$,
  ARRAY[]::text[],
  ARRAY['Amazon','Apple']
),
(
  'coin-change', 'Coin Change', NULL, 'DSA', 'Medium',
  $$Given coins of different denominations and a total `amount`, return the fewest number of coins needed to make up that amount, or -1 if impossible.$$,
  $$[{"input":"coins = [1,2,5], amount = 11","output":"3","note":"11 = 5 + 5 + 1"}]$$,
  $$["1 <= coins.length <= 12","0 <= amount <= 10^4"]$$,
  $$/**
 * @param {coins, amount}
 */
function coinChange(coins, amount) {
  // Explain your approach out loud first, then code it here.
}
$$,
  $$Unbounded knapsack DP: dp[a] = min over coins of dp[a - coin] + 1, initialised to Infinity with dp[0] = 0. O(amount * coins) time, O(amount) space.$$,
  ARRAY[]::text[],
  ARRAY['Amazon','Meta','Stripe']
),
(
  'binary-search', 'Search in Rotated Sorted Array', NULL, 'DSA', 'Medium',
  $$Given a rotated sorted array of distinct integers and a target, return its index or -1. The algorithm must run in O(log n).$$,
  $$[{"input":"nums = [4,5,6,7,0,1,2], target = 0","output":"4"}]$$,
  $$["1 <= nums.length <= 5000","All values are unique"]$$,
  $$/**
 * @param {nums, target}
 */
function search(nums, target) {
  // Explain your approach out loud first, then code it here.
}
$$,
  $$Modified binary search: at each mid decide which half is sorted, then check whether the target lies inside that sorted half and narrow accordingly. O(log n) time, O(1) space.$$,
  ARRAY[]::text[],
  ARRAY['Meta','Microsoft','Uber']
),
(
  'lru-cache', 'LRU Cache', NULL, 'DSA', 'Hard',
  $$Design a data structure that follows the constraints of a Least Recently Used (LRU) cache with O(1) `get` and `put`.$$,
  $$[{"input":"capacity = 2, put(1,1), put(2,2), get(1), put(3,3)","output":"get(2) === -1"}]$$,
  $$["1 <= capacity <= 3000","At most 2 * 10^5 calls"]$$,
  $$class LRUCache {
  constructor(capacity) {
    // Explain your approach out loud first, then code it here.
  }

  get(key) {}

  put(key, value) {}
}
$$,
  $$Hash map from key to node plus a doubly linked list ordered by recency. get moves the node to the head; put inserts at head and evicts the tail when over capacity. Both O(1).$$,
  ARRAY[]::text[],
  ARRAY['Amazon','Google','Netflix','Stripe']
),
(
  'serialize-tree', 'Serialize and Deserialize Binary Tree', NULL, 'DSA', 'Hard',
  $$Design an algorithm to serialize a binary tree to a string and deserialize that string back to the original tree structure.$$,
  $$[{"input":"root = [1,2,3,null,null,4,5]","output":"\"1,2,#,#,3,4,#,#,5,#,#\""}]$$,
  $$["0 <= nodes <= 10^4"]$$,
  $$/**
 * @param {root}
 */
function serialize(root) {
  // Explain your approach out loud first, then code it here.
}
$$,
  $$Preorder DFS writing values and a sentinel for null children, then rebuild by consuming the token stream in the same preorder with an index pointer. O(n) time and space. BFS with a queue works equally well.$$,
  ARRAY[]::text[],
  ARRAY['Meta','Google']
),
(
  'kth-largest', 'Kth Largest Element in an Array', NULL, 'DSA', 'Medium',
  $$Given an integer array `nums` and an integer `k`, return the kth largest element in the array.$$,
  $$[{"input":"nums = [3,2,1,5,6,4], k = 2","output":"5"}]$$,
  $$["1 <= k <= nums.length <= 10^5"]$$,
  $$/**
 * @param {nums, k}
 */
function findKthLargest(nums, k) {
  // Explain your approach out loud first, then code it here.
}
$$,
  $$Min-heap of size k giving O(n log k), or Quickselect with random pivot giving average O(n). Explain the tradeoff between the two.$$,
  ARRAY[]::text[],
  ARRAY['Amazon','Apple','Atlassian']
),
(
  'queue-two-stacks', 'Implement Queue using Stacks', NULL, 'DSA', 'Easy',
  $$Implement a FIFO queue using only two stacks, supporting push, pop, peek and empty.$$,
  $$[{"input":"push(1), push(2), peek()","output":"1"}]$$,
  $$["All operations are valid","Amortized O(1) required"]$$,
  $$class MyQueue {
  constructor() {
    // Explain your approach out loud first, then code it here.
  }
}
$$,
  $$Keep an input stack and an output stack. Push to input; when popping, move everything to output if it is empty. Each element moves at most twice, so amortized O(1).$$,
  ARRAY[]::text[],
  ARRAY['Microsoft','Amazon']
),
(
  'tell-me-about-yourself', 'Tell me about yourself', NULL, 'HR', 'Easy',
  $$Give a 90-second introduction covering who you are as an engineer, the work you are proudest of, and why this role is the natural next step.$$,
  $$[]$$,
  $$["Keep it under 2 minutes","Lead with present, then past, then future"]$$,
  $$// Notes / talking points
// 1. Present role and scope
// 2. Signature project + impact
// 3. Why this company, why now
$$,
  $$A present-past-future structure: current role and scope, one concrete high-impact project with measurable outcome, then a specific, researched reason for wanting this role. Concise, no life story, no jargon dumping.$$,
  ARRAY[]::text[],
  ARRAY['Google','Amazon','Meta','Microsoft','Stripe']
),
(
  'why-leaving', 'Why are you leaving your current job?', NULL, 'HR', 'Medium',
  $$Explain your motivation for moving without disparaging your current employer, and connect it to what this role offers.$$,
  $$[]$$,
  $$["Stay positive","Be specific about growth"]$$,
  $$// Notes / talking points
$$,
  $$Frame the move around growth and fit rather than grievances: what you have outgrown, what you want next, and why this role provides it. No blame, no salary-only framing.$$,
  ARRAY[]::text[],
  ARRAY['Microsoft','Atlassian','Netflix']
),
(
  'conflict-teammate', 'Tell me about a conflict with a teammate', NULL, 'Behavioral', 'Medium',
  $$Describe a disagreement you had with a teammate, how you resolved it, and what changed afterwards. Use the STAR structure.$$,
  $$[]$$,
  $$["Situation, Task, Action, Result","Own your part of the conflict"]$$,
  $$// STAR notes
// Situation:
// Task:
// Action:
// Result:
$$,
  $$A clean STAR narrative: concrete situation, your specific responsibility, the actions you personally took to de-escalate and align, and a measurable or observable result plus a lesson applied since.$$,
  ARRAY[]::text[],
  ARRAY['Amazon','Google','Uber']
),
(
  'failure-story', 'Describe a time you failed', NULL, 'Behavioral', 'Hard',
  $$Walk through a project that failed or shipped badly. What was your role, what did you miss, and what did you change in how you work?$$,
  $$[]$$,
  $$["Pick a real failure with real stakes","Focus on the correction"]$$,
  $$// STAR notes
$$,
  $$Honest ownership of a genuine failure with stakes, a clear-eyed root cause (not blaming others), the corrective action taken at the time, and a durable process change you now apply.$$,
  ARRAY[]::text[],
  ARRAY['Amazon','Meta','Stripe']
),
(
  'system-design-url', 'Design a URL shortener', NULL, 'Interview', 'Hard',
  $$Design a URL shortening service. Cover the API, key generation, storage schema, read scaling, and analytics.$$,
  $$[]$$,
  $$["100M new URLs/month","Read heavy: 100:1","Latency < 50ms p99"]$$,
  $$// Design notes
// API:
// Key generation:
// Storage:
// Caching:
// Scaling:
$$,
  $$Base62 encoding of a distributed counter or hash with collision handling, a KV/relational store keyed by short code, an aggressive read cache (CDN + Redis) given the 100:1 read ratio, and async analytics via a queue. Discuss custom aliases, expiry, and hot-key handling.$$,
  ARRAY[]::text[],
  ARRAY['Google','Meta','Uber','Stripe']
),
(
  'explain-complexity', 'Walk me through the complexity of your last solution', NULL, 'Interview', 'Medium',
  $$Explain the time and space complexity of a solution you recently wrote, including why the bound holds and what would change it.$$,
  $$[]$$,
  $$["Justify the bound, do not just state it"]$$,
  $$// Talking points
$$,
  $$State the bound, derive it from the loop/recursion structure, name the dominant operation, and describe the input shape that would degrade it plus the optimisation that removes the bottleneck.$$,
  ARRAY[]::text[],
  ARRAY['Google','Microsoft','Apple']
),
(
  'debug-production', 'How do you debug a production incident?', NULL, 'Interview', 'Medium',
  $$A critical endpoint's error rate jumps to 40% at 2am and you are on call. Walk through your process end to end.$$,
  $$[]$$,
  $$["Mitigation before root cause","Mention comms"]$$,
  $$// Incident playbook notes
$$,
  $$Acknowledge and communicate, stop the bleeding (rollback/feature flag/scale), then diagnose from dashboards, logs, and recent deploys. Root cause after mitigation, followed by a blameless postmortem and a guardrail so it cannot recur.$$,
  ARRAY[]::text[],
  ARRAY['Netflix','Stripe','Atlassian']
)
ON CONFLICT (id) DO UPDATE SET
  title = EXCLUDED.title,
  description = EXCLUDED.description,
  type = EXCLUDED.type,
  difficulty = EXCLUDED.difficulty,
  prompt = EXCLUDED.prompt,
  examples = EXCLUDED.examples,
  constraints = EXCLUDED.constraints,
  starter = EXCLUDED.starter,
  expected = EXCLUDED.expected,
  tags = EXCLUDED.tags,
  companies = EXCLUDED.companies,
  is_active = true;

-- Many-to-many links (derived from names, idempotent).
INSERT INTO public.question_topics (question_id, topic_id)
SELECT 'two-sum', id FROM public.topics WHERE name IN ('Array','Hash Table')
ON CONFLICT DO NOTHING;
INSERT INTO public.question_sheet_members (question_id, sheet_id)
SELECT 'two-sum', id FROM public.question_sheets WHERE name IN ('Blind 75','NeetCode 150','Grind 169','Top Interview 150','Striver A2Z')
ON CONFLICT DO NOTHING;

INSERT INTO public.question_topics (question_id, topic_id)
SELECT 'longest-substring', id FROM public.topics WHERE name IN ('String','Hash Table')
ON CONFLICT DO NOTHING;
INSERT INTO public.question_sheet_members (question_id, sheet_id)
SELECT 'longest-substring', id FROM public.question_sheets WHERE name IN ('Blind 75','NeetCode 150','Top Interview 150','Striver SDE')
ON CONFLICT DO NOTHING;

INSERT INTO public.question_topics (question_id, topic_id)
SELECT 'merge-intervals', id FROM public.topics WHERE name IN ('Array','Greedy')
ON CONFLICT DO NOTHING;
INSERT INTO public.question_sheet_members (question_id, sheet_id)
SELECT 'merge-intervals', id FROM public.question_sheets WHERE name IN ('Blind 75','NeetCode 150','Top Interview 150','Grind 169')
ON CONFLICT DO NOTHING;

INSERT INTO public.question_topics (question_id, topic_id)
SELECT 'reverse-linked-list', id FROM public.topics WHERE name IN ('Linked List')
ON CONFLICT DO NOTHING;
INSERT INTO public.question_sheet_members (question_id, sheet_id)
SELECT 'reverse-linked-list', id FROM public.question_sheets WHERE name IN ('Blind 75','NeetCode 150','Striver A2Z','Love Babbar 450')
ON CONFLICT DO NOTHING;

INSERT INTO public.question_topics (question_id, topic_id)
SELECT 'valid-parentheses', id FROM public.topics WHERE name IN ('Stack','String')
ON CONFLICT DO NOTHING;
INSERT INTO public.question_sheet_members (question_id, sheet_id)
SELECT 'valid-parentheses', id FROM public.question_sheets WHERE name IN ('Blind 75','NeetCode 150','Grind 169','Love Babbar 450')
ON CONFLICT DO NOTHING;

INSERT INTO public.question_topics (question_id, topic_id)
SELECT 'course-schedule', id FROM public.topics WHERE name IN ('Graph')
ON CONFLICT DO NOTHING;
INSERT INTO public.question_sheet_members (question_id, sheet_id)
SELECT 'course-schedule', id FROM public.question_sheets WHERE name IN ('NeetCode 150','Blind 75','Striver SDE')
ON CONFLICT DO NOTHING;

INSERT INTO public.question_topics (question_id, topic_id)
SELECT 'climbing-stairs', id FROM public.topics WHERE name IN ('Dynamic Programming')
ON CONFLICT DO NOTHING;
INSERT INTO public.question_sheet_members (question_id, sheet_id)
SELECT 'climbing-stairs', id FROM public.question_sheets WHERE name IN ('Grind 169','Striver A2Z','Top Interview 150')
ON CONFLICT DO NOTHING;

INSERT INTO public.question_topics (question_id, topic_id)
SELECT 'coin-change', id FROM public.topics WHERE name IN ('Dynamic Programming','Array')
ON CONFLICT DO NOTHING;
INSERT INTO public.question_sheet_members (question_id, sheet_id)
SELECT 'coin-change', id FROM public.question_sheets WHERE name IN ('NeetCode 150','Blind 75','Striver SDE')
ON CONFLICT DO NOTHING;

INSERT INTO public.question_topics (question_id, topic_id)
SELECT 'binary-search', id FROM public.topics WHERE name IN ('Binary Search','Array')
ON CONFLICT DO NOTHING;
INSERT INTO public.question_sheet_members (question_id, sheet_id)
SELECT 'binary-search', id FROM public.question_sheets WHERE name IN ('Blind 75','NeetCode 150','Top Interview 150')
ON CONFLICT DO NOTHING;

INSERT INTO public.question_topics (question_id, topic_id)
SELECT 'lru-cache', id FROM public.topics WHERE name IN ('Design','Hash Table','Linked List')
ON CONFLICT DO NOTHING;
INSERT INTO public.question_sheet_members (question_id, sheet_id)
SELECT 'lru-cache', id FROM public.question_sheets WHERE name IN ('Striver SDE','NeetCode 150','Top Interview 150')
ON CONFLICT DO NOTHING;

INSERT INTO public.question_topics (question_id, topic_id)
SELECT 'serialize-tree', id FROM public.topics WHERE name IN ('Tree','Design')
ON CONFLICT DO NOTHING;
INSERT INTO public.question_sheet_members (question_id, sheet_id)
SELECT 'serialize-tree', id FROM public.question_sheets WHERE name IN ('NeetCode 150','Striver SDE')
ON CONFLICT DO NOTHING;

INSERT INTO public.question_topics (question_id, topic_id)
SELECT 'kth-largest', id FROM public.topics WHERE name IN ('Heap','Array')
ON CONFLICT DO NOTHING;
INSERT INTO public.question_sheet_members (question_id, sheet_id)
SELECT 'kth-largest', id FROM public.question_sheets WHERE name IN ('NeetCode 150','Grind 169','Love Babbar 450')
ON CONFLICT DO NOTHING;

INSERT INTO public.question_topics (question_id, topic_id)
SELECT 'queue-two-stacks', id FROM public.topics WHERE name IN ('Queue','Stack','Design')
ON CONFLICT DO NOTHING;
INSERT INTO public.question_sheet_members (question_id, sheet_id)
SELECT 'queue-two-stacks', id FROM public.question_sheets WHERE name IN ('Love Babbar 450','Striver A2Z','Grind 169')
ON CONFLICT DO NOTHING;

INSERT INTO public.question_topics (question_id, topic_id)
SELECT 'tell-me-about-yourself', id FROM public.topics WHERE name IN ('Communication','Culture Fit')
ON CONFLICT DO NOTHING;
INSERT INTO public.question_sheet_members (question_id, sheet_id)
SELECT 'tell-me-about-yourself', id FROM public.question_sheets WHERE name IN ('Top Interview 150')
ON CONFLICT DO NOTHING;

INSERT INTO public.question_topics (question_id, topic_id)
SELECT 'why-leaving', id FROM public.topics WHERE name IN ('Communication','Culture Fit')
ON CONFLICT DO NOTHING;
INSERT INTO public.question_sheet_members (question_id, sheet_id)
SELECT 'why-leaving', id FROM public.question_sheets WHERE name IN ('Top Interview 150')
ON CONFLICT DO NOTHING;

INSERT INTO public.question_topics (question_id, topic_id)
SELECT 'conflict-teammate', id FROM public.topics WHERE name IN ('Communication','Ownership')
ON CONFLICT DO NOTHING;
INSERT INTO public.question_sheet_members (question_id, sheet_id)
SELECT 'conflict-teammate', id FROM public.question_sheets WHERE name IN ('Top Interview 150')
ON CONFLICT DO NOTHING;

INSERT INTO public.question_topics (question_id, topic_id)
SELECT 'failure-story', id FROM public.topics WHERE name IN ('Ownership','Communication')
ON CONFLICT DO NOTHING;
INSERT INTO public.question_sheet_members (question_id, sheet_id)
SELECT 'failure-story', id FROM public.question_sheets WHERE name IN ('Top Interview 150')
ON CONFLICT DO NOTHING;

INSERT INTO public.question_topics (question_id, topic_id)
SELECT 'system-design-url', id FROM public.topics WHERE name IN ('Design','Hash Table')
ON CONFLICT DO NOTHING;
INSERT INTO public.question_sheet_members (question_id, sheet_id)
SELECT 'system-design-url', id FROM public.question_sheets WHERE name IN ('Striver SDE','Top Interview 150')
ON CONFLICT DO NOTHING;

INSERT INTO public.question_topics (question_id, topic_id)
SELECT 'explain-complexity', id FROM public.topics WHERE name IN ('Communication','Design')
ON CONFLICT DO NOTHING;
INSERT INTO public.question_sheet_members (question_id, sheet_id)
SELECT 'explain-complexity', id FROM public.question_sheets WHERE name IN ('Top Interview 150')
ON CONFLICT DO NOTHING;

INSERT INTO public.question_topics (question_id, topic_id)
SELECT 'debug-production', id FROM public.topics WHERE name IN ('Ownership','Design')
ON CONFLICT DO NOTHING;
INSERT INTO public.question_sheet_members (question_id, sheet_id)
SELECT 'debug-production', id FROM public.question_sheets WHERE name IN ('Top Interview 150')
ON CONFLICT DO NOTHING;
