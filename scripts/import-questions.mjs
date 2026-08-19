#!/usr/bin/env node
/**
 * Bulk import / seed the question bank.
 *
 * Reads an array of question objects from a JSON file and upserts them into
 * Supabase using the service-role client (bypasses RLS — never run this from
 * the browser). Topics and sheets are created on demand and linked through the
 * many-to-many tables, so you can drop a 500-question file here and run it.
 *
 * Usage:
 *   node scripts/import-questions.mjs [path/to/questions.json]
 *
 * Environment (from .env or process env):
 *   SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY
 *
 * Expected JSON shape (all fields except prompt/difficulty/type are optional):
 *   [
 *     {
 *       "id": "two-sum",
 *       "title": "Two Sum",
 *       "description": null,
 *       "type": "DSA",
 *       "difficulty": "Easy",
 *       "prompt": "Given an array ...",
 *       "examples": [{ "input": "...", "output": "...", "note": "..." }],
 *       "constraints": ["2 <= nums.length <= 10^4"],
 *       "starter": "function twoSum(nums, target) { ... }",
 *       "expected": "Single pass hash map ...",
 *      "tags": ["array"],
 *      "companies": ["Google", "Amazon"],
 *      "topics": ["Array", "Hash Table"],
 *      "sheets": ["Blind 75", "NeetCode 150"],
 *      "source_slug": "two-sum",
 *      "source_url": "https://leetcode.com/problems/two-sum/",
 *      "source_type": "leetcode"
 *    }
 *   ]
 *
 * A missing difficulty falls back to "Medium". A missing source_* is fine —
 * those columns are nullable and only used for the "View problem" link.
 */
import { readFileSync, existsSync } from "node:fs";
import { resolve } from "node:path";
import { createClient } from "@supabase/supabase-js";

const cwd = process.cwd();
const inputPath = process.argv[2] || "scripts/data/questions.json";
const fullPath = resolve(cwd, inputPath);

function loadEnv() {
  const envFile = resolve(cwd, ".env");
  if (!existsSync(envFile)) return;
  const lines = readFileSync(envFile, "utf8").split(/\r?\n/);
  for (const line of lines) {
    const match = /^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/.exec(line);
    if (!match || match[1] === "") continue;
    if (!(match[1] in process.env)) {
      let value = match[2];
      const trimmed = value.trim();
      if (
        trimmed.length >= 2 &&
        ((trimmed.startsWith('"') && trimmed.endsWith('"')) ||
          (trimmed.startsWith("'") && trimmed.endsWith("'")))
      ) {
        value = trimmed.slice(1, -1);
      }
      process.env[match[1]] = value;
    }
  }
}

function main() {
  loadEnv();

  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) {
    console.error("Missing SUPABASE_URL / SUPABASE_SERVICE_ROLE_KEY (set them in .env).");
    process.exit(1);
  }
  if (!existsSync(fullPath)) {
    console.error(`Question file not found: ${fullPath}`);
    process.exit(1);
  }

  const questions = JSON.parse(readFileSync(fullPath, "utf8"));
  if (!Array.isArray(questions)) {
    console.error("Expected a JSON array of questions at the top level.");
    process.exit(1);
  }

  const supabase = createClient(url, key, { auth: { persistSession: false } });
  const normalize = (s) => (typeof s === "string" ? s.trim() : s);
  const uniq = (arr) => [...new Set(arr.map(normalize).filter(Boolean))];

  const topicNames = uniq(questions.flatMap((q) => q.topics ?? []));
  const sheetNames = uniq(questions.flatMap((q) => q.sheets ?? []));
  const companyNames = uniq(questions.flatMap((q) => q.companies ?? []));

  const ids = new Set(questions.map((q) => String(q.id)));
  if (ids.size !== questions.length) {
    console.error("Duplicate question ids detected — every question needs a unique id.");
    process.exit(1);
  }

  const fail = (q, reason) => {
    console.error(`Skipping "${q?.id ?? q?.title ?? "?"}": ${reason}`);
  };

  const run = async (label, fn) => {
    const t0 = Date.now();
    const out = await fn();
    console.log(`✓ ${label} (${Date.now() - t0}ms)`);
    return out;
  };

  const upsert = async (table, rows, onConflict) => {
    if (rows.length === 0) return [];
    const chunk = 200;
    for (let i = 0; i < rows.length; i += chunk) {
      const { error } = await supabase.from(table).upsert(rows.slice(i, i + chunk), { onConflict });
      if (error) throw error;
    }
  };

  const fetchIdMap = async (table, names) => {
    if (names.length === 0) return new Map();
    const { data, error } = await supabase.from(table).select("id,name").in("name", names);
    if (error) throw error;
    return new Map((data ?? []).map((r) => [r.name, r.id]));
  };

  const link = async (table, rows, onConflict) => {
    if (rows.length === 0) return;
    const chunk = 500;
    for (let i = 0; i < rows.length; i += chunk) {
      const { error } = await supabase.from(table).upsert(rows.slice(i, i + chunk), { onConflict });
      if (error) throw error;
    }
  };

  const build = async () => {
    console.log(
      `Importing ${questions.length} questions, ` +
        `${topicNames.length} topics, ${sheetNames.length} sheets, ${companyNames.length} companies\n`,
    );

    await run("topics", async () => {
      await upsert(
        "topics",
        topicNames.map((name) => ({ name })),
        "name",
      );
    });

    await run("sheets", async () => {
      await upsert(
        "question_sheets",
        sheetNames.map((name) => ({ name })),
        "name",
      );
    });

    const topicIds = await fetchIdMap("topics", topicNames);
    const sheetIds = await fetchIdMap("question_sheets", sheetNames);

    const questionRows = [];
    const topicLinks = [];
    const sheetLinks = [];

    for (const item of questions) {
      const id = normalize(item.id);
      const title = normalize(item.title);
      if (!id) {
        fail(item, "missing id");
        continue;
      }
      if (!title) {
        fail(item, "missing title");
        continue;
      }
      if (!normalize(item.prompt)) {
        fail(item, "missing prompt");
        continue;
      }

      questionRows.push({
        id,
        title,
        description: item.description ?? null,
        type: normalize(item.type) || "DSA",
        difficulty: normalize(item.difficulty) || "Medium",
        prompt: item.prompt,
        examples: Array.isArray(item.examples) ? item.examples : [],
        constraints: Array.isArray(item.constraints) ? item.constraints : [],
        starter: typeof item.starter === "string" ? item.starter : "",
        expected: typeof item.expected === "string" ? item.expected : "",
        tags: Array.isArray(item.tags) ? item.tags : [],
        companies: Array.isArray(item.companies) ? item.companies : [],
        is_active: item.is_active !== false,
        source_slug: normalize(item.source_slug) || null,
        source_url: normalize(item.source_url) || null,
        source_type: normalize(item.source_type) || null,
      });

      for (const topic of uniq(item.topics ?? [])) {
        const tid = topicIds.get(topic);
        if (tid) topicLinks.push({ question_id: id, topic_id: tid });
      }
      for (const sheet of uniq(item.sheets ?? [])) {
        const sid = sheetIds.get(sheet);
        if (sid) sheetLinks.push({ question_id: id, sheet_id: sid });
      }
    }

    await run(`questions (${questionRows.length})`, async () => {
      await upsert("questions", questionRows, "id");
    });

    await run(`topic links (${topicLinks.length})`, async () => {
      await link("question_topics", topicLinks, "question_id,topic_id");
    });

    await run(`sheet links (${sheetLinks.length})`, async () => {
      await link("question_sheet_members", sheetLinks, "question_id,sheet_id");
    });

    console.log(
      `\nDone. Bank now has ${companyNames.length} referenced companies. ` +
        `To bulk import more, extend the JSON file and re-run this script.`,
    );
  };

  build().catch((err) => {
    console.error("Import failed:", err.message);
    process.exit(1);
  });
}

main();
