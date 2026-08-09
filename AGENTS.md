<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.
<!-- LOVABLE:END -->

## Commands

- `npm run dev` — Vite dev server on port 8080.
- `npm run build` — production build (runs `vite build` + `scripts/fix-ssr-csrf.mjs`).
- `npm run lint` / `npx tsc -b` — lint / typecheck.
- `npm run seed:questions` — seed the question bank via the Supabase service-role key.

## Project notes

- **Config is native Vite**: `vite.config.ts` (TanStack Start + Nitro with
  `cloudflare-module` preset). No Lovable build plugins.
- **SSR patch**: `scripts/fix-ssr-csrf.mjs` neutralizes a TanStack+nitro
  `_ssr` chunking bug (circular import makes `defaultCsrfMiddleware` read
  `createCsrfMiddleware` before init). It runs on every build and exits 1 if the
  expected pattern is missing — update it if the TanStack version changes.
- **Supabase data is RLS-only**: all reads/writes go through the browser client
  (`src/integrations/supabase/client.ts`). Do NOT add async server functions for
  database work. The only server function is `src/lib/ai.functions.ts`.
- **AI goes through OpenRouter** (`src/lib/ai.functions.ts`, server-side only):
  needs `OPENROUTER_API_KEY` in `.env`. See `ENVIRONMENT.md` (transcription
  needs ~$0.50 balance; feedback works on the free route).
- **Secrets**: `.env` must never be committed (it is git-ignored and untracked).
  `SUPABASE_SERVICE_ROLE_KEY` is used only by the seed script.
