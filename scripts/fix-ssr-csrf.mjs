import { readdir, readFile, writeFile } from "node:fs/promises";
import { join } from "node:path";

// --- Patch 1: fix SSR circular imports ---
const ssrDir = join(process.cwd(), ".output", "server", "_ssr");
const csrfPattern = /var defaultCsrfMiddleware = createCsrfMiddleware\([^;]*?\);/g;
const csrfReplacement =
  "var defaultCsrfMiddleware = void 0; // patched by fix-ssr-csrf.mjs: init would dereference createCsrfMiddleware before its chunk finishes (circular import)";

const exportAllPattern = /\/\* @__PURE__ \*\/ __exportAll\(\{/g;
const exportAllReplacement = "/* @__PURE__ */ (typeof __exportAll === 'function' ? __exportAll : (all, no_symbols) => { let target = {}; for (var name in all) Object.defineProperty(target, name, { get: all[name], enumerable: true }); if (!no_symbols) Object.defineProperty(target, Symbol.toStringTag, { value: 'Module' }); return target; })({";

let patched = 0;
for (const file of await readdir(ssrDir)) {
  if (!file.endsWith(".mjs")) continue;
  const path = join(ssrDir, file);
  let src = await readFile(path, "utf8");
  let next = src.replace(csrfPattern, csrfReplacement);
  next = next.replace(exportAllPattern, exportAllReplacement);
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

// --- Patch 2: override Cloudflare worker name + observability + fix bundling ---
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


if (changed) {
  await writeFile(wranglerPath, JSON.stringify(wrangler, null, 2) + "\n");
}
