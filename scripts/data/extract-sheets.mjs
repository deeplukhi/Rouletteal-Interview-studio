import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = dirname(fileURLToPath(import.meta.url));
const RAW = join(__dirname, "raw");
const OUT = join(__dirname, "sheets");
mkdirSync(OUT, { recursive: true });

const read = (f) => readFileSync(join(RAW, f), "utf8").replace(/^\uFEFF/, "");
const write = (f, data) => {
  writeFileSync(join(OUT, f), JSON.stringify(data, null, 2), "utf8");
  console.log(`  wrote ${f} (${data.items.length} items)`);
};

const neetcode = JSON.parse(read("neetcode-problems.json"));
const ncProblems = neetcode.problems;
const ncById = new Map();
for (const p of ncProblems) {
  const id = Number(String(p.code).match(/^(\d+)/)?.[1]);
  if (id) ncById.set(id, p);
}
const ncBySlug = new Map(ncProblems.map((p) => [p.leetcode_slug, p]));

const sheetMeta = {
  "neetcode-150": {
    name: "NeetCode 150",
    sourceUrl: "https://neetcode.io/practice",
    description:
      "The 150 problems from NeetCode.io, curated for coding interview preparation. Ordered by NeetCode's algorithm track order.",
  },
  "blind-75": {
    name: "Blind 75",
    sourceUrl: "https://neetcode.io/practice",
    description:
      "The classic Blind 75 list (as featured on NeetCode.io), covering the highest-yield interview topics. Ordered by NeetCode's algorithm track order.",
  },
  "grind-169": {
    name: "Grind 169",
    sourceUrl: "https://www.techinterviewhandbook.org/grind75/",
    description:
      "Grind 169 — the extended version of Grind 75, sorted in recommended study order (increasing difficulty).",
  },
  "top-interview-150": {
    name: "Top Interview 150",
    sourceUrl: "https://leetcode.com/studyplan/top-interview-150/",
    description:
      "LeetCode's official Top Interview 150 study plan, ordered by topic as published by the community mirror.",
  },
  "striver-a2z": {
    name: "Striver A2Z",
    sourceUrl: "https://takeuforward.org/dsa/strivers-a2z-sheet-learn-dsa-a-to-z",
    description:
      "Striver's A2Z sheet — a from-zero-to-advanced DSA curriculum organized into sections and sub-topics.",
  },
  "striver-sde": {
    name: "Striver SDE",
    sourceUrl:
      "https://takeuforward.org/interviews/strivers-sde-sheet-top-coding-interview-problems",
    description:
      "Striver's SDE sheet — 191 curated problems across 27 sections covering the most asked interview patterns.",
  },
  "love-babbar-450": {
    name: "Love Babbar 450",
    sourceUrl: "https://www.geeksforgeeks.org/dsa/dsa-sheet-by-love-babbar/",
    description:
      "Love Babbar's 450-question DSA Cracker sheet, a comprehensive topic-by-topic interview preparation list.",
  },
  hr: {
    name: "HR",
    sourceUrl: null,
    description:
      "Common HR interview questions — motivation, expectations, salary and fit — curated from typical first-round screenings.",
  },
  behavioral: {
    name: "Behavioral",
    sourceUrl: null,
    description:
      "Behavioral interview questions built on the STAR format: conflict, failure, initiative, feedback and working style.",
  },
  interview: {
    name: "Interview",
    sourceUrl: null,
    description:
      "System design and interview-stage prompts covering rate limiting, chat, feeds, storage, and distributed systems.",
  },
};

function pick(...candidates) {
  for (const c of candidates) if (c) return c;
  return null;
}

function extractNeetCodeList(membershipKey) {
  const items = ncProblems
    .filter((p) => p.list_membership && p.list_membership[membershipKey])
    .sort((a, b) => a.order - b.order)
    .map((p, i) => ({
      order: i + 1,
      title: p.problem_name,
      slug: p.leetcode_slug,
      difficulty: p.difficulty,
      topics: [p.pattern],
      sourceUrl: p.leetcode,
      leetcodeId: Number(String(p.code).match(/^(\d+)/)?.[1]),
      extra: { neetcodeUrl: p.neetcode, videoUrl: p.youtube },
    }));
  return items;
}

function extractGrind169() {
  const body = read("grind169.ts")
    .replace(/^export\s+const\s+\w+\s*=\s*`/, "")
    .replace(/`\s*;?\s*$/, "");
  const lines = body.split("\n");
  const items = [];
  const re = /^(\d+)\. (.+?)\s+\((Easy|Med\.|Hard)\)\s*$/;
  for (const line of lines) {
    const m = line.match(re);
    if (!m) continue;
    const id = Number(m[1]);
    const title = m[2].trim();
    const diff = m[3].replace("Med.", "Medium");
    const nc = ncById.get(id);
    const derivedSlug = slugify(title);
    items.push({
      order: items.length + 1,
      title,
      slug: nc ? nc.leetcode_slug : derivedSlug,
      difficulty: nc ? nc.difficulty : diff,
      topics: nc ? [nc.pattern] : [],
      sourceUrl: nc ? nc.leetcode : `https://leetcode.com/problems/${derivedSlug}/`,
      leetcodeId: id,
      extra: nc ? { neetcodeUrl: nc.neetcode } : {},
    });
  }
  return items;
}

function extractTop150() {
  const html = read("top-interview-150.md");
  const rows = [...html.matchAll(/<tr>([\s\S]*?)<\/tr>/g)];
  const items = [];
  for (const [, row] of rows) {
    const tds = [...row.matchAll(/<td>([\s\S]*?)<\/td>/g)].map((t) => t[1].trim());
    if (tds.length < 3) continue;
    const idx = Number(tds[0].replace(/\D/g, ""));
    if (!idx) continue;
    const a = tds[1].match(/<a href="([^"]+)"[^>]*>([\s\S]*?)<\/a>/);
    let title, slug, leetcodeUrl;
    if (a) {
      title = a[2].trim();
      const href = a[1];
      const slugPart = href.split("/").pop().replace(/\.$/, "");
      slug = slugPart.replace(/^\d+-/, "");
      leetcodeUrl = `https://leetcode.com/problems/${slug}/`;
    } else {
      title = tds[1].trim();
      slug = slugify(title);
      leetcodeUrl = `https://leetcode.com/problems/${slug}/`;
    }
    const diff = tds[2].trim();
    const nc = ncBySlug.get(slug);
    items.push({
      order: idx,
      title,
      slug,
      difficulty: nc ? nc.difficulty : diff,
      topics: nc ? [nc.pattern] : [],
      sourceUrl: leetcodeUrl,
      leetcodeId: nc ? Number(String(nc.code).match(/^(\d+)/)?.[1]) : null,
      extra: nc ? { neetcodeUrl: nc.neetcode } : {},
    });
  }
  items.sort((a, b) => a.order - b.order);
  return items;
}

const A2Z_THEORY = new Set([
  "Input Output",
  "Cpp Basics",
  "Java Collections",
  "STL",
  "Basic Hashing",
  "Understand recursion by print something N times",
  "Learn All Patterns of Subsequences (Theory)",
  "Introduction to Bits and Tricks",
  "Learn the basics of C++/Java/Python or any language",
  "Bit PreRequisites for TRIE Problems",
]);

function extractStriverA2Z() {
  const data = JSON.parse(read("strivers-a2z-problems.json"));
  const items = data.problems
    .slice()
    .sort((a, b) => a.order - b.order)
    .filter((p) => !A2Z_THEORY.has(p.problem_name))
    .map((p, i) => ({
      order: i + 1,
      title: p.problem_name,
      slug: p.leetcode ? p.leetcode.match(/problems\/([\w-]+)/)?.[1] || null : null,
      difficulty: p.difficulty || null,
      topics: [p.category_name],
      sourceUrl: pick(p.leetcode, p.plus, p.article),
      leetcodeId: null,
      extra: {
        section: p.category_name,
        subSection: p.subcategory_name,
        plusUrl: p.plus,
        articleUrl: p.article,
      },
    }));
  const skipped = data.problems.filter((p) => A2Z_THEORY.has(p.problem_name));
  console.log(
    `  (a2z skipped theory entries: ${skipped.map((p) => `"${p.problem_name}"`).join(", ")})`,
  );
  return items;
}

function extractStriverSDE() {
  const data = JSON.parse(read("strivers-sde-sheet-problems.json"));
  const items = data.problems.map((p, i) => ({
    order: i + 1,
    title: p.problem_name,
    slug: p.leetcode ? p.leetcode.match(/problems\/([\w-]+)/)?.[1] || null : null,
    difficulty: p.difficulty || null,
    topics: [p.category_name],
    sourceUrl: pick(p.leetcode, p.article, p.plus),
    leetcodeId: p.leetcode ? null : null,
    extra: {
      section: p.category_name,
      plusUrl: p.plus,
      articleUrl: p.article,
    },
  }));
  return items;
}

function extractLoveBabbar450() {
  const data = JSON.parse(read("love-babbar-450.json"));
  const items = (data.Sheet1 ?? data).map((p, i) => ({
    order: i + 1,
    title: p["Problem: "].trim(),
    slug: null,
    difficulty: null,
    topics: [p["Topic:"].trim()],
    sourceUrl: p.URL && p.URL.includes("://") ? p.URL : null,
    leetcodeId: null,
    extra: { section: p["Topic:"].trim(), done: Boolean(p.Done) },
  }));
  return items;
}

/** Curated HR / behavioral / interview questions, split into their sheets. */
function extractCuratedSoftSheets() {
  const data = JSON.parse(read("hr-behavioral-interview.json"));
  const out = new Map(data.sheets.map((s) => [s.id, { items: [] }]));
  for (const it of data.items) {
    const bucket = out.get(it.sheet);
    if (!bucket) continue;
    bucket.items.push({
      order: bucket.items.length + 1,
      title: it.title,
      slug: null,
      difficulty: it.difficulty || null,
      topics: it.topics ?? [],
      sourceUrl: null,
      leetcodeId: null,
      extra: {
        id: it.id,
        prompt: it.prompt,
        type: it.type,
        section: it.sheet,
      },
    });
  }
  return out;
}

function slugify(s) {
  return s
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");
}

const sheets = {
  "neetcode-150": { items: extractNeetCodeList("neetcode150") },
  "blind-75": { items: extractNeetCodeList("blind75") },
  "grind-169": { items: extractGrind169() },
  "top-interview-150": { items: extractTop150() },
  "striver-a2z": { items: extractStriverA2Z() },
  "striver-sde": { items: extractStriverSDE() },
  "love-babbar-450": { items: extractLoveBabbar450() },
};
const curated = extractCuratedSoftSheets();
for (const [id, cfg] of curated) sheets[id] = cfg;

console.log("Extracting sheets...");
for (const [id, cfg] of Object.entries(sheets)) {
  const meta = sheetMeta[id];
  write(`${id}.json`, { id, ...meta, items: cfg.items });
}

const unresolved = sheets["grind-169"].items.filter((i) => !i.slug);
console.log(`\nGrind 169 unresolved (no neetcode metadata): ${unresolved.length}`);
for (const u of unresolved) console.log(`  ${u.leetcodeId}. ${u.title} -> ${u.sourceUrl}`);
