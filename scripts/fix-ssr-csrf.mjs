import { readdir, readFile, writeFile } from "node:fs/promises";
import { join } from "node:path";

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
