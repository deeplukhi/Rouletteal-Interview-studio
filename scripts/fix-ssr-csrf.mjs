import { readdir, readFile, writeFile } from "node:fs/promises";
import { join } from "node:path";

// --- Patch 1: fix SSR CSRF circular import ---
const ssrDir = join(process.cwd(), ".output", "server", "_ssr");
const pattern = /var defaultCsrfMiddleware = createCsrfMiddleware\([^;]*?\);/g;
const replacement =
  "var defaultCsrfMiddleware = void 0; // patched by fix-ssr-csrf.mjs: init would dereference createCsrfMiddleware before its chunk finishes (circular import)";

let patched = 0;
for (const file of await readdir(ssrDir)) {
  if (!file.endsWith(".mjs")) continue;
  const path = join(ssrDir, file);
  let src = await readFile(path, "utf8");
  const next = src.replace(pattern, replacement);
  if (next !== src) {
    await writeFile(path, next);
    patched++;
    console.log(`[fix-ssr-csrf] patched ${file}`);
  }
}

if (patched === 0) {
  console.error(
    "[fix-ssr-csrf] nothing to patch: the expected pattern was not found in the SSR bundle",
  );
  process.exit(1);
}

// --- Patch 2: override Cloudflare worker name + observability ---
const wranglerPath = join(process.cwd(), ".output", "server", "wrangler.json");
const wrangler = JSON.parse(await readFile(wranglerPath, "utf8"));
let changed = false;

const DESIRED_NAME = "rouletteal";
if (wrangler.name !== DESIRED_NAME) {
  wrangler.name = DESIRED_NAME;
  changed = true;
  console.log(`[fix-ssr-csrf] worker name → "${DESIRED_NAME}"`);
}

if (!wrangler.observability) {
  wrangler.observability = {
    enabled: true,
    head_sampling_rate: 1,
    logs: { enabled: true, head_sampling_rate: 1, persist: true, invocation_logs: true },
    traces: { enabled: true, persist: true, head_sampling_rate: 1 },
  };
  changed = true;
  console.log("[fix-ssr-csrf] observability enabled");
}

// --- Patch 3: polyfill __exportAll for Cloudflare Workers runtime ---
const indexPath = join(process.cwd(), ".output", "server", "index.mjs");
const indexSrc = await readFile(indexPath, "utf8");
const exportAllPolyfill =
  'if(typeof __exportAll!=="function"){var __exportAll=function(a,b){if(!b)return a;for(var k in a)Object.defineProperty(b,k,{get:function(k){return a[k]}.bind(null,k),enumerable:true});return b};}\n';
if (!indexSrc.includes("__exportAll")) {
  await writeFile(indexPath, exportAllPolyfill + indexSrc);
  console.log("[fix-ssr-csrf] __exportAll polyfill injected into index.mjs");
}

// --- Patch 4: polyfill __exportAll in all SSR chunks ---
for (const file of await readdir(ssrDir)) {
  if (!file.endsWith(".mjs")) continue;
  const path = join(ssrDir, file);
  let src = await readFile(path, "utf8");
  if (src.includes("__exportAll") && !src.includes("var __exportAll=")) {
    src = exportAllPolyfill + src;
    await writeFile(path, src);
    console.log(`[fix-ssr-csrf] __exportAll polyfill → ${file}`);
  }
}

if (changed) {
  await writeFile(wranglerPath, JSON.stringify(wrangler, null, 2) + "\n");
}
