# Migration Audit — Lovable → Local

**Project:** Rouletteal (`ai-interview-coach-990`) · Branch `main` · Target repo: `github.com/deeplukhi/ai-interview-coach-990.git`

**Important context first:** Your working tree contains a large **uncommitted** change set — the question-bank migration (new `src/lib/questions.ts`, modified `src/data/questions.ts`, untracked `supabase/migrations/20260809000001_*` and `20260809000002_*`, `scripts/`, modified `package.json`). The auth migration (`@lovable.dev/cloud-auth-js` removal, `src/integrations/lovable/` deletion) is already **committed** in `e4804fc "initiall"` (2026-08-09), which is in sync with `origin/main`. Everything below treats both as part of the current codebase.

---

## 1. What "lovable" still appears in

Full grep (case-insensitive, tracked files):

```
.env.example            README.md            ARCHITECTURE.md
AUTH_MIGRATION_PLAN.md  ENVIRONMENT.md       AGENTS.md
package.json            package-lock.json    bun.lock
bunfig.toml             vite.config.ts
src/integrations/supabase/{client,client.server,auth-middleware}.ts   (error string + "auto-generated" header)
src/lib/ai.functions.ts     (Lovable AI gateway URL + LOVABLE_API_KEY)
src/lib/lovable-error-reporting.ts          src/routes/__root.tsx (imports it)
```

No `@lovable.dev/cloud-auth-js` import exists anywhere in `src/`. The `src/integrations/lovable/` directory is gone.

---

## 2. Environment variables report

| Variable | Usage | Status |
|---|---|---|
| `SUPABASE_URL` / `VITE_SUPABASE_URL` | `client.ts:35`, `client.server.ts:36`, `auth-middleware.ts:36` | ✅ Keep (your Supabase) |
| `SUPABASE_PUBLISHABLE_KEY` / `VITE_SUPABASE_PUBLISHABLE_KEY` | `client.ts:36-37`, `auth-middleware.ts:37` | ✅ Keep (your Supabase) |
| `SUPABASE_SERVICE_ROLE_KEY` | `client.server.ts:37`, `scripts/import-questions.mjs:59` (server-only) | ✅ Keep (your Supabase) |
| `SUPABASE_PROJECT_ID` / `VITE_SUPABASE_PROJECT_ID` | **Not referenced in any code.** Only `supabase/config.toml` uses the ref (`dinzvszqsdbnczjzkehv`) for the CLI | 🟡 Unused — safe to drop from `.env`/`.env.example` |
| `LOVABLE_API_KEY` | `ai.functions.ts:49` — auth for `https://ai.gateway.lovable.dev/v1` | ⚠️ Active Lovable dependency (see §AI) |

No secret values were read or exposed.

---

## 3. Architecture map

```
src/
├── routes/          __root, index, auth, reset-password, library, notes, history, progress, profile
├── components/      Roulette, VoiceCoach, CodeWorkspace, QuestionDetail, QuestionActions,
│                    FilterBar, SiteHeader, AccountMenu, ProgressDashboard, ContributionHeatmap
│   └── ui/          47 shadcn components — only 3 used (alert-dialog, popover, sonner)
├── hooks/           useUserData (React Query data layer), use-mobile (used by unused sidebar.tsx)
├── lib/             ai.functions (Lovable gateway), userData, questions, collections, auth,
│                    search, utils, error-capture, error-page, lovable-error-reporting
├── integrations/
│   └── supabase/    client, client.server, auth-middleware, auth-attacher, types (Lovable-generated)
├── data/            questions.ts (now types + filter constants only; pool moved to DB)
└── start.ts, server.ts, router.tsx, routeTree.gen.ts   (standard TanStack Start + custom SSR error wrapper)
```

The **application code** (routes, feature components, hooks, data helpers) is clean, custom, well-structured code. The **Lovable residue** is concentrated in build tooling, generated integration wrappers, error telemetry, and scaffolding.

---

## 4. Entity → backend tracing

| Flow | Backend |
|---|---|
| Login/session/user | Your Supabase Auth (`@supabase/supabase-js`, JWT, RLS `auth.uid()`) |
| Profiles | Your Supabase `profiles` table + `handle_new_user()` trigger |
| Questions | Your Supabase `questions`/`topics`/`question_sheets` + RPCs (`draw_question`, `list_question_cards`, `get_question`, `count_matching_questions`) |
| Solved questions | Your Supabase `solved_questions` + RPC `record_solved_question` |
| Notes | Your Supabase `notes` |
| Sessions | Your Supabase `sessions` |
| Activity | Your Supabase `activity` |
| Recordings | Your Supabase `recordings` (transcript/score persisted; **raw audio goes to Lovable gateway** for transcription) |
| Avatars | Your Supabase Storage `avatars` bucket |
| **Voice AI** | **Lovable AI Gateway** (`ai.gateway.lovable.dev/v1`) — the only non-Supabase service |

---

## 5. Supabase migrations

All six are **hand-written Supabase SQL** (UUID-named CLI migrations + two plain-named ones), not Lovable templates — they use `auth.users`, `auth.uid()`, RLS policies, `SECURITY DEFINER`, grants. No duplicates, no Lovable schema, none obsolete:

- `20260804040945_...` — core tables (profiles, solved_questions, notes, recordings, activity), triggers, streak RPC ✅ required
- `20260804041004_...` — tighten function grants ✅ required
- `20260805030815_...` — profile columns + avatar storage policies ✅ required
- `20260806025703_...` — `sessions` table ✅ required
- `20260809000001_question_bank.sql` — question bank tables/RPCs (**untracked WIP**) — required once the frontend migration is finished
- `20260809000002_seed_question_bank.sql` — seed data (untracked WIP) — required

**Do not archive/delete any.** Note `supabase/.temp/` is untracked generated CLI output that probably belongs in `.gitignore`.

---

## 6. External URLs / hidden dependencies

| URL/service | Where | Lovable? | Verdict |
|---|---|---|---|
| `https://ai.gateway.lovable.dev/v1` | `src/lib/ai.functions.ts:23` | **Yes** | **Active runtime dependency.** App breaks (voice AI) without `LOVABLE_API_KEY`. Replace with your own provider to go fully independent. |
| `europe-west1/west4-npm.pkg.dev/lovable-core-prod/sandbox-npm-cache/...` | `bun.lock` (resolved URLs for *all* packages) | **Yes** | Hidden. `bun install` may fetch from Lovable's private mirror. Regenerate lockfile with `npm` (your `package-lock.json` resolves from `registry.npmjs.org`). |
| `https://lovable.dev/...` + `lovable.dev/projects/6c93ee26-...` | `README.md`, `AGENTS.md` | Yes | Docs only. Remove/update. |
| `oauth.lovable.app` | `AUTH_MIGRATION_PLAN.md` (historical doc only) | Yes | Not in code. |
| `fonts.googleapis.com` / `fonts.gstatic.com` | `src/routes/__root.tsx:98-102` | No | Google Fonts. Fine, but it's an external CDN dependency for production (offline/first-paint consideration). |
| `registry.npmjs.org` | `package-lock.json` | No | Standard. |

---

## 7. Git history

118 of 120 commits are Lovable-produced (`gpt-engineer-app[bot]` ×117, `Lovable` ×1, `lovable` ×1); the single user commit is `e4804fc "initiall"` — the auth migration + README rewrite. So nearly all history is Lovable-generated, but the code has since been substantially rewritten. No history rewrite is needed (and AGENTS.md warns against it while connected to Lovable).

---

# A. Migration Score

```
Lovable dependency remaining:   ~20–25%   (approximate)
Independent codebase:           ~75–80%   (approximate)
```

Rough weighting (no false precision): **Auth 0%, Backend/data 0%, Application code 0%**, but **Build pipeline 100% Lovable** (`@lovable.dev/vite-tanstack-config` is the entire Vite/Nitro config), **Runtime AI 100% Lovable** (`ai.gateway.lovable.dev`), plus stale lockfiles/node_modules entries, generated integration wrappers, error telemetry, and ~44 unused scaffolded shadcn components. Functionally the app already runs against your own Supabase; the remaining Lovable surface is tooling + one external AI service.

---

# B. Lovable Remnants

| Area | Lovable Remnant | Severity | Evidence | Recommendation |
|---|---|---|---|---|
| Build config | `@lovable.dev/vite-tanstack-config` (devDep + entire `vite.config.ts:1-15`) | 🔴 Critical | `vite.config.ts` imports `defineConfig` from it; comment says "do NOT add them manually or the app will break" | Replace with native Vite config using `@tanstack/router-plugin`, `@vitejs/plugin-react`, `@tailwindcss/vite`, `vite-tsconfig-paths`, Nitro `preset: cloudflare-module` |
| Runtime AI | `ai.gateway.lovable.dev` + `LOVABLE_API_KEY` (`ai.functions.ts:23,49`) | 🔴 Critical | Live fetch to Lovable gateway for transcription + scoring | Migrate to your own AI provider + server-side key (biggest functional lock-in) |
| Lockfiles | `bun.lock` resolves every package from Lovable's GAR mirror; both locks still list `@lovable.dev/cloud-auth-js` | 🟠 High | `bun.lock:9,183`; `package-lock.json:10,853` | Regenerate `package-lock.json`, delete `bun.lock`/`bunfig.toml` (or re-lock with npm) |
| Orphan package | `@lovable.dev/cloud-auth-js` physically in `node_modules` | 🟠 High | `node_modules\@lovable.dev\cloud-auth-js` exists; removed from `package.json` but not locks | `npm install` after fixing lock, or `npm prune` |
| Generated Supabase integration | "automatically generated… Connect Supabase in Lovable Cloud" + `createSupabaseFetch` wrapper | 🟡 Medium | `client.ts:1,44`, `client.server.ts:1,44`, `auth-middleware.ts:1,44`, `auth-attacher.ts:1` | Rewrite as normal project files (drop header + Lovable error copy); keep the sb_-key fetch handling only if you use new-style keys |
| Error telemetry | `src/lib/lovable-error-reporting.ts` + import in `__root.tsx:14,43` | 🟡 Medium | Calls `window.__lovableEvents` / `__lovableReportRuntimeError` — no-ops outside Lovable preview | Delete file + import; wire errors to your own logging instead |
| Scaffolding | 44 of 47 `src/components/ui/*` unused | 🟡 Medium | Only `alert-dialog`, `popover`, `sonner` imported by app code | Delete unused shadcn components and their deps |
| Template marker | `.lovable/project.json` (`template: tanstack_start_ts_current`) | 🟡 Medium | File exists at repo root | Delete when fully independent |
| Bun config | `bunfig.toml` `minimumReleaseAgeExcludes` lists `@lovable.dev/*` (incl. packages not installed) | 🔵 Low | `bunfig.toml:7` | Remove alongside bun.lock |
| Docs | README "Built with Lovable", editor link, "push to main if your Lovable/Cloudflare integration…" (`README.md:51-62`) | 🔵 Low | — | Rewrite deployment/description sections |
| Docs | `ARCHITECTURE.md` still documents Lovable OAuth + `integrations/lovable/` (`:23,39,98-101`) | 🔵 Low | Dir no longer exists | Update |
| Docs | `AGENTS.md` LOVABLE:BEGIN/END block | 🔵 Low | — | Update/remove once disconnected from Lovable |
| Env | `SUPABASE_PROJECT_ID` / `VITE_SUPABASE_PROJECT_ID` unused | 🔵 Low | No code references | Remove from `.env.example` |
| Historical | `AUTH_MIGRATION_PLAN.md` (documents the flow you already replaced) | 🟢 None | — | Archive or keep as history |
| Unused env | `ENVIRONMENT.md` — accurate today (AI gateway is active) | 🟢 None | — | Update only after AI migration |

---

# C. Dependency Report

**Lovable packages**

| Package | Why it exists | Where used | Lovable-specific | Removable? | Breaks if removed |
|---|---|---|---|---|---|
| `@lovable.dev/vite-tanstack-config` | Lovable's build-preset wrapper (TanStack Start + Tailwind + Nitro/Cloudflare + devtools + env injection) | `vite.config.ts:7` (devDep `package.json:74`) | Yes | **No — needs a native replacement first** | Entire build/dev pipeline fails |
| `@lovable.dev/cloud-auth-js` | Lovable OAuth broker (Google/Apple/MS/Lovable) | Not imported anywhere; orphan in `node_modules` + locks | Yes | **Yes** (already removed from `package.json`) | Nothing — auth is native Supabase; only lockfile/`node_modules` hygiene |
| `@lovable.dev/vite-plugin-dev-server-bridge` / `vite-plugin-hmr-gate` | Transitive deps of the tanstack config | Only via that package | Yes | Removed automatically with the config | — |
| `@lovable.dev/mcp-js` / `email-js` / `webhooks-js` | Never installed; only referenced in `bunfig.toml:7` exclusions | — | Yes | **Yes** (config entries) | Nothing |

**Everything else — flagged because of the scaffold, not Lovable per se:**

| Package | Why it exists | Lovable-specific | Removable? | Breaks if removed |
|---|---|---|---|---|
| 39× `@radix-ui/react-*` | shadcn primitives; only `alert-dialog`, `popover`, `scroll-area`(via popover), `slot` used in practice | No (standard shadcn) | Partially | Removing unused `ui/` components lets you drop ~35 of them |
| `class-variance-authority` | shadcn `cva` | No | Only after trimming UI | Used by `button.tsx` → still needed by `alert-dialog` |
| `react-hook-form`, `@hookform/resolvers` | shadcn `form.tsx` (unused) | No | **Yes** | Nothing (no form usage in app) |
| `recharts` | shadcn `chart.tsx` (unused) | No | **Yes** | Nothing |
| `react-day-picker`, `date-fns` | shadcn `calendar.tsx` (unused) | No | **Yes** | Nothing |
| `embla-carousel-react` | `carousel.tsx` (unused) | No | **Yes** | Nothing |
| `cmdk` | `command.tsx` (unused) | No | **Yes** | Nothing |
| `vaul` | `drawer.tsx` (unused) | No | **Yes** | Nothing |
| `react-resizable-panels` | `resizable.tsx` (unused) | No | **Yes** | Nothing |
| `input-otp` | `input-otp.tsx` (unused) | No | **Yes** | Nothing |
| `tw-animate-css` | shadcn animation css (unused — check `styles.css`) | No | **Yes** | Nothing |
| `sonner` | toasts | No | **No** | Toast UI across app |
| `lucide-react`, `motion`/`framer-motion`, `tailwind-merge`, `clsx`, `@monaco-editor/react`, `@tanstack/*`, `zod` | real app usage | No | **No** | Core app |
| `nitro` `3.0.260603-beta` | Cloudflare Worker build (Lovable's pinned beta) | Not per se | No — but can move to stable | Deployment build |

---

# D. Authentication Status

```
AUTH STATUS: ✅ Fully independent
```

**Trace verified end-to-end:**
- **Login** → `src/routes/auth.tsx` uses native `supabase.auth.signInWithPassword`, `signInWithOAuth({provider:"google"})`, `signUp`, `resetPasswordForEmail` (`auth.tsx:66,82,98,117`). No `lovable.auth.*` anywhere.
- **Session** → `src/lib/auth.tsx` `AuthProvider` via `supabase.auth.onAuthStateChange` + `getSession()`.
- **User** → `useAuth()` → `session.user`.
- **Protected data / RLS** → `auth-middleware.ts` verifies the Bearer JWT with `supabase.auth.getClaims`, exposes `userId`; DB policies all use `auth.uid()`.
- **Attacher** → `start.ts:29` registers `attachSupabaseAuth` so serverFn calls carry the token.

**Caveats (not Lovable dependence, but verify):** Google OAuth now needs a **Google provider configured in your Supabase dashboard** (Lovable's broker previously handled it). See `AUTH_MIGRATION_PLAN.md:282` — existing users created via Lovable-Google OAuth should already have a linked Google identity, but confirm one sign-in. Stale lock entries/orphaned `node_modules` package are hygiene, not runtime dependence.

---

# E. Supabase Status

✅ **Fully connected to your own Supabase project.** Every data path (`profiles`, `solved_questions`, `notes`, `recordings`, `activity`, `sessions`, question bank + RPCs, avatars storage) goes through `@supabase/supabase-js` using your `SUPABASE_URL` and your publishable/service-role keys. All migrations are your hand-written SQL. **No Supabase Edge Functions are used** (`supabase/functions/` absent). The only external service in the data path is the **Lovable AI gateway** for voice transcription/scoring (§1 above) — replace that and the backend is 100% yours.

---

# F. Frontend Status

The product UI (roulette, voice coach, Monaco workspace, library, notes, progress, profile, auth) is **genuine application code** — custom state management, RPC-based data fetching, editorial design system — not boilerplate. What still looks **Lovable-generated**:
- 44 unused shadcn `ui/` components + their dependency tree (§2/§C) — classic Lovable "install everything" scaffold.
- `integrations/supabase/*` "auto-generated" wrapper files and their "Connect Supabase in Lovable Cloud" error copy.
- `lovable-error-reporting.ts` telemetry shim (inert in production).
- `src/data/questions.ts` still holding `SHEETS/TOPICS/COMPANIES` constants mirrored from the DB seed (`20260809000002`).

---

# G. Deployment Status

You **can** deploy independently today — the build emits a Nitro Cloudflare-module worker — **but**:
1. The entire build config is `@lovable.dev/vite-tanstack-config`; until it's replaced, your pipeline is a Lovable package (this is the one true architectural dependency).
2. `README.md:54` still assumes "push to main if your Lovable/Cloudflare integration is set to auto-deploy" — that's Lovable's deployment coupling.
3. No `wrangler.toml`/`.dev.vars`/CI present; you'd add Cloudflare credentials + secrets (`SUPABASE_*`, `LOVABLE_API_KEY`) yourself.
4. Runtime AI still requires `LOVABLE_API_KEY` (Lovable-managed credits).

---

# H. Cleanup Plan

### Phase 1 — Safe cleanup (no behavior change)

| File | Change | Why | Risk |
|---|---|---|---|
| `package.json` + `package-lock.json` (+ delete `bun.lock`, `bunfig.toml`) | Regenerate lockfile, run `npm install` to prune orphaned `@lovable.dev/cloud-auth-js` | Removes stale Lovable entries + Lovable GAR mirror URLs from locks | Low — needs `npm install` verification |
| `src/lib/lovable-error-reporting.ts` + import in `src/routes/__root.tsx:14,43` | Delete file + import (remove `reportLovableError` call) | Dead code outside Lovable preview | Low — replace with your own logging if desired |
| `src/components/ui/*` (44 unused) + now-unused deps (recharts, react-day-picker, date-fns, embla, cmdk, vaul, react-resizable-panels, input-otp, react-hook-form, @hookform/resolvers, most radix) | Delete components; remove deps | Scaffolding bloat; shrinks bundle | Low–Med — re-run lint/build; keep `button`, `alert-dialog`, `popover`, `sonner`, `cva` |
| `bunfig.toml`, `.lovable/project.json` | Delete | Pure Lovable markers | None |
| `.env.example` / `.env` | Remove `SUPABASE_PROJECT_ID`, `VITE_SUPABASE_PROJECT_ID` | Unused in code | None |
| `.gitignore` | Add `supabase/.temp/` | Generated CLI output currently untracked/noisy | None |
| `README.md` | Rewrite "Built with Lovable" + deployment sections | Docs accuracy | None |

### Phase 2 — Architecture cleanup

| File | Change | Why | Risk |
|---|---|---|---|
| `vite.config.ts` + `package.json` | Replace `@lovable.dev/vite-tanstack-config` with a native Vite config (router-plugin, react plugin, `@tailwindcss/vite`, `vite-tsconfig-paths`, Nitro `preset: cloudflare-module`, `@` alias, VITE_ env exposure) | Removes the last core Lovable dependency | **High** — the biggest change; validate `dev`, `build`, `preview`, SSR, and Nitro output |
| `src/integrations/supabase/client.ts`, `client.server.ts`, `auth-middleware.ts`, `auth-attacher.ts`, `types.ts` | Rewrite without "auto-generated / Lovable Cloud" headers and copy; keep only needed logic (incl. `sb_`-key fetch if you use new-style keys) | Removes Lovable branding from generated files; makes them maintainable | Low–Med — behavior identical if care taken |
| `src/lib/ai.functions.ts`, `ENVIRONMENT.md`, `.env.example` | Swap `LOVABLE_API_KEY`/gateway for your own provider (server-side) | Ends Lovable runtime lock-in and credits dependency | High — requires a new AI key + provider; feature parity testing |
| `ARCHITECTURE.md`, `AGENTS.md` | Update to reflect native auth, your Supabase, your deploy | Docs accuracy | None |
| `AUTH_MIGRATION_PLAN.md` | Archive or mark completed | Historical | None |

### Phase 3 — Production hardening

| File | Change | Why | Risk |
|---|---|---|---|
| `wrangler.toml`/`.dev.vars` + deploy script or CI | Add explicit Cloudflare deployment + secrets | Independent deploys (no Lovable auto-deploy) | Med |
| `src/lib/ai.functions.ts` | Hardened error paths, timeouts, retries, rate-limit handling for your provider | Current 429/402 handling is gateway-specific | Low |
| `nitro` | Move off the `3.0.260603-beta` pin to a stable release | Beta dependency | Med |
| Auth config | Confirm Google OAuth provider + redirect URLs in Supabase dashboard; verify legacy Lovable-Google users can sign in | Post-migration correctness | Low |
| RLS / storage | Re-verify `avatars` bucket policies and `record_solved_question` grants after any schema change | Security hardening | Low |

---

**Bottom line:** Auth, database, and application code are already independent of Lovable. To be *fully* independent you must replace the two remaining Lovable surfaces: the **build config** (`@lovable.dev/vite-tanstack-config`, 🔴) and the **AI gateway** (`ai.gateway.lovable.dev` + `LOVABLE_API_KEY`, 🔴), then clean up the lockfiles, generated wrappers, telemetry shim, and unused shadcn scaffolding. Also note your question-bank migration is still uncommitted — worth committing once verified.
