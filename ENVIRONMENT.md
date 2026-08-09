# Rouletteal — Environment & secrets

Rouletteal runs locally with Vite and deploys to Cloudflare Workers. The only
secrets it needs are Supabase and the AI gateway key. **`.env` is git-ignored —
never commit it.** Use `.env.example` as the template.

## Getting the project up

```sh
npm install
cp .env.example .env   # then fill in values (see below)
npm run dev
```

Vite exposes variables prefixed `VITE_` to the browser. Anything without that
prefix is server-only and must not be imported from client code.

## Variables

| Variable | Scope | Required | Notes |
|----------|-------|----------|-------|
| `SUPABASE_URL` / `VITE_SUPABASE_URL` | both | yes | e.g. `https://xxxx.supabase.co` |
| `SUPABASE_PUBLISHABLE_KEY` / `VITE_SUPABASE_PUBLISHABLE_KEY` | both | yes | anon/publishable key (`sb_publishable_…`) |
| `SUPABASE_PROJECT_ID` / `VITE_SUPABASE_PROJECT_ID` | both | yes | project ref, e.g. `dinzvszqsdbnczjzkehv` |
| `SUPABASE_SERVICE_ROLE_KEY` | server-only | for AI scoring | starts `sb_secret_…`; used by `src/integrations/supabase/client.server.ts`. Never ship to the client. |
| `LOVABLE_API_KEY` | server-only | for voice feedback | used by `src/lib/ai.functions.ts` (Lovable AI Gateway). |

## Secret hygiene

- `.env` is listed in `.gitignore` (`git check-ignore .env` should match). If it
  was ever committed, rotate the keys and remove it from history:
  `git rm --cached .env`.
- Service-role key and `LOVABLE_API_KEY` are read server-side only. A
  `process.env` read inside a server function is fine; a `VITE_`-prefixed var is
  the only way to reach the browser.
- Do not paste keys into issues, PRs, screenshots, or logs.
